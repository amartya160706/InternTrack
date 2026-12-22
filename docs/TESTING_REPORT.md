# Testing report

Everything in this report comes from commands that were actually run. Numbers are copied from the tool output, not estimated. Where something was **not** tested, that is stated in [section 9](#9-what-was-not-tested).

## 1. Summary

| Check | Command | Result |
| --- | --- | --- |
| Server tests (unit and real-database integration) | `npm run test:coverage --workspace server` | **137 passed, 0 failed, 0 skipped** in 12 suites |
| Client tests (components and flows) | `npm run test:coverage --workspace client` | **59 passed, 0 failed, 0 skipped** in 11 files |
| Production build | `npm run build` | **Succeeded** in 6.2 s, 2,191 modules |
| Repeatability | Both suites run three times in a row | Identical results each time |
| Real MongoDB (in memory) | part of the server suite | 75 integration tests passed |
| MongoDB Atlas | guarded round trip with the real API code | 16 of 16 checks passed ([section 5](#5-mongodb-verification)) |
| Fresh clone | built like Render and Vercel, and started by following the README | Passed ([section 6](#6-fresh-clone-checks)) |
| Accessibility scan (axe-core) | scripted browser scan of 17 screens | **0 violations** after fixes ([section 7](#7-browser-level-checks)) |

## 2. Environment

| Item | Value |
| --- | --- |
| Date of the final runs | 2026-12-23 |
| Machine | Ubuntu 24.04.3 LTS, Linux 6.8.0, 8 CPU cores |
| Node.js / npm | v22.23.5 / 10.9.9 |
| Server test tools | Jest 29.7.0, Supertest 7, `mongodb-memory-server` 12.1.0 |
| Test database | A real `mongod` 8.3.16 process started by `mongodb-memory-server` on a random port, with an empty database per run |
| Client test tools | Vitest 5.1.2, React Testing Library 16, jsdom |
| Coverage | V8 coverage in both suites |

The server tests set their own environment (`server/tests/setup-env.cjs`). They **never read `server/.env`** and never connect to the development or production database. The integration helpers refuse to use a database whose name does not contain "test".

## 3. Server tests

Command: `npm run test:coverage --workspace server`. Wall-clock time was about 45 seconds.

```text
Test Suites: 12 passed, 12 total
Tests:       137 passed, 137 total
Snapshots:   0 total
```

The only warning in the output is Node's `ExperimentalWarning: VM Modules is an experimental feature`. Jest needs that flag (`--experimental-vm-modules`) to run ES modules, and it is harmless.

### Results per suite

| Suite | Tests | What it covers |
| --- | --- | --- |
| `unit/applications.test.js` | 17 | Application routes with the database mocked: owner set from the token, validation, ownership-scoped queries and 404s, id checks, sort options, unknown query parameters rejected, empty and privileged updates, a bearer token required on every route, tokens for deleted users. |
| `unit/auth.test.js` | 11 | Register and login routes with mocks: bcrypt hash stored and never returned, 409 for a duplicate without database details, validation and weak passwords, one generic login error, missing, malformed, invalid and expired tokens, a deleted user's token, a failing user lookup answering 500 without details. |
| `unit/cors.test.js` | 4 | Allowed and blocked origins, several origins, requests without an origin. |
| `unit/env.test.js` | 12 | Environment parsing: defaults, weak and placeholder secrets, production rules, origin lists, proxy count. |
| `unit/errorHandler.test.js` | 9 | Error shapes: `HttpError` status and message, Zod failures listing fields, duplicate-key and Mongoose validation and cast errors, bad JSON, oversized body (413), unexpected errors that hide their details, unknown routes. |
| `unit/health.test.js` | 3 | Health endpoint when the database is connected and when it is not, and the JSON 404. |
| `unit/models.test.js` | 3 | Email normalised and the password hash never serialised; ownership, statuses, date default and compound index defined; unsupported statuses and non-HTTP URLs rejected. |
| `unit/rateLimiters.test.js` | 3 | Limits, messages and the "only failed logins count" setting. |
| `integration/applications.integration.test.js` | 49 | Real MongoDB: create with defaults and trimming; 13 kinds of invalid input that must store nothing (missing or oversized fields, bad status, `javascript:` and `ftp:` links, impossible, numeric and null dates, another owner, unknown fields); pagination (every record exactly once, short last page, empty page beyond the end, page size); filters and sorting; query parameters and an operator-injection attempt rejected; case-insensitive search that treats regular-expression characters literally; case-insensitive sort; read, partial update, clearing fields and delete; the statistics aggregation; ownership isolation between two users; the compound index; data still served after the connection is closed and reopened. |
| `integration/auth.integration.test.js` | 22 | Real MongoDB: a normalised user stored with a bcrypt hash that is never returned; a token that identifies the user and expires; the unique email index; a duplicate email in any letter case; **two simultaneous registrations for one email (one 201, one 409)**; eight kinds of invalid registration that store nothing; login ignoring email case; the same answer for a wrong password and an unknown email; protected routes requiring a token; **expired, wrongly signed, unsigned and malformed tokens**; and a correctly signed token whose user was **deleted**. |
| `integration/database.integration.test.js` | 2 | Connecting waits until the indexes exist, then disconnects cleanly; an unreachable server fails fast with a clear error. |
| `integration/health.integration.test.js` | 2 | Health reports `connected` with a real connection and `degraded` after it is closed. |
| **Total** | **137** | 62 unit tests and 75 integration tests |

### Server coverage

| Metric | Result |
| --- | --- |
| Statements | **97.53 %** (711 of 729) |
| Branches | **89.71 %** (157 of 175) |
| Functions | **97.61 %** (41 of 42) |
| Lines | **97.53 %** (711 of 729) |

`server.js` (the file that starts the listener) is excluded from coverage because it only wires start-up. Files below 95 % statements are `config/env.js` (81 %: the branch that exits the process on an invalid environment), `middleware/requireAuth.js` (94 %), `auth.controller.js` (94 %) and `user.model.js` (93 %).

Coverage shows which lines ran, not whether the assertions are good. The suites were written around behaviours, listed above, rather than around line counts.

## 4. Client tests

Command: `npm run test:coverage --workspace client`. Duration about 10 seconds.

```text
Test Files  11 passed (11)
     Tests  59 passed (59)
```

| File | Tests | What it covers |
| --- | --- | --- |
| `app/App.test.jsx` | 8 | Sign-in and registration validation messages; protected routes redirecting to sign-in; dashboard statistics and list rendering from API data; search and status filters sent to the API; a validated application form submission; API authentication errors shown to the user. |
| `app/AppFlows.test.jsx` | 22 | Registration storing the session; the server's message for a duplicate email; session restore; a rejected token and a mid-use expiry both returning to sign-in; skip link and tab titles; the closed mobile menu hidden from keyboards and screen readers; the mobile header as a landmark; the not-found page; the sort button named after what it shows and does; the list keeping rows on screen while a search loads; stepping back a page after deleting its last row; error with retry, first-run empty state, and clear-filters on no match; creating, editing (saved with PATCH), client-side validation, save failures; one-step status change and its failure; a missing application. |
| `app/FormErrors.test.jsx` | 3 | For the sign-in, registration and application forms: required fields are marked, each error message is linked to its field and only while there is an error, and focus moves to the first field with an error. |
| `app/FrontendFlows.test.jsx` | 4 | Details page and edit route; delete requiring confirmation; requesting the next page; logout returning to sign-in. |
| `components/common/ConfirmDialog.test.jsx` | 5 | Announced as an alert dialog with focus on the safe choice; Escape cancels unless a delete is in progress; Tab and Shift+Tab stay inside; backdrop click cancels but a click inside does not; focus returns to the opener. |
| `components/common/ErrorBoundary.test.jsx` | 2 | A recovery message instead of a blank page when a component crashes; children render normally otherwise. |
| `features/applications/applicationDate.test.js` | 6 | The stored calendar date is preserved in the edit form; a date is shown as the same calendar day in four time zones from Los Angeles to Auckland; a new application defaults to the local date. |
| `features/dashboard/RecentApplications.test.jsx` | 3 | Rows link to their application and show role and status; the date is right in time zones behind UTC; an empty account is offered a first application. |
| `features/dashboard/StatusChart.test.jsx` | 3 | Every status and count is available as text; the drawn chart is hidden from assistive technology and out of the Tab order; an account without applications gets an invitation instead of an empty ring. |
| `hooks/useDocumentTitle.test.jsx` | 2 | The tab title is prefixed and follows changes; it falls back to the product name. |
| `lib/api.test.js` | 1 | An expired session is cleared and an unauthorised event announced. |
| **Total** | **59** | |

### Client coverage

| Metric | Result |
| --- | --- |
| Statements | **88.42 %** (405 of 458) |
| Branches | **79.69 %** (259 of 325) |
| Functions | **80.79 %** (122 of 151) |
| Lines | **94.38 %** (336 of 356) |

Without a `client/.env` file the branch figure is 80 % (260 of 325), because the built-in default for the API address is then used and counts as one more covered branch.

The weakest files are `ApplicationTable.jsx` (75 % of statements) and `App.jsx` (77 %, lazy-loaded pages). How things look, including the chart, is checked in a real browser instead, because jsdom does not draw anything. `main.jsx` is excluded.

## 5. MongoDB verification

Three different checks, each answering a different question.

**a) Does the code behave correctly against a real MongoDB server?** The 75 integration tests above run the real Express app against a real `mongod` (8.3.16). This is where indexes, collation, aggregation, concurrency and reconnection are checked. A mock cannot do that.

**b) Is the real development database set up as the code expects?** A read-only script connected to the Atlas development database (`interntrack_dev`) and looked at metadata only. It read no documents and wrote nothing.

| Check | Result |
| --- | --- |
| Connection with the `mongodb+srv` string from `server/.env` | Connected |
| `ping` | `{ ok: 1 }` |
| Server version | MongoDB 8.0.40 |
| Collections | `users` and `applications` |
| `users` indexes | `_id_` and **`email_1` (unique)** |
| `applications` indexes | `_id_` and **`userId_1_applicationDate_-1`** |

**c) Does the real API code work against Atlas end to end?** A second script ran the actual Express app, with Supertest, against Atlas in a **throwaway database** named `interntrack_verify_<timestamp>`. A guard stops it from running unless the database name starts with that prefix. 16 of 16 checks passed:

1. The unique email index and the compound index were built on Atlas by `User.init()` and `Application.init()`.
2. `/api/health` reported the Atlas connection.
3. Register (201), duplicate email (409), and **two simultaneous registrations: exactly one 201 and one 409**.
4. Login (200) and a wrong password (401).
5. Create, search, update status and the `$facet` statistics, all returning correct data.
6. A second user could not read the first user's application (404).
7. **Data was still there after a full disconnect and reconnect.**
8. Delete (200), then 404.

One thing did not go as planned, and it is worth recording. The final step, `dropDatabase`, was **refused by Atlas** because the database user does not have that privilege (which is sensible least privilege for an app user). The script therefore left the throwaway database behind. It was cleaned up straight afterwards by dropping its two collections with a second guarded script (the name was hard-coded and checked), which leaves an empty database that MongoDB removes. A repeat of the read-only check confirmed that `interntrack_dev` was unchanged. No document in `interntrack_dev` was read or modified at any point.

## 6. Fresh-clone checks

### Deployment simulation

On 2026-12-22 the committed files were exported with `git archive` to an empty folder, so that nothing from the working directory could leak in:

| Step | Result |
| --- | --- |
| `npm ci --omit=dev --workspace server` (the Render build command) | 122 packages installed, with no React, Vite or Jest |
| Start with `NODE_ENV=production`, `TRUST_PROXY=1` and a throwaway database | Started and reported `"database": "connected"` |
| CORS | The allowed origin received `Access-Control-Allow-Origin`, another origin did not |
| Register, create an application, statistics | Worked |
| Unauthenticated list | 401 |
| Request with a simulated `X-Forwarded-For` header | The log showed the real client IP, with no proxy or rate-limit validation errors |
| `npm install` then `npm run build` inside `client/` with `VITE_API_URL` set (the Vercel build) | Succeeded, and the API URL was compiled in |

This is a simulation, not a deployment. **The app has not been deployed to Render or Vercel as part of this report.**

### The way a reviewer would start it

On 2026-12-23 commit `ec24b82` was cloned to an empty folder, and the steps in the README were followed with a throwaway local database and spare ports:

| Step | Result |
| --- | --- |
| `npm ci` | Succeeded, 0 known vulnerabilities |
| Server tests, client tests | 137 passed, 59 passed |
| `npm run build` | Succeeded |
| `.env` files created from the examples, then both development servers | Started, with `"database": "connected"` |
| Scripted walk-through in Chromium: protected page, register, add, reload, change status, search with and without a match, delete, log out | 9 of 9 checks passed, no errors in the browser console |

## 7. Browser-level checks

The screenshots in [`screenshots/`](screenshots/) and the video in [`demo/`](demo/) were produced by scripted Chromium sessions driving the real front end against the real API and a real MongoDB server (an isolated demo stack: its own ports and its own database). They show the flows working. They are not an automated regression suite.

Looking at those images found problems that no unit test had caught, all fixed: text that was too small, two competing "Add application" buttons, a status control that overflowed its card on phones, a success banner touching the link below it, and a status label that lost its colour on the details page.

### Accessibility scan

Every screen was scanned in Chromium with [axe-core](https://github.com/dequelabs/axe-core) 4.14.1, using its rules for WCAG 2.0, 2.1 and 2.2 (levels A and AA) and its best-practice rules.

**The first scan found problems on every screen: 25 rule violations in total.** All of them were fixed, and the final scan found none.

| Found | Fix |
| --- | --- |
| Many text colours were too light, some as low as 2.4:1 where 4.5:1 is needed. | Darker text colours. The most used one is now 5.1:1 on the page background and 5.5:1 on cards. |
| The segments of the status chart had no text alternative, and the chart was an unnamed stop for the Tab key. | The drawing is hidden from assistive technology and skipped by Tab. The same numbers are in the list beside it, which now has a name. |
| The sort button said "Descending" on screen but had a different name for screen readers and voice control. | Its name now starts with the visible text: "Descending, switch to ascending". |
| On phones, the top bar was not part of any page landmark. | It is now a `<header>`. |

| Final scan (17 screens) | Result |
| --- | --- |
| Desktop: sign in, sign in with errors, register, dashboard, list, list without matches, add form, add form with errors, details, delete dialog, edit form, not found, empty dashboard, empty list | 0 violations |
| Phone: dashboard, list, open menu | 0 violations |

On three screens axe could not decide about contrast by itself, because the text sits on top of the chart or behind the dialog's grey layer. The chart's centre text was checked by calculation (5.5:1 and higher), and the texts behind the dialog are the same ones that pass on the other screens.

**A scan cannot find everything.** While checking the results by hand, a gap turned up that axe does not report: error messages were not linked to their fields, so a screen reader would have said "invalid" without the reason. That is fixed on all three forms and covered by tests. The browser's accessibility tree now reports, for example: name "Company name", required, invalid, description "Enter the company name."

This is still not a test with a real screen reader. See [section 9](#9-what-was-not-tested).

## 8. Bugs and weaknesses found while testing

| Found by | Problem | Fix |
| --- | --- | --- |
| Review | A token kept working after its user was deleted. | `requireAuth` checks the user still exists. Test added. |
| Review | Application dates could shift by a day depending on the time zone. | Calendar-day handling on the client. Tests added. |
| Review | `z.coerce.date()` accepted `null`, `true` or numbers and turned them into a date in 1970. | Strict ISO date schema. Tests added. |
| Integration test | The update call used the deprecated Mongoose option `new: true`. | `returnDocument: 'after'`. |
| Integration test | A fail-fast connection test took ten seconds because a connect option overrode the timeout. | Timeout made a parameter. |
| Review | MongoDB's default sort puts every capital letter before lower-case ones, so "apple" sorted after "Zebra". | Collation with strength 2, with a test. |
| Review | Duplicate-key errors on registration could surface as a generic server error. | Mapped to 409, with a concurrency test. |
| Review | Behind Render's proxy all visitors would share one rate-limit bucket. | Configurable `TRUST_PROXY`, verified with a simulated header. |
| Writing a missing test | **The dashboard showed application dates one day early for anyone in a time zone behind UTC** (for example 14 December instead of 15 December in Los Angeles). An earlier fix had covered the list and the details page but missed this one, and the existing date test could not notice, because it ran in the developer's own time zone. | The dashboard uses the same date function as the other pages. New tests run in time zones on both sides of UTC. |
| Accessibility scan | Low contrast, an unlabelled chart, a mismatched button name, content outside landmarks. | See [section 7](#7-browser-level-checks). Tests added for the chart, the button and the landmark. |
| Manual check after the scan | Form errors were not linked to their fields. | `aria-describedby` on every field, with tests. |

## 9. What was not tested

- **No browser end-to-end tests in the repository.** The screenshots and video came from throwaway scripts, which are not part of the project.
- **No testing with a real screen reader.** The axe scan and the checks above cover what tools can detect, which is only a part of accessibility.
- **No load or performance testing.** Nothing here says how many users the app can serve.
- **No test of the live, deployed system**, because it has not been deployed yet. Once it is, repeat the checks in the [setup guide](SETUP_GUIDE.md#step-5-test-the-deployed-app).
- **Cold-start time and password-hashing time on the free hosting tier** have not been measured.
- **Browsers other than Chromium** were not used.
- The GitHub Actions workflow has not run yet, because the repository has not been pushed.

## 10. How to reproduce

```bash
npm ci
npm run test:coverage            # both suites with coverage tables
npm run build                    # production build of the client
```

The first server run downloads a MongoDB binary (about 160 MB). See the [setup guide](SETUP_GUIDE.md#6-run-the-tests).
