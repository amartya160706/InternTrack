# Architecture

InternTrack is a conventional three-tier web application built on the MERN stack:

- a **React single-page app** that runs in the browser,
- an **Express API** that holds the business rules, and
- a **MongoDB database** that stores users and applications.

The two code bases live in one repository as npm workspaces (`client/` and `server/`), so one `npm install` sets up both and one command runs both.

## System overview

```mermaid
flowchart LR
    subgraph Browser
        SPA["React app<br/>(Vite build)"]
    end
    subgraph Static["Static hosting (Vercel)"]
        FILES["index.html, JS, CSS"]
    end
    subgraph Host["API host (Render)"]
        API["Express API<br/>Node 22"]
    end
    subgraph Cloud["MongoDB Atlas"]
        DB[("users<br/>applications")]
    end

    SPA -- "1. loads" --> FILES
    SPA -- "2. HTTPS + JSON<br/>Authorization: Bearer token" --> API
    API -- "3. Mongoose" --> DB
```

The browser downloads static files once, then talks to the API only for data. The API is the only component that touches the database, and it is the only place where rules are enforced. The front end validates forms for a good user experience, but nothing in the browser is trusted.

## Components

| Component | Responsibility | Technology |
| --- | --- | --- |
| Client | Screens, forms, client-side validation, routing, holding the session token | React 18, React Router 7, react-hook-form, Zod, axios, Vite 7 |
| API | Authentication, authorization, validation, business rules, persistence | Node.js 22, Express 4, Zod 4, jsonwebtoken, bcryptjs |
| Security middleware | Headers, CORS, rate limiting, body size limit | helmet, cors, express-rate-limit |
| Database | Durable storage, unique email, indexes | MongoDB (Atlas), Mongoose 9 |
| Tests | Behaviour checks at unit, integration and component level | Jest 29, Supertest, mongodb-memory-server, Vitest 5, Testing Library |

## Repository layout

```text
InternTrack/
├── package.json            npm workspaces + root scripts (dev, build, test)
├── render.yaml             Render blueprint for the API
├── .nvmrc                  Node version (22)
├── client/
│   ├── vercel.json         Vercel build, SPA rewrite, security headers
│   ├── vite.config.js      Vite, Vitest and coverage configuration
│   └── src/
│       ├── main.jsx        entry: ErrorBoundary > BrowserRouter > App
│       ├── app/            route table (App.jsx) and app-level tests
│       ├── pages/          one component per screen
│       ├── features/       auth/, applications/, dashboard/ building blocks
│       ├── components/     layout/ (side menu, top bar, breadcrumbs, account menu)
│       │                   common/ (form fields, badges, alerts, dialog, ...)
│       ├── hooks/          document title, way back to the list, scroll position
│       ├── lib/            api.js (axios), format.js, constants.js
│       ├── styles/         tokens.css (design tokens), one file per area
│       └── assets/fonts/   the typeface, served by the app itself
├── server/
│   ├── tests/              unit/ and integration/ (real MongoDB)
│   └── src/
│       ├── server.js       start-up and graceful shutdown
│       ├── app.js          middleware pipeline and route mounting
│       ├── config/         env validation, database connection
│       ├── middleware/     requireAuth, rate limiters, error handler
│       ├── modules/        auth/, applications/, users/ (feature folders)
│       └── utils/          HttpError
└── docs/                   this documentation, screenshots, demo video
```

## Backend

### Layers

Each feature folder under `server/src/modules/` has the same small set of files:

```text
routes  ->  controller  ->  service  ->  model
(URLs)      (HTTP in/out)   (rules, queries)   (schema, indexes)
```

- **Routes** map a URL and method to a controller and attach middleware (for example `requireAuth`).
- **Controllers** parse the request with a Zod schema, call a service and turn the result into an HTTP response. They contain no database code.
- **Services** hold the business rules and all queries. Because they take plain arguments (a user id and some data), they can be tested without HTTP.
- **Models** define the Mongoose schema, constraints and indexes.

This is the MVC idea with "view" replaced by JSON. It keeps each file small and makes it obvious where a change belongs: a new field touches the model, the Zod schema and the service, and nothing else.

### Request pipeline

```mermaid
flowchart TD
    REQ[Incoming request] --> HEL[helmet: security headers]
    HEL --> COR[CORS allow-list]
    COR --> JSN["express.json (1 MB limit)"]
    JSN --> LOG[morgan request log]
    LOG --> HLT{"GET /api/health ?"}
    HLT -- yes --> HOK["200 ok or 503 degraded"]
    HLT -- no --> LIM["API rate limiter (300 / 15 min / IP)"]
    LIM --> ROUTE{Route}
    ROUTE -- "/api/auth/*" --> AUTHLIM["auth rate limiter (20 / 15 min / IP)"] --> AUTHC[auth controller]
    ROUTE -- "/api/applications/*" --> RA[requireAuth] --> APPC[application controller]
    AUTHC --> SVC[service]
    APPC --> SVC
    SVC --> MDL[("Mongoose models")]
    ROUTE -- other --> NF[404 JSON]
    NF -.-> ERR
    AUTHC -.-> ERR[central error handler]
    APPC -.-> ERR
```

