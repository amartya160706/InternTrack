# InternTrack

A web app for keeping track of internship applications: where you applied, how far each one has got, and what you need to do next.

[![InternTrack dashboard with key figures, the application pipeline and recent applications](docs/screenshots/03-dashboard.png)](docs/demo/InternTrack_Demo.mp4)

*The dashboard. Click the picture for the 3-minute demo video.*

| At a glance | |
| --- | --- |
| **Stack** | MongoDB, Express, React, Node.js (MERN) |
| **Tests** | 137 server tests and 208 client tests, all passing on 23 December 2026 ([results](#testing)) |
| **Live demo** | Not deployed yet. The hosting files are in the repository ([steps](#deployment)). |
| **Run it locally** | [Installation](#installation) |

## Contents

- **The product:** [Problem](#the-problem) · [Objectives](#objectives) · [Features](#features) · [Screenshots](#screenshots) · [Demo video](#demo-video)
- **How it works:** [Tech stack](#tech-stack) · [Architecture](#architecture) · [Project structure](#project-structure) · [Data model](#data-model) · [Authentication](#authentication-and-data-ownership) · [API](#api) · [Validation and errors](#validation-and-error-handling)
- **Running it:** [Installation](#installation) · [Environment variables](#environment-variables) · [Running the application](#running-the-application) · [Commands](#commands) · [Deployment](#deployment) · [Troubleshooting](#troubleshooting)
- **Quality:** [Testing](#testing) · [Security](#security-practices) · [Known limitations](#known-limitations)
- **Process:** [AI development experience with Code0](#ai-development-experience-with-code0) · [Other AI tools](#other-ai-tools) · [Documents](#documents)

## The problem

Students applying for internships send out many applications in a short time, and every company moves at its own pace. The usual tools are a spreadsheet, a notes app and an inbox. That holds up for a handful of applications and falls apart at thirty: it becomes hard to say which ones are waiting for a reply, which one has an interview next week, or what a job description said now that the posting has been taken down.

**Who it is for:** students and other applicants who apply to many places at once.

InternTrack gives every application one record, and turns those records into answers: how many are in each stage, which are recent, and where a particular one stands.

## Objectives

InternTrack was built for the Frigga Cloud Labs Software Developer Intern assessment. It set out to:

- give each person a private, searchable record of every application;
- show at a glance where all of them stand;
- cover the whole MERN stack in a small, finished product: accounts, private data, validated forms, server-side search and paging, an aggregated dashboard, and a layout that works on a phone.

## Features

**Accounts**
- Register, sign in and log out. A session lasts up to a day.
- Log out from any page: from the account menu at the top or from the side menu. The Back button does not bring the pages back.
- After signing in, you land on the page you originally asked for.

**Applications**
- Add, view, edit and delete applications. Each one holds the company, role, status, application date, job link, job description and notes.
- Change the status in one step from the details page: *Applied, Assessment, Interview, Offered* or *Rejected*.
- Deleting always asks for confirmation.

**Finding things**
- Search by company or role (not in notes or descriptions), filter by status, and sort by date, company or last update, in either direction. These can be combined.
- Ten applications per page, with paging done by the API.
- Search, filters and page are part of the address, so Back, reload and bookmarks show the same list.

**Dashboard**
- Key figures: total, in progress, how many heard back, and offers.
- A pipeline with the count and share of each status, and the five most recent applications.

**Comfort**
- Works on desktop, tablet and phone.
- Breadcrumbs, a clickable logo and "Back to applications", which returns to the list as you left it.
- One visual identity, built on design tokens: its own typeface, and status colours that stay apart for colour-blind readers.
- Usable with a keyboard, with readable text contrast and form errors that are linked to their fields for screen readers.
- Clear loading, empty and error states, with a retry button where it helps.

**A typical path.** Create an account → add an application (only company and role are required) → when an email arrives, search for the company and pick the new status → filter by *Interview* to plan the week.

## Screenshots

These are real captures of the running application, connected to its API and a MongoDB test database. The people and companies are made up.

| Applications | Search and filter |
| --- | --- |
| ![Application list with status labels and paging](docs/screenshots/04-application-list.png) | ![List filtered to Assessment and sorted by company](docs/screenshots/05-search-and-filter.png) |

| Application details | Add an application |
| --- | --- |
| ![Details page with progress line, notes and key facts](docs/screenshots/08-application-details.png) | ![Form for adding an application](docs/screenshots/06-add-application.png) |

| Account menu | Signed out |
| --- | --- |
| ![Account menu with name, email address and log out](docs/screenshots/14-account-menu.png) | ![Sign-in page confirming that you are signed out](docs/screenshots/15-signed-out.png) |

| Phone: sign in | Phone: applications | Phone: menu |
| --- | --- | --- |
| ![Sign-in page on a phone](docs/screenshots/11a-mobile-login.png) | ![Applications as cards on a phone](docs/screenshots/11c-mobile-applications.png) | ![Navigation drawer on a phone](docs/screenshots/11d-mobile-menu.png) |

All 22 screenshots, including the edit form, the delete confirmation, the empty states and a tablet view, are in [`docs/screenshots/`](docs/screenshots/).

## Demo video

<a href="docs/demo/InternTrack_Demo.mp4"><img src="docs/demo/poster.png" alt="Watch the demo video" width="560"></a>

[`docs/demo/InternTrack_Demo.mp4`](docs/demo/InternTrack_Demo.mp4) (3 min 12 s, no sound) goes through registration, adding an application, logging out, signing in, the dashboard, searching, filtering, sorting, changing a status, editing, deleting and logging out again.

It was recorded from the real application with a scripted browser, connected to its API and a separate demo database. Captions on the screen replace a voice-over. The people and companies in it are made up.

| Time | Chapter |
| --- | --- |
| 0:06 | Registration, with a password that is refused |
| 0:39 | First application, details page, dashboard |
| 1:09 | Logging out, the Back button, a protected address |
| 1:23 | Dashboard of an account with 13 applications |
| 1:46 | Paging, search, filter and sorting |
| 2:13 | Changing a status, then editing |
| 2:42 | Deleting, and an empty search result |

## Tech stack

| Layer | Technology | Used for |
| --- | --- | --- |
| Front end | React 18, Vite 7 | User interface and build |
| | Plain CSS with design tokens, Schibsted Grotesk | Visual design. The font is served by the app itself. |
| | React Router 7 | Pages and protected routes |
| | react-hook-form 7, Zod 4 | Forms and validation |
| | axios | API calls, attaching the token, handling expired sessions |
| | lucide-react | Icons |
| Back end | Node.js 22, Express 4 | HTTP API |
| | Mongoose 9 | Data models and queries |
| | Zod 4 | Validation of every request and of the server's configuration |
| | jsonwebtoken, bcryptjs | Session tokens, password hashing |
| | helmet, cors, express-rate-limit, morgan | Security headers, allowed origins, request limits, request log |
| Database | MongoDB (Atlas or local) | Storage and dashboard statistics |
| Testing | Jest 29, Supertest, mongodb-memory-server | API tests, including against a real MongoDB server |
| | Vitest 5, React Testing Library | Component and flow tests |
| Tooling | npm workspaces, GitHub Actions | One install for both apps. The workflow runs tests and build on every push to `main` (it has not run yet, because nothing has been pushed). |

## Architecture

```mermaid
flowchart TB
    UI["Browser<br/>React app: pages, forms, session"]
    subgraph API["Express API"]
        direction LR
        MW["Security headers,<br/>CORS, rate limits"] --> AU["Token<br/>check"] --> VA["Zod<br/>validation"] --> SV["Services:<br/>business rules"]
    end
    DB[("MongoDB<br/>users, applications")]
    UI -- "HTTPS, JSON, Bearer token" --> API
    API -- "Mongoose, limited to the user's own records" --> DB
```

The React app is a set of static files. It talks to the API for everything else, and the API is the only part that touches the database. Validation happens in the browser for quick feedback and again on the server, which is the only place where rules are enforced.

On the server, each feature is a module with the same layers: **routes** (URLs) → **controller** (HTTP) → **service** (rules and queries) → **model** (data). [ARCHITECTURE.md](docs/ARCHITECTURE.md) explains the design and the reasons behind it.

### Diagrams

The whole system is drawn in [36 diagrams](docs/diagrams/README.md), based on the source code:

| Topic | Diagrams |
| --- | --- |
| Structure | [System architecture](docs/diagrams/STRUCTURE.md#3-system-architecture) · [frontend components](docs/diagrams/STRUCTURE.md#4-frontend-architecture) · [backend architecture](docs/diagrams/STRUCTURE.md#5-backend-architecture) · [deployment, current and proposed](docs/diagrams/STRUCTURE.md#6-deployment-architecture) |
| Behaviour | [Sequence diagrams of every workflow](docs/diagrams/SEQUENCES.md), with success and failure |
| Data | [UML class diagram](docs/diagrams/DATA.md#2-uml-class-diagrams) · [entity relationships](docs/diagrams/DATA.md#3-database-design-and-entity-relationships) · [data flow](docs/diagrams/DATA.md#4-data-flow-architecture) |
| Users and access | [Use cases](docs/diagrams/ACCESS.md#3-use-cases) · [authentication flowcharts](docs/diagrams/ACCESS.md#4-authentication-flowcharts) |

## Project structure

```text
InternTrack/
├── client/                      React app
│   ├── src/
│   │   ├── app/                 Routes, and tests that cover whole user flows
│   │   ├── pages/               One component per screen
│   │   ├── features/            auth/, applications/ and dashboard/ building blocks
│   │   ├── components/          layout/ (menus, breadcrumbs) and common/ (shared pieces)
│   │   ├── hooks/ and lib/      Page titles, way back to the list, API client, helpers
│   │   ├── styles/              Design tokens, and one stylesheet per area
│   │   └── assets/fonts/        The typeface and its licence
│   ├── .env.example
│   ├── vercel.json              Hosting settings
│   └── vite.config.js           Build and test settings
├── server/                      Express API
│   ├── src/
│   │   ├── server.js            Connects to MongoDB, starts and stops the server
│   │   ├── app.js               Middleware, health check, routes
│   │   ├── config/              Environment validation, database connection
│   │   ├── middleware/          Token check, rate limits, error handling
│   │   ├── modules/             auth/, applications/ and users/
│   │   └── utils/               HTTP error type
│   ├── tests/                   unit/ (database mocked) and integration/ (real MongoDB)
│   └── .env.example
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API_DOCUMENTATION.md
│   ├── AI_USAGE.md
│   ├── diagrams/                36 diagrams with explanations, and PNG copies
│   ├── Code0_Evidence/          Code0 usage and 20 original screenshots
│   ├── screenshots/             22 captures of the app
│   └── demo/                    Demo video and its poster
├── .github/workflows/ci.yml     Tests and build
├── render.yaml                  API hosting settings
└── package.json                 npm workspaces and shared commands
```

## Data model

Two collections. Each application belongs to exactly one user.

**`users`**

| Field | Rules |
| --- | --- |
| `name` | Required, up to 80 characters |
| `email` | Required, unique, stored in lower case |
| `passwordHash` | bcrypt hash, never returned by the API |

**`applications`**

| Field | Rules |
| --- | --- |
| `userId` | Required. The owner, taken from the token |
| `companyName`, `role` | Required, up to 160 characters each |
| `status` | *Applied* (default), *Assessment*, *Interview*, *Offered* or *Rejected* |
| `applicationDate` | A calendar day, today by default |
| `jobUrl` | Optional, `http` or `https` only |
| `jobDescription`, `notes` | Optional, up to 20,000 and 10,000 characters |

Both also have `createdAt` and `updatedAt`, set automatically.

Indexes: a **unique** index on `users.email`, and `{ userId: 1, applicationDate: -1 }` on `applications`, which finds one user's records. It does not cover the exact sort of the list, so MongoDB sorts those records in memory. The measurements are in [ARCHITECTURE.md](docs/ARCHITECTURE.md#93-indexing-and-query-performance).

## Authentication and data ownership

1. **Register or sign in.** The API checks the input, hashes the password with bcrypt (or compares it with the stored hash) and returns a signed token (JWT) that is valid for one day.
2. **Keep the session.** The browser stores the token in `sessionStorage` and sends it as `Authorization: Bearer <token>` with every request.
3. **Check every request.** The API verifies the signature, the algorithm and the expiry date, and that the user still exists. Anything else gets `401`, and the app returns to the sign-in page.
4. **Check ownership.** The user id comes from the token, never from the request. Every query for an application includes it, so asking for someone else's application answers `404`, exactly as if it did not exist.

A diagram, and the trade-offs of this design, are in [ARCHITECTURE.md](docs/ARCHITECTURE.md#7-authentication-and-ownership).

## API

Base path `/api`. "Token" means that the request needs `Authorization: Bearer <token>`. Without a valid one the answer is `401`.

| Method | Path | Token | Purpose | Answer |
| --- | --- | --- | --- | --- |
| `GET` | `/health` | No | Is the API running, and is the database connected? | `200`, or `503` without a database |
| `POST` | `/auth/register` | No | Create an account | `201` with user and token, `409` if the email is taken |
| `POST` | `/auth/login` | No | Sign in | `200` with user and token, `401` if wrong |
| `GET` | `/auth/me` | Yes | The signed-in user | `200` |
| `GET` | `/applications` | Yes | List, with `search`, `status`, `sortBy`, `order`, `page`, `limit` | `200` with rows and `pagination` |
| `POST` | `/applications` | Yes | Create. `companyName` and `role` are required. | `201` |
| `GET` | `/applications/stats` | Yes | Totals per status and the five most recent | `200` |
| `GET` | `/applications/:id` | Yes | Read one | `200`, or `404` |
| `PATCH` | `/applications/:id` | Yes | Change some fields | `200`, or `404` |
| `DELETE` | `/applications/:id` | Yes | Delete | `200`, or `404` |

Invalid input gets `400`, and too many requests get `429`. Requests, responses and error codes are in [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

## Validation and error handling

| Layer | What it does |
| --- | --- |
| Form (react-hook-form, Zod) | Quick feedback under each field, before anything is sent |
| API (Zod) | Checks every body, query and id. Unknown fields are refused. This is the check that counts. |
| Model (Mongoose) | Checks lengths, allowed statuses and links again when saving, including on updates |
| Database | A unique index prevents two accounts with the same email |

Every API error has the shape `{ "error": { "message": "..." } }`. Validation errors add `issues`, one per problem. A central Express handler turns unexpected errors into a generic `500` and keeps the details in the server log. In the browser, a `401` ends the session, and other errors appear as a message on the page. The full flow is drawn in [ARCHITECTURE.md](docs/ARCHITECTURE.md#10-error-handling-architecture).

## Installation

You need **Node.js 22** (22.22.2 or newer, as the test tools require) and a **MongoDB** database, either local or a free [Atlas](https://www.mongodb.com/atlas) cluster.

```bash
git clone <repository-url> InternTrack && cd InternTrack
npm install
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Then open `server/.env` and set two values:

- `MONGODB_URI`: your connection string. The default works with a local MongoDB.
- `JWT_SECRET`: a random secret, which you can generate with

  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
  ```

Never commit a `.env` file. Git ignores them.

## Environment variables

**Server** (`server/.env`)

| Variable | Default | Notes |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/interntrack` | Must be set in production |
| `JWT_SECRET` | none, **required** | At least 32 characters. The placeholder from the example file is refused. |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed browser origins, separated by commas. A trailing slash is tolerated: the server normalises each address. Must be set in production. |
| `PORT` | `5000` | |
| `NODE_ENV` | `development` | |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime, such as `12h` or `7d`. The format is not checked at start-up. |
| `TRUST_PROXY` | `0` | Number of proxies in front of the API. `1` on Render. |
| `RATE_LIMIT_API_MAX` | `300` | Requests per IP address per 15 minutes |
| `RATE_LIMIT_AUTH_MAX` | `20` | Failed sign-ins, and registrations, per IP address per 15 minutes |

**Client** (`client/.env`)

| Variable | Example | Notes |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5000/api` | Includes `/api`. Compiled in when the front end is built. If it is not set, this local address is used, so a hosted build must set it. |

The server checks its configuration when it starts and stops with a clear message if `JWT_SECRET` is missing or weak, or if another checked value is invalid. The exception is `JWT_EXPIRES_IN`: with an invalid value the server starts, but registration and sign-in answer `500`.

## Running the application

```bash
npm run dev
```

This starts the API on http://localhost:5000 and the web app on http://localhost:5173. Open the web app and create an account. http://localhost:5000/api/health shows whether the API is connected to the database.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the API on http://localhost:5000 and the web app on http://localhost:5173 |
| `npm test` | All tests, client first |
| `npm run test:server`, `npm run test:client` | One side only |
| `npm run test:unit --workspace server` | Server tests without a database |
| `npm run test:integration --workspace server` | Server tests against a real MongoDB server |
| `npm run test:coverage` | All tests, with coverage tables |
| `npm run build` | Writes the front end to `client/dist`. Set `VITE_API_URL` first, because it is compiled in. |
| `npm start` | Starts the API only |

The tests need no configuration and never use your own database. The first integration run downloads a MongoDB binary (about 160 MB).

## Deployment

**The app has not been deployed yet**, so there is no live link. The repository is prepared for MongoDB Atlas, Render and Vercel:

1. **Atlas:** create a free cluster and a dedicated database user with a strong, generated password and only the `readWrite` role on the `interntrack` database. Copy the connection string and add the database name `interntrack`.
2. **Render:** choose **New > Blueprint** and select the repository. Render reads [`render.yaml`](render.yaml), generates `JWT_SECRET`, and asks for `MONGODB_URI` and `CLIENT_ORIGIN`. Use `http://localhost:5173` as the origin for now. Then open **Connect > Outbound** on the service page and add Render's outbound IP ranges for Singapore, the region in `render.yaml`, to the Atlas network access list. If the first start could not reach the database, deploy again.
3. **Vercel:** import the repository with **Root Directory** set to `client`, and set `VITE_API_URL` to `https://<render-service>.onrender.com/api`. [`client/vercel.json`](client/vercel.json) has the other settings.
4. **Render again:** set `CLIENT_ORIGIN` to the Vercel address.
5. **Check:** open `/api/health` on Render, then register, add an application, reload the page and log out on the live site.

**About `0.0.0.0/0`:** this Atlas rule is not required for Render. It lets any IPv4 address try to connect, so the database credentials become the main barrier. Use it only as a temporary fallback, and replace it with Render's ranges. See [MongoDB Atlas network security](docs/ARCHITECTURE.md#124-mongodb-atlas-network-security).

## Troubleshooting

| Problem | Likely cause |
| --- | --- |
| The API stops with "Invalid environment configuration" | The message names the variable. Usually `JWT_SECRET` is too short or still the placeholder. |
| The browser reports a CORS error | `CLIENT_ORIGIN` does not match the scheme, host and port in the browser's address bar. A trailing slash makes no difference. |
| The API stops with "Failed to start InternTrack API" | It cannot reach the database, and it does not start without one. Check `MONGODB_URI` and the Atlas access list. |
| `/api/health` answers `503` | The API is running but has lost its database connection. Check that MongoDB is still reachable. |
| `EADDRINUSE` | Another program uses the port. Change `PORT`, and `VITE_API_URL` with it. |
| Everyone gets "Too many requests" on Render | `TRUST_PROXY` is not `1`. |
| The integration tests cannot start MongoDB | The first download needs internet access. |
| A new tab asks you to sign in | This is by design: the session belongs to one tab. |

## Security practices

- Passwords are hashed with bcrypt (cost 12) and are never returned or logged.
- Every application query is limited to the signed-in user.
- Tokens are signed, expire after a day, and stop working when the account is deleted.
- Every request body, query and id is validated. Unknown fields are rejected, so a client cannot set the owner of a record.
- Signing in gives the same answer for an unknown email and a wrong password.
- Login and registration have their own, stricter request limit.
- Only listed origins may call the API from a browser, and responses carry security headers.
- Error messages never contain stack traces or database details.
- Secrets live in environment variables. `.env` files are ignored by Git, and only examples with placeholders are committed.

What is **not** protected is listed under [known limitations](#known-limitations).

## Testing

All results are from 23 December 2026, on Node.js 22.

| Check | Command | Result |
| --- | --- | --- |
| Server unit tests | `npm run test:unit --workspace server` | **62 passed**, 0 failed, 0 skipped |
| Server integration tests | `npm run test:integration --workspace server` | **75 passed**, 0 failed, 0 skipped |
| Client tests | `npm run test:client` | **208 passed**, 0 failed, 0 skipped |
| **All repository tests** | `npm test` | **345 passed** (62 + 75 + 208) |
| Statement coverage | `npm run test:coverage` | Server 97.5 %, client 97.0 % |
| Production build | `npm run build` | Succeeds |

The unit tests mock the database models, and the client tests mock the API. The integration tests run the real API against a real MongoDB server that starts in memory.

**The complete app** was also run in production mode, with a throwaway MongoDB database. These checks are separate from the 345 tests. Their scripts are not part of the repository, so they are not an automated regression suite:

- 51 checks of the API and the database passed, including CORS, forged tokens, rate limiting and access by another user.
- 26 checks in a real browser (Chromium) passed, from registration to logging out. They also reproduced the limitations below.
- An accessibility scan (axe-core, WCAG 2.2 AA rules) of 13 views on desktop and phone found no violations.
- MongoDB Atlas: earlier on 23 December the API code was run against a throwaway database on Atlas, and 16 of 16 checks passed, from registration to deletion. In the development database only the connection and both indexes were confirmed, read-only. The later checks above used a local MongoDB server.

Which kind of evidence covers which workflow is shown in [ARCHITECTURE.md](docs/ARCHITECTURE.md#111-verification-scope).

**Not tested:** the deployed system, load, browsers other than Chromium, real phones, and real screen readers.

## Known limitations

**Confirmed by running the app.** An automated test covers only the general validation message. The other four have none yet.

| Limitation | What happens | Where |
| --- | --- | --- |
| Duplicate records | Two save requests at the same moment create two records. The button is disabled while saving, and an ordinary double click created only one record. A retry after a lost response can also create a second one. | `ApplicationFormPage.jsx`, `createApplication` |
| Last save wins | If two tabs edit the same application, the later save overwrites the earlier one without a warning, because the form sends every field and the API does not compare versions. | `ApplicationFormPage.jsx`, `updateApplication` |
| Technical error texts | Without a connection the user reads "Network Error", and after ten seconds "timeout of 10000ms exceeded". | `getErrorMessage` in `format.js` |
| General validation message | If only the server refuses a field, the form shows "Request validation failed." and not which field. | `ApplicationFormPage.jsx` |
| Reload during an outage | If the API cannot be reached while a page loads, the user is signed out and has to sign in again. | `AuthContext.jsx` |

**Security and accounts**
- JavaScript can read the session token (`sessionStorage`), so a cross-site scripting bug would expose it. An `httpOnly` cookie would be safer.
- "Log out" removes the token from the browser only. A copied token works until it expires, unless the account is deleted.
- Registration reveals that an email address already has an account. Signing in does not.
- There is no email verification, password reset or account deletion.
- Rate limits are per IP address and are kept in memory, so they reset on a restart.
- The front end has no Content-Security-Policy yet.

**Product and scale**
- There is no history of status changes, and there are no reminders, attachments, exports or undo. Leaving a form discards unsaved text without asking.
- Search reads all of one user's records, and so does sorting. That suits hundreds of applications per person, not hundreds of thousands.
- An older list request is cancelled when the filters change, but there is no second check for an answer that arrives anyway.
- A record with an unknown status, which only a direct write to the database can create, counts towards the total and towards no status.
- The repository has no end-to-end browser tests.

**Next steps**, in the order that would help most: a submission key against duplicates, a version check when saving, clearer error messages, a history of status changes, and password reset.

## AI development experience with Code0

Code0, Frigga's CodeZero extension for VS Code, was used as a development assistant to question the finished application. The screenshots show 25 questions from one conversation, grouped here into five activities. Claude Code compared the answers with the source and the tests, and took measurements where neither was enough. **None of the suggestions has been implemented, and Code0 changed no files of the project.**

| Activity | Development question | How Code0 helped | What was independently verified | Final outcome |
| --- | --- | --- | --- | --- |
| **1. Authentication and ownership** | Can the API trust a `userId` from the browser? | Explained why the owner must come from the token and be part of every query | A submitted `userId` gets `400`, and another user's record `404` | Existing design confirmed |
| **2. Validation and errors** | Why validate in the form, the API and the model? | Showed what each layer protects, and how omitted, empty and `null` fields differ | A status-only `PATCH` keeps the other fields, and `null` is refused | Design confirmed. Raw network messages noted as a limitation. |
| **3. Forms and async requests** | Can double clicks or slow answers cause wrong data? | Named the gaps and a way to test them | Two clicks in the same instant send two requests, and the API creates two records | Three gaps confirmed and documented |
| **4. MongoDB and paging** | Does the index fit the queries? | Advised measuring with `explain` | The index finds the records, but MongoDB sorts them in memory | A wrong claim in these documents corrected |
| **5. Tests and new fields** | How can one test be isolated, or a field be added safely? | Gave a plan for old records, and noticed that the edit form sends every field | Confirmed in the code. Its test commands did **not** work as described. | Plan and limitation recorded |

- [Code0 usage](docs/Code0_Evidence/README.md): why and how Code0 was used
- [Code0_Evidence](docs/Code0_Evidence/): the 20 original screenshots

## Other AI tools

Code0 was not the only AI tool in this project. Two others wrote the code, following the author's requirements and instructions:

- **OpenAI Codex** wrote the first version of the application, milestone by milestone, and later one set of fixes: tokens of deleted users, and dates that shifted between time zones.
- **Claude Code** did the audit, the hardening of the API, most of the tests, the redesign of the interface, the deployment files, the documentation and its diagrams, the screenshots and the demo video. It also carried out the checks of Code0's answers.

[AI_USAGE.md](docs/AI_USAGE.md) describes the author's own part, the contribution of each tool, and the issues found during review.

## Documents

| Document | Contents |
| --- | --- |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Diagrams, layers, authentication, queries, error handling, tests, design decisions |
| [Diagrams](docs/diagrams/README.md) | Structure, sequences, data, use cases, authentication, deployment |
| [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) | Every endpoint with its fields, responses and errors |
| [Code0 usage](docs/Code0_Evidence/README.md) | Why and how Code0 was used, next to the 20 screenshots |
| [AI_USAGE.md](docs/AI_USAGE.md) | Disclosure of all AI tools |

## Author

**Amartya Kunta**, candidate for the Software Developer Intern role at Frigga Cloud Labs.
<!-- Author: you can add public links here, for example your GitHub or LinkedIn profile. -->

No licence has been chosen yet, so please ask before reusing the code.
