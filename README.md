# InternTrack

A web app for keeping track of internship applications: where you applied, how far each one has got, and what you need to do next.

[![InternTrack dashboard with key figures, the application pipeline and recent applications](docs/screenshots/03-dashboard.png)](docs/demo/InternTrack_Demo.mp4)

*The dashboard. Click the picture for the 3-minute demo video.*

| At a glance | |
| --- | --- |
| **Stack** | MongoDB, Express, React, Node.js (MERN) |
| **Tests** | 137 server tests and 208 client tests, all passing ([report](docs/TESTING_REPORT.md)) |
| **Live demo** | Not deployed yet. Everything needed to deploy is in the repository ([steps](docs/SETUP_GUIDE.md#8-deploy)). |
| **Run it locally** | [Installation](#installation) |

## Contents

- **The product:** [Problem](#the-problem) · [Why this project](#why-this-project) · [Features](#features) · [User workflows](#user-workflows) · [Screenshots](#screenshots) · [Demo video](#demo-video)
- **How it works:** [Tech stack](#tech-stack) · [Architecture](#architecture) · [Front-end structure](#front-end-structure) · [Back-end structure](#back-end-structure) · [Database](#database) · [Authentication and authorization](#authentication-and-authorization) · [API](#api)
- **Running it:** [Environment variables](#environment-variables) · [Installation](#installation) · [Running](#running-the-app) · [Tests](#running-the-tests) · [Production build](#production-build) · [Deployment](#deployment)
- **Quality:** [Security](#security-practices) · [Testing results](#testing-results) · [Known limitations](#known-limitations) · [Future improvements](#future-improvements)
- **Process:** [AI development experience](#ai-development-experience) · [Code0 activities](#code0-activities) · [All documents](#all-documents) · [Author](#author)

## The problem

Students applying for internships send out many applications in a short time, and every company moves at its own pace. The usual tools are a spreadsheet, a notes app and an inbox. That holds up for a handful of applications and falls apart at thirty: it becomes hard to say which ones are waiting for a reply, which one has an interview next week, or what a job description said now that the posting has been taken down.

InternTrack gives every application one record, and turns those records into answers: how many are in each stage, which are recent, and where a particular one stands.

## Why this project

InternTrack was built for the Frigga Cloud Labs Software Developer Intern assessment.

The idea is small enough to finish properly and still needs most of what a real product needs: accounts, private data, forms with validation, searching and paging on the server, an aggregated dashboard, and a layout that works on a phone. That made it a good way to show the whole stack rather than one corner of it.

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
- Search by company or role, filter by status, and sort by date, company or last update, in either direction. These can be combined.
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

## User workflows

**First visit.** Create an account → an empty dashboard invites you to add your first application → fill in company and role (everything else is optional or pre-filled) → the application opens on its own page.

**When an email arrives.** Search for the company → open it → pick the new status → done. The dashboard totals follow.

**Planning the week.** Filter by *Assessment* or *Interview* → open each one → read the notes and the saved job description.

**Cleaning up.** Find the application → **Delete** → confirm.

Each screen is explained with pictures in the [user guide](docs/USER_GUIDE.md).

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

All 22 screenshots, including a tablet view and the dashboard and details page on a phone, are in [`docs/screenshots/`](docs/screenshots/).

## Demo video

<a href="docs/demo/InternTrack_Demo.mp4"><img src="docs/demo/poster.png" alt="Watch the demo video" width="560"></a>

[`docs/demo/InternTrack_Demo.mp4`](docs/demo/InternTrack_Demo.mp4) (3 min 12 s, no sound) goes through registration, adding an application, logging out, signing in, the dashboard, searching, filtering, sorting, changing a status, editing, deleting and logging out again.

It was recorded from the real application with a scripted browser, and has on-screen captions instead of a voice-over. Chapters and a narration script are in [DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md).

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
| Tooling | npm workspaces, GitHub Actions | One install for both apps, tests and build on every push to `main` |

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

On the server, each feature is a module with the same layers: **routes** (URLs) → **controller** (HTTP) → **service** (rules and queries) → **model** (data). [ARCHITECTURE.md](docs/ARCHITECTURE.md) follows one request through all of them.

### Front-end structure

```text
client/
├── src/
│   ├── app/                 Routes, and tests that cover whole user flows
│   ├── pages/               One component per screen
│   ├── features/
│   │   ├── auth/            Session context, route guards, sign-in and sign-up rules
│   │   ├── applications/    Form, table, filters, progress line, form validation
│   │   └── dashboard/       Key figures, status pipeline, recent list
│   ├── components/          layout/ (side menu, top bar, breadcrumbs) and common/ (shared pieces)
│   ├── hooks/ and lib/      Page titles, way back to the list, API client, helpers
│   ├── styles/              Design tokens, and one stylesheet per area
│   └── assets/fonts/        The typeface and its licence
├── vercel.json              Hosting settings
└── vite.config.js           Build and test settings
```

### Back-end structure

```text
server/
├── src/
│   ├── server.js            Connects to MongoDB, starts and stops the server
│   ├── app.js               Express app: middleware, health check, routes
│   ├── config/              Environment validation, database connection
│   ├── middleware/          Token check, rate limits, error handling
│   ├── modules/
│   │   ├── auth/            Register, sign in, current user
│   │   ├── applications/    CRUD, search, statistics
│   │   └── users/           User model
│   └── utils/               HTTP error type
└── tests/
    ├── unit/                Fast tests with the database mocked
    └── integration/         The real API against a real MongoDB server
```

## Database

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
| `userId` | The owner, taken from the token |
| `companyName`, `role` | Required, up to 160 characters each |
| `status` | *Applied* (default), *Assessment*, *Interview*, *Offered* or *Rejected* |
| `applicationDate` | A calendar day, today by default |
| `jobUrl` | Optional, `http` or `https` only |
| `jobDescription`, `notes` | Optional, up to 20,000 and 10,000 characters |

Both also have `createdAt` and `updatedAt`, set automatically.

Indexes: a **unique** index on `users.email`, and a compound index on `applications.userId + applicationDate` that serves the list in its default order. The reasoning is in [DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md).

## Authentication and authorization

1. **Register or sign in.** The API checks the input, hashes the password with bcrypt (or compares it with the stored hash) and returns a signed token (JWT) that is valid for one day.
2. **Keep the session.** The browser stores the token in `sessionStorage` and sends it as `Authorization: Bearer <token>` with every request.
3. **Check every request.** The API verifies the signature, the algorithm and the expiry date, and that the user still exists. Anything else gets `401`, and the app returns to the sign-in page.
4. **Check ownership.** The user id comes from the token, never from the request. Every query for an application includes it, so asking for someone else's application answers `404`, exactly as if it did not exist.

The trade-offs of this design, and diagrams of each step, are in [AUTHENTICATION_FLOW.md](docs/AUTHENTICATION_FLOW.md).

## API

Base path `/api`. All routes except health, register and login need a token.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Is the API running, and is the database connected? |
| `POST` | `/auth/register` | Create an account |
| `POST` | `/auth/login` | Sign in |
| `GET` | `/auth/me` | The signed-in user |
| `GET` | `/applications` | List, with `search`, `status`, `sortBy`, `order`, `page`, `limit` |
| `POST` | `/applications` | Create |
| `GET` | `/applications/stats` | Totals per status and the five most recent |
| `GET` | `/applications/:id` | Read one |
| `PATCH` | `/applications/:id` | Change some fields |
| `DELETE` | `/applications/:id` | Delete |

Errors always have the same shape, `{ "error": { "message": "..." } }`, with a list of fields when validation fails. Requests, responses and error codes are in [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

## Environment variables

**Server** (`server/.env`)

| Variable | Default | Notes |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/interntrack` | Must be set in production |
| `JWT_SECRET` | none, **required** | At least 32 characters. The placeholder from the example file is refused. |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed browser origins, separated by commas. Must be set in production. |
| `PORT` | `5000` | |
| `NODE_ENV` | `development` | |
| `JWT_EXPIRES_IN` | `1d` | |
| `TRUST_PROXY` | `0` | Number of proxies in front of the API. `1` on Render. |
| `RATE_LIMIT_API_MAX` | `300` | Requests per IP address per 15 minutes |
| `RATE_LIMIT_AUTH_MAX` | `20` | Failed sign-ins, and registrations, per IP address per 15 minutes |

**Client** (`client/.env`)

| Variable | Example | Notes |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5000/api` | Includes `/api`. Compiled in when the front end is built. |

The server checks its configuration when it starts and stops with a clear message if something is missing or unsafe.

## Installation

You need **Node.js 20 or newer** (22 recommended) and a **MongoDB** database, either local or a free [Atlas](https://www.mongodb.com/atlas) cluster.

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

The [setup guide](docs/SETUP_GUIDE.md) has the detailed version, including Atlas and troubleshooting.

## Running the app

```bash
npm run dev
```

This starts the API on http://localhost:5000 and the web app on http://localhost:5173. Open the web app and create an account. To check the API on its own, open http://localhost:5000/api/health.

## Running the tests

```bash
npm test                  # everything
npm run test:server       # API tests
npm run test:client       # front-end tests
npm run test:coverage     # everything, with coverage
```

The tests need no configuration and never touch your own database. The first server run downloads a MongoDB binary (about 160 MB) for the integration tests.

## Production build

```bash
npm run build             # writes the front end to client/dist
npm start                 # starts the API
```

Set `VITE_API_URL` before building, because it is compiled into the front end.

## Deployment

The repository is prepared for MongoDB Atlas, Render (API, from [`render.yaml`](render.yaml)) and Vercel (front end, from [`client/vercel.json`](client/vercel.json)). The build and start commands were tested on a clean copy of the repository. **The app has not been deployed yet**, so there is no live link. The steps are in the [setup guide](docs/SETUP_GUIDE.md#8-deploy).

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

What is **not** protected is written down too: see [known limitations](docs/KNOWN_LIMITATIONS.md#security-and-accounts).

## Testing results

| Check | Result |
| --- | --- |
| Server tests | **137 passed**, 0 failed (62 unit, 75 against a real MongoDB server) |
| Client tests | **208 passed**, 0 failed |
| Statement coverage | Server 97.5 %, client 97.0 % |
| Production build | Succeeds |
| Accessibility scan (axe-core) | 37 views on desktop and phone, no violations |
| MongoDB Atlas | 16 of 16 checks passed in a throwaway database |

Measured on 23 December 2026. How each number was produced, the bugs that testing found, and what was not tested are in [TESTING_REPORT.md](docs/TESTING_REPORT.md).

## Known limitations

- The session is kept per browser tab, and JavaScript can read the token. An `httpOnly` cookie would be safer.
- There is no email verification, password reset or account deletion.
- "Log out" removes the token from the browser. The server cannot revoke a token before it expires.
- There is no history of status changes, and no reminders or attachments.
- Search cannot use an index. It scans one user's applications, which is fine for hundreds but not for millions.
- There are no automated end-to-end browser tests in the repository.

The complete list, with the reason and the next step for each, is in [KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md).

## Future improvements

In the order they would help a user most:

1. A timeline for each application, showing when its status changed.
2. Reminders for interviews and follow-ups.
3. Password reset and email verification.
4. Export to CSV, and import from a spreadsheet.
5. Sessions in an `httpOnly` cookie with refresh tokens.
6. End-to-end browser tests in CI.

## AI development experience

AI tools were used on this project, and the repository says where. In short:

- **OpenAI Codex** made one set of fixes (tokens of deleted users, dates shifting between time zones).
- **Claude Code** did the audit, the hardening of the API, most of the tests, the accessibility and layout fixes, the redesign of the interface, the deployment files, the documentation, the screenshots and the demo video.
- The results were checked by running them: with tests, including tests against a real MongoDB server, and by looking at the app in a real browser. The Git history shows each step. Some AI output was wrong on the first try, and those mistakes are listed too, with how they were caught.

The full account is in [AI_USAGE.md](docs/AI_USAGE.md). This summary covers the work after the first version. For the first version, see [section 1](docs/AI_USAGE.md#1-the-original-application) of that document.

## Code0 activities

**Status: planned, not performed yet.** Five activities with Code0 (Frigga's CodeZero AI IDE) are prepared in [CODE0_LOG.md](docs/CODE0_LOG.md): explaining the code, a security review, writing tests, hunting for bugs and reviewing the changes. The results and evidence will be added there after the activities have really been carried out.

## All documents

| Document | Contents |
| --- | --- |
| [PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) | A two-page summary: problem, users, decisions, current status |
| [USER_GUIDE.md](docs/USER_GUIDE.md) | How to use the app, screen by screen |
| [SETUP_GUIDE.md](docs/SETUP_GUIDE.md) | Installing, running, deploying, troubleshooting |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Components, layers, one request from end to end |
| [DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) | Collections, validation, indexes, queries |
| [AUTHENTICATION_FLOW.md](docs/AUTHENTICATION_FLOW.md) | Sessions, ownership, threats considered |
| [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) | Every endpoint, with real responses |
| [TESTING_REPORT.md](docs/TESTING_REPORT.md) | What was tested, how, and the results |
| [KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) | What the app does not do, and why |
| [DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) | Video chapters, narration, and how to add a voice-over |
| [AI_USAGE.md](docs/AI_USAGE.md) | Which AI tools were used, and how their output was checked |
| [CODE0_LOG.md](docs/CODE0_LOG.md) | Code0 activities: plan, prompts and evidence |

## Author

**Amartya**, candidate for the Software Developer Intern role at Frigga Cloud Labs.
<!-- Author: add your full name and any public links you want here, for example your GitHub or LinkedIn profile. -->

No licence has been chosen yet, so please ask before reusing the code.