Order matters here, and two choices are deliberate:

- The **health endpoint is registered before the rate limiter**, so the hosting platform's health checks never use up a visitor's quota.
- The **central error handler is last**. Every failure leaves the API in one shape, `{ "error": { "message": "..." } }`, and unexpected errors become a generic 500 so database details never reach the client.

### Configuration

`server/src/config/envSchema.js` validates every environment variable with Zod when the server starts. A missing or malformed value stops the process with a readable list of problems instead of failing later in a request. In production, `MONGODB_URI` and `CLIENT_ORIGIN` must be set explicitly because their development defaults would be wrong.

### Start-up and shutdown

`server.js` connects to MongoDB, waits for the model indexes to exist, and only then starts listening. On `SIGINT` or `SIGTERM` it stops accepting connections, lets in-flight requests finish and closes the database connection.

### Health check

`GET /api/health` reports whether the database connection is ready (`200` with `"database": "connected"`, or `503` with `"degraded"`). Render calls it to decide whether the service is up.

## Frontend

### Route structure

```mermaid
flowchart TD
    MAIN["main.jsx<br/>ErrorBoundary + BrowserRouter"] --> APP[App]
    APP --> AP[AuthProvider]
    AP --> RT[Routes]
    RT --> GR[GuestRoute]
    GR --> LOGIN["/login"]
    GR --> REG["/register"]
    RT --> PR[ProtectedRoute]
    PR --> LAY["AppLayout: side menu, top bar<br/>with breadcrumbs and account menu"]
    LAY --> DASH["/dashboard"]
    LAY --> LIST["/applications"]
    LAY --> NEW["/applications/new"]
    LAY --> EDIT["/applications/:id/edit"]
    LAY --> DET["/applications/:id"]
    RT --> NF["* (not found)"]
```

`ProtectedRoute` lets only signed-in people through, `GuestRoute` only the others: someone with a session who opens `/login` is sent on to the dashboard. An unknown address shows the not-found page, inside the layout for people who are signed in.

Pages are loaded with `React.lazy`, so each screen downloads its own code the first time it is opened. There is no chart library: the pipeline on the dashboard is plain HTML and CSS.

### State

There is no global state library. The app has three kinds of state, each in the simplest place that works:

| State | Where | Why |
| --- | --- | --- |
| Signed-in user, "session ready" and "signed out" flags | `AuthContext` (React context) | Needed by the route guards, the layout and the pages. |
| Search, filter, sorting and page of the list | The address (`/applications?status=Interview&page=2`) | Back, a reload and a bookmark all lead to the same list. |
| Server data (lists, details, stats) | Component state, fetched in `useEffect` | Each page owns its own data and re-fetches when its inputs change. |
| Form values | `react-hook-form` | Handles validation, errors and dirty state without re-rendering the whole form on each key press. |

The list page reads its filters from the address and re-fetches when they change. `listFilters.js` does the translation in both directions and replaces anything unknown with the default. Typing in the search box is **debounced** by 250 ms, so it does not send a request per key press, and a newer request cancels an older one with an `AbortController`, so slow responses cannot overwrite newer results. While a re-fetch is running the old rows stay on screen (dimmed) instead of flashing a spinner.

### Navigation

