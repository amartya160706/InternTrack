# Setup guide

This guide takes you from an empty folder to a running InternTrack, then to a deployed one. Commands are for Linux or macOS. On Windows use Git Bash or WSL.

## 1. What you need

| Tool | Version | Check with |
| --- | --- | --- |
| Node.js | 20 or newer (22 recommended, see `.nvmrc`) | `node -v` |
| npm | 10 or newer (comes with Node) | `npm -v` |
| Git | any recent version | `git --version` |
| MongoDB | a local server **or** a free MongoDB Atlas cluster | see step 3 |

If you use `nvm`, run `nvm use` in the project folder and it picks Node 22.

## 2. Get the code and install

```bash
git clone <repository-url> InternTrack
cd InternTrack
npm install
```

One `npm install` at the root installs both the `client` and `server` workspaces. For an exact, repeatable install from the lock file (what CI and Render do) use `npm ci` instead.

## 3. Choose a database

**Option A: MongoDB Atlas (no local install).** Follow [deployment step 1](#step-1-mongodb-atlas) and use the connection string it gives you. For local development you can allow your own IP address instead of `0.0.0.0/0`.

**Option B: local MongoDB.** Install MongoDB Community Edition, start it, and use `mongodb://127.0.0.1:27017/interntrack`.

## 4. Configure environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Then edit `server/.env`:

| Variable | Meaning | Local value |
| --- | --- | --- |
| `NODE_ENV` | `development`, `test` or `production` | `development` |
| `PORT` | Port for the API | `5000` |
| `CLIENT_ORIGIN` | Browser origin(s) allowed by CORS. Separate several with commas. | `http://localhost:5173` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/interntrack` or your Atlas URI |
| `JWT_SECRET` | Secret that signs login tokens (at least 32 characters, plenty of variety) | generate one, see below |
| `JWT_EXPIRES_IN` | Token lifetime | `1d` |
| `TRUST_PROXY` | Number of reverse proxies in front of the API | `0` locally, `1` on Render |
| `RATE_LIMIT_API_MAX` | Requests per IP per 15 minutes for the whole API | `300` |
| `RATE_LIMIT_AUTH_MAX` | Login and registration attempts per IP per 15 minutes | `20` |

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

`client/.env` has one variable:

| Variable | Meaning | Local value |
| --- | --- | --- |
| `VITE_API_URL` | Where the browser finds the API, **including** `/api` | `http://localhost:5000/api` |

The API checks its configuration when it starts. A weak or placeholder `JWT_SECRET`, or a malformed value, stops the server with a list of what is wrong.

> The `.env` files are ignored by Git. Never commit them, and never paste their contents into issues, chats or screenshots.

## 5. Run in development

```bash
npm run dev
```

This starts both programs with one command:

| Program | URL |
| --- | --- |
| React app (Vite, hot reload) | http://localhost:5173 |
| API (Node `--watch`, restarts on change) | http://localhost:5000 |

Check the API: open http://localhost:5000/api/health. You should see `"status": "ok"` and `"database": "connected"`.

Then open http://localhost:5173, create an account and add an application.

To run them separately, use `npm run dev --workspace server` and `npm run dev --workspace client` in two terminals.

## 6. Run the tests

```bash
npm test                      # client tests, then server tests
npm run test:client           # Vitest, React Testing Library, jsdom
npm run test:server           # Jest + Supertest: unit tests, then integration tests
npm run test:coverage         # both suites with coverage tables
```

Narrower server runs:

```bash
npm run test:unit --workspace server          # no database needed
npm run test:integration --workspace server   # starts a real MongoDB in memory
```

The integration tests use `mongodb-memory-server`, which starts a real `mongod` process on a random port with an empty database. **The first run downloads the MongoDB binary** (about 160 MB, cached in `~/.cache/mongodb-binaries`), so it needs internet access once. The tests never use your `MONGODB_URI`, and the test helpers refuse to run against a database whose name does not contain "test".

## 7. Build for production

```bash
npm run build
```

This runs the Vite build and writes the static site to `client/dist/`. The API address is read from `VITE_API_URL` **at build time**, so set it before building.

To run the API the way a host does:

```bash
NODE_ENV=production npm start
```

In production mode `MONGODB_URI` and `CLIENT_ORIGIN` must be set explicitly, or the server refuses to start.

## 8. Deploy

The recommended setup is MongoDB Atlas (database), Render (API) and Vercel (front end). Do the steps in this order, because each one produces a value the next one needs.

```mermaid
flowchart LR
    A["1. Atlas<br/>get MONGODB_URI"] --> R["2. Render<br/>get API URL"]
    R --> V["3. Vercel<br/>get site URL"]
    V --> R2["4. Render<br/>set CLIENT_ORIGIN"]
    R2 --> T["5. Test"]
```

### Step 1: MongoDB Atlas

1. Create a free account and a free **M0** cluster at https://www.mongodb.com/atlas.
2. **Database Access** > Add Database User. Choose a username and a strong generated password, and give it the *Read and write to any database* role (or *readWrite* on the `interntrack` database only).
3. **Network Access** > Add IP Address > **Allow access from anywhere** (`0.0.0.0/0`). Render's free tier has no fixed outgoing IP, so this is required. The database is still protected by the username and password.
4. **Database** > Connect > Drivers. Copy the `mongodb+srv://...` string and add the database name before the `?`:

   ```text
   mongodb+srv://<user>:<password>@<cluster-host>/interntrack?retryWrites=true&w=majority
   ```

   If the password contains special characters such as `@` or `/`, URL-encode them.

### Step 2: Render (API)

1. Push the repository to GitHub.
2. In Render choose **New > Blueprint** and select the repository. Render reads `render.yaml`.
3. Render asks for the two values marked as secret:
   - `MONGODB_URI`: the string from step 1.
   - `CLIENT_ORIGIN`: put `http://localhost:5173` for now. You will change it in step 4.
4. Apply. Render builds with `npm ci --omit=dev --workspace server`, starts `npm start --workspace server`, and calls `/api/health` to decide when the service is up. `JWT_SECRET` is generated by Render and never appears in Git. `TRUST_PROXY=1` is set by the blueprint.
5. When the deploy is live, open `https://<your-service>.onrender.com/api/health`. It should return `"database": "connected"`. The first request after the service has been idle can take about a minute.

Without a blueprint, create a **Web Service** by hand with the same build and start commands, health check path `/api/health`, and the environment variables from the [map below](#environment-variable-map).

### Step 3: Vercel (front end)

1. In Vercel choose **Add New > Project** and import the same repository.
2. Set **Root Directory** to `client`. Vercel then uses `client/vercel.json` (Vite build, `dist` output, SPA rewrite, security headers).
3. Add the environment variable `VITE_API_URL` = `https://<your-service>.onrender.com/api` (note the `/api`).
4. Deploy. Copy the site URL, for example `https://interntrack-xyz.vercel.app`.

### Step 4: connect the two

In Render, open the service > **Environment** and set `CLIENT_ORIGIN` to the Vercel URL, with no trailing slash. If you use a custom domain as well, list both separated by a comma. Render restarts the service.

### Step 5: test the deployed app

1. Open the Vercel URL, register an account, add an application, refresh the page (you should stay signed in), log out and log in again.
2. Open the browser's developer tools > Network. API calls should go to your Render URL and return 200 or 201.
3. Visit a deep link such as `/applications` directly. It should load, not show a 404 (this is what the Vercel rewrite is for).

Never commit the Atlas connection string or its password. Add the live links to the README only after you have tested them.

### Environment variable map

| Where | Variable | Value |
| --- | --- | --- |
| Render | `NODE_ENV` | `production` (set by the blueprint) |
| Render | `NODE_VERSION` | `22` (set by the blueprint) |
| Render | `MONGODB_URI` | Atlas connection string, with database name |
| Render | `CLIENT_ORIGIN` | Vercel URL, no trailing slash |
| Render | `JWT_SECRET` | generated by Render |
| Render | `TRUST_PROXY` | `1` (set by the blueprint) |
| Render | `JWT_EXPIRES_IN` | `1d` (set by the blueprint) |
| Vercel | `VITE_API_URL` | `https://<render-service>.onrender.com/api` |

## 9. Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| Browser console: "blocked by CORS policy" | `CLIENT_ORIGIN` on the API does not exactly match the address in the browser bar (scheme, host, port, no trailing slash). Fix the variable and restart the API. |
| Every API call goes to `localhost:5000` on the deployed site | `VITE_API_URL` was not set when Vercel built the site. Set it and **redeploy**; it is compiled in. |
| API exits at start with "Invalid environment configuration" | The message lists the faulty variables. Usually a short or placeholder `JWT_SECRET`, or a missing `MONGODB_URI`/`CLIENT_ORIGIN` in production. |
| API exits with a server selection / "bad auth" / "not authorized" error | Wrong Atlas username or password, password not URL-encoded, or the Atlas access list does not include the host. |
| `/api/health` says `"database": "disconnected"` (503) | The API is running but cannot reach MongoDB. Check the connection string and Atlas network access. |
| Everyone gets "Too many requests" on Render | `TRUST_PROXY` is not `1`, so all visitors share the proxy's IP. |
| Page refresh on Vercel shows 404 | The Root Directory is not `client`, so `vercel.json` was not used. |
| First request takes about a minute on Render | The free service was asleep. Wait and retry; it is fast afterwards. |
| `EADDRINUSE: address already in use :::5000` | Another program uses the port. Stop it or change `PORT` (and `VITE_API_URL`). |
| Integration tests fail to start MongoDB | The binary could not be downloaded (offline or blocked). Connect once to download it, or set `MONGOMS_SYSTEM_BINARY` to an installed `mongod`. |
| Signed out when you open a new tab | By design: the token is stored per tab. See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md). |