- **Breadcrumbs** are worked out from the address, so no page has to describe its own.
- **The way back.** When an application is opened from the list, the address of that list travels along in the router's state. "Back to applications", the breadcrumb and the redirect after deleting all return there. `useScrollMemory` restores the scroll position after Back.
- **Focus.** On a new page, focus moves to its content, so keyboard and screen reader users do not start in the menu again.
- **Logging out** is one function in `AuthContext`. The top bar, the side menu and the phone drawer all call it. See [AUTHENTICATION_FLOW.md](AUTHENTICATION_FLOW.md#on-the-client).

### Design system

- `tokens.css` is the only file with raw colours, type sizes, radii, shadows and durations. Everything else uses its variables.
- `designSystem.test.js` fails when a raw value appears elsewhere, when a variable is missing or unused, or when one of the text and background pairs in use has too little contrast.
- The status colours were chosen so that any two can be told apart with red-green or blue-yellow colour blindness. Each status also has an icon and its name.
- The logo, the status icons, the progress line on the details page and the empty states share one shape: steps that lead up to a goal.

### Talking to the API

`lib/api.js` creates one axios instance. A request interceptor adds the bearer token. A response interceptor clears the session on a 401 and notifies the auth context. The base URL comes from `VITE_API_URL`, which Vite bakes in at build time.

### Validation

Forms use Zod schemas through `@hookform/resolvers`. The server uses its own Zod schemas for the same rules. They are separate files on purpose, because the browser's check is a convenience and the server's check is the real one.

### Accessibility and robustness

- Skip link to the main content, one `h1` per page, a document title that changes per route.
- Every input has a label. `FormField` links each hint and error message to its field, so they are read out together.
- The delete dialog moves focus into itself, keeps Tab inside, closes with Escape and returns focus to the button that opened it.
- The phone drawer is hidden from assistive technology while closed, and the page behind it is out of reach while it is open.
- Status is shown with text and an icon as well as colour. The pipeline bar is hidden from assistive technology, because the list below it holds the same numbers as text.
- Animations are switched off for people who ask their system for reduced motion.
- Text colours meet the WCAG AA contrast ratio, checked with an automated scan (see [TESTING_REPORT.md](TESTING_REPORT.md#7-browser-level-checks)).
- An `ErrorBoundary` shows a recovery screen instead of a blank page if a component throws.

## One request, end to end

Creating an application:

1. The user fills in the form. `react-hook-form` and the Zod resolver check required fields and the URL format.
2. `api.post('/applications', values)` runs. The interceptor adds `Authorization: Bearer <jwt>`.
3. Express applies helmet, CORS, the JSON parser and the API rate limiter.
4. `requireAuth` verifies the token and confirms the user still exists, then sets `req.user.id`.
5. The controller parses the body with the strict Zod schema (unknown fields are rejected, dates must be ISO strings).
6. The service calls `Application.create({ ...input, userId })`. The user id comes from the token, never from the body.
7. Mongoose validates against the model and MongoDB stores the document.
8. The API answers `201 { application }`. The client navigates to the details page and shows "Application added."

## Deployment architecture

| Part | Host | Notes |
| --- | --- | --- |
| Static front end | Vercel (project root `client/`) | `vercel.json` sets the build, rewrites unknown paths to `index.html` so deep links and refreshes work, adds security headers and long-lived caching for hashed assets. |
| API | Render web service from `render.yaml` | Builds with `npm ci --omit=dev --workspace server`, so React and the test tools are not installed. Health check path `/api/health`. |
| Database | MongoDB Atlas | Connection string in `MONGODB_URI`. |

Wiring between them:

```mermaid
flowchart LR
    V["Vercel<br/>VITE_API_URL=https://api-host/api"] -. "browser calls" .-> R["Render<br/>CLIENT_ORIGIN=https://vercel-host<br/>TRUST_PROXY=1"]
    R -- "MONGODB_URI" --> A[("Atlas")]
```

- `VITE_API_URL` (Vercel) tells the browser where the API is. It is compiled into the bundle, so changing it needs a rebuild.
- `CLIENT_ORIGIN` (Render) is the list of browser origins that CORS allows. It must match the Vercel URL exactly, without a trailing slash.
- `TRUST_PROXY=1` (Render) makes Express read the visitor's real IP from `X-Forwarded-For`. Without it every visitor would share the proxy's IP and rate limiting would punish everyone at once.
- Atlas must allow connections from Render. Render's free tier has no fixed outgoing IP, so the Atlas network access list needs `0.0.0.0/0`. That is acceptable only because the database user has a strong password and limited rights. See [SETUP_GUIDE.md](SETUP_GUIDE.md).

The free Render tier stops an idle service. The first request after a pause takes around a minute while it starts again.

## Design decisions and trade-offs

| Decision | Reason | Cost |
| --- | --- | --- |
| Monorepo with npm workspaces | One clone, one install, shared tooling, easy to review as one project. | Deploy tools must be told which folder to use (Vercel root `client/`, Render's `--workspace server`). |
| Feature folders on the server | A change to "applications" stays inside one folder. | Slightly more files than one big `routes.js`. |
| Services separate from controllers | Rules and queries can be tested without HTTP. | One more layer to read. |
| Zod on both sides | One validation library, readable schemas, good error messages. | Rules exist twice (browser and server), by design. |
| JWT bearer token, no session store | The API stays stateless and works across two domains without cookie settings. | Tokens cannot be revoked early. The user-exists check on each request covers the main risk (deleted accounts). |
| React context plus component state, no Redux | The app has little shared state. | If the app grew a lot of cross-page state, a data-fetching library (such as TanStack Query) would be the next step. |
| Page-based pagination (`skip`/`limit`) | Simple, supports "page 3 of 7" and jumping to a page. | Slows down on very large collections; not a concern for one person's list. |
| Regular-expression search | Works with no extra setup and matches parts of words. | Cannot use an index. Acceptable for hundreds of rows per user. |
| Real MongoDB in tests (`mongodb-memory-server`) | Catches index, collation, aggregation and concurrency behaviour that mocks hide. | Tests need to download a MongoDB binary on first run. |
| Plain CSS with design tokens, no UI framework | A look of its own, small files, nothing to learn before reading the code. A test keeps the tokens in charge. | Common parts (dialog, menu, tooltip) had to be written and tested here. |

## Where to read more

- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for every endpoint.
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) for collections and indexes.
- [AUTHENTICATION_FLOW.md](AUTHENTICATION_FLOW.md) for login, tokens and ownership.
- [TESTING_REPORT.md](TESTING_REPORT.md) for what was tested and the results.
