# Runtime Behaviour: Sequence Diagrams

This document describes how InternTrack executes each user workflow: the participating components, the order of their interactions, the database operations performed and the outcome of success and failure. It complements the static view in [STRUCTURE.md](STRUCTURE.md). Endpoint contracts, including request and response bodies, are specified in the [API documentation](../API_DOCUMENTATION.md).

## Contents

| Figure | Workflow | Endpoint |
| --- | --- | --- |
| SEQ-1 | [Registration](#1-registration) | `POST /api/auth/register` |
| SEQ-2 | [Login](#2-login) | `POST /api/auth/login` |
| SEQ-3a | [Token verification on a protected request](#3a-token-verification-on-a-protected-request) | All protected endpoints |
| SEQ-3b | [Session restoration after a reload](#3b-session-restoration-after-a-reload) | `GET /api/auth/me` |
| SEQ-4 | [Create an application](#4-create-an-application) | `POST /api/applications` |
| SEQ-5 | [List applications](#5-list-applications) | `GET /api/applications` |
| SEQ-6 | [Search and filter](#6-search-and-filter) | `GET /api/applications` |
| SEQ-7a | [Update through the edit form](#7a-update-through-the-edit-form) | `GET` and `PATCH /api/applications/:id` |
| SEQ-7b | [Update the status only](#7b-update-the-status-only) | `PATCH /api/applications/:id` |
| SEQ-8 | [Delete an application](#8-delete-an-application) | `DELETE /api/applications/:id` |
| SEQ-9 | [Dashboard statistics](#9-dashboard-statistics) | `GET /api/applications/stats` |
| SEQ-10 | [Logout](#10-logout) | None |

## Reading the diagrams

**Notation.** Time runs from top to bottom, and the messages are numbered. A solid arrow is a call or request; a dashed arrow is a response. An arrow that ends in a cross is an aborted request. A note describes work performed inside a component. The numbered steps in the text summarise each sequence and do not correspond to the message numbers in the figure.

| Block | Meaning |
| --- | --- |
| `alt` / `else` | Alternatives, of which exactly one occurs |
| `opt` | A step that occurs only under the stated condition |
| `break` | The workflow ends at this point |
| `par` / `and` | Operations that run concurrently |

**Recurring participants**

| Participant | Meaning |
| --- | --- |
| Page component, such as `LoginPage` | The React component that handles user input and issues the request through `lib/api.js` |
| Middleware | Processing before the controller. The figures show only the parts relevant to the workflow, namely rate limiting and `requireAuth`. |
| Controller and service | The two layers of the feature module, combined into one participant: the controller validates and responds, the service applies rules and queries |
| MongoDB | The database, accessed by the service through a Mongoose model |

**Failures common to all requests.** The following conditions can affect any request. The figures include them only where they are of particular interest to the workflow.

| Condition | API behaviour | Client behaviour |
| --- | --- | --- |
| No response: connection lost, server unavailable, or 10-second timeout | None | Displays the text supplied by axios, such as "Network Error" |
| General rate limit exceeded: by default 300 requests per IP address in 15 minutes | `429` | Displays the message in the response |
| Missing, invalid or expired token on a protected endpoint | `401` from `requireAuth` | Ends the session and opens `/login` ([Figure SEQ-3a](#3a-token-verification-on-a-protected-request)) |
| Unexpected server error | `500` with a generic message; details are written to the server log only | Displays "An unexpected server error occurred." |

Session restoration is the exception: it treats every failure as the end of the session ([Figure SEQ-3b](#3b-session-restoration-after-a-reload)).

## 1. Registration

**Figure SEQ-1: Creating an account and starting a session** ([PNG](png/sequences-1-registration.png))

```mermaid
%%{init: {"sequence": {"actorMargin": 30, "width": 140, "noteMargin": 8}}}%%
sequenceDiagram
    autonumber
    actor U as User
    participant P as RegisterPage
    participant M as Middleware
    participant S as Auth controller<br/>and service
    participant D as MongoDB
    U->>P: Name, email, password twice
    Note over P: Zod check in the browser
    alt Input is invalid
        P-->>U: Error under each field,<br/>nothing is sent
    else Input is valid
        P->>M: POST /api/auth/register
        alt Too many attempts from one IP address
            M-->>P: 429
            P-->>U: "Too many authentication<br/>attempts..."
        else Within the limit
            M->>S: Request
            Note over S: Zod check, unknown fields<br/>refused
            break Invalid input
                S-->>P: 400
                P-->>U: "Request validation<br/>failed."
            end
            Note over S: bcrypt hash, cost 12
            S->>D: users: insert
            alt Email already taken (unique index)
                D-->>S: Duplicate key error 11000
                S-->>P: 409
                P-->>U: "An account with this email<br/>already exists."
            else Saved
                D-->>S: New user
                Note over S: Sign JWT (HS256, 1 day)
                S-->>P: 201 user and token
                Note over P: acceptSession: token to<br/>sessionStorage
                P-->>U: GuestRoute opens the<br/>dashboard
            end
        end
    end
```

**Purpose.** Figure SEQ-1 shows how a guest creates an account. The workflow ends with an authenticated session, so a separate login is unnecessary.

**Sequence of operations**

1. `RegisterPage` checks the form with `registerSchema`: a name, a valid email address, a password of 10 to 72 characters and a matching confirmation. The confirmation is a client-side safeguard and is not sent.
2. The authentication rate limiter counts the attempt. By default it permits 20 registration attempts per IP address in 15 minutes, whether or not they succeed.
3. The controller validates the body again. The strict schema rejects unknown fields and normalises the email address by trimming it and converting it to lower case.
4. The service derives a password hash with bcrypt at cost factor 12 and inserts the user. The plain-text password is not stored.
5. The service signs a JWT with HS256. It identifies the user in its `sub` claim and is valid for one day by default.
6. The client stores the token through `acceptSession`. `GuestRoute` detects the new user and opens the dashboard.

**Failure paths**

| Failure | Response | Result in the interface |
| --- | --- | --- |
| Client-side validation fails | No request is sent | A message below each affected field |
| Attempt limit exceeded | `429` | "Too many authentication attempts..." |
| Server-side validation fails | `400` | "Request validation failed." |
| Email address already registered | `409` | "An account with this email already exists." |

**Design implications.** The service does not check in advance whether the email address is available. Such a check would leave an interval in which a concurrent registration could claim the same address. Instead, the unique index on `email` makes the decision atomically, and the service converts the resulting duplicate-key error (code `11000`) into `409`. This response does reveal that an address is registered, which is a documented limitation.

## 2. Login

**Figure SEQ-2: Authenticating with an email address and password** ([PNG](png/sequences-2-login.png))

```mermaid
%%{init: {"sequence": {"actorMargin": 30, "width": 140, "noteMargin": 8}}}%%
sequenceDiagram
    autonumber
    actor U as User
    participant P as LoginPage
    participant M as Middleware
    participant S as Auth controller<br/>and service
    participant D as MongoDB
    U->>P: Email and password
    Note over P: Zod check in the browser
    P->>M: POST /api/auth/login
    alt Too many failed attempts
        M-->>P: 429
        P-->>U: "Too many authentication<br/>attempts..."
    else Within the limit
        M->>S: Request
        Note over S: Zod check, else 400
        S->>D: users: find by email, with<br/>passwordHash
        D-->>S: User or nothing
        Note over S: bcrypt compare (dummy hash<br/>if no user)
        alt Unknown email or wrong password
            S-->>P: 401
            P-->>U: "Invalid email or<br/>password."
        else Password matches
            Note over S: Sign JWT (HS256, 1 day)
            S-->>P: 200 user and token
            Note over P: acceptSession: token to<br/>sessionStorage
            P-->>U: GuestRoute opens the page<br/>asked for, or the dashboard
        end
    end
```

**Purpose.** Figure SEQ-2 shows how an existing user exchanges credentials for a token.

**Sequence of operations**

1. `LoginPage` verifies that the email address is well formed and that a password was entered. The password rules for registration are not applied here, because the API alone determines whether the credentials are correct.
2. The authentication rate limiter rejects the request if the limit of failed attempts, 20 per IP address in 15 minutes by default, has been reached.
3. The controller validates the body; invalid input results in `400`.
4. The service retrieves the user by email address and explicitly requests `passwordHash`, a field that queries omit by default.
5. bcrypt compares the password with the stored hash. If no user was found, the comparison uses a fixed dummy hash.
6. On a match, the service signs a token and returns it with the public user data. `GuestRoute` then opens the address the user originally requested, or the dashboard.

**Failure paths.** An unknown email address and an incorrect password both produce `401` with the message "Invalid email or password." No token is stored at this point, so the response interceptor takes no action and the message remains on the form.

**Design implications**

- **Resistance to account discovery.** The identical response prevents a caller from learning which addresses are registered. The dummy comparison serves the same purpose for response time, since both cases perform the costly bcrypt operation.
- **Only failed attempts count.** Successful logins are excluded from the limit, so regular use does not lock a user out, while password guessing remains restricted.

## 3a. Token verification on a protected request

**Figure SEQ-3a: Authentication of a protected request by `requireAuth`** ([PNG](png/sequences-3a-token-check-on-a-protected-request.png))

```mermaid
%%{init: {"sequence": {"actorMargin": 30, "width": 140, "noteMargin": 8}}}%%
sequenceDiagram
    autonumber
    participant P as React page
    participant X as lib/api.js
    participant R as requireAuth
    participant D as MongoDB
    participant C as Controller
    P->>X: api.get, post, patch or<br/>delete
    Note over X: Add Authorization: Bearer<br/>token
    X->>R: Request (after the rate<br/>limit)
    Note over R: Header present and well<br/>formed?
    Note over R: Signature, HS256, expiry,<br/>user id format?
    alt Any of these checks fails
        R-->>X: 401 A valid Bearer token is<br/>required.
    else Token is valid
        R->>D: users: exists?
        alt User was deleted
            D-->>R: No
            R-->>X: 401 A valid Bearer token is<br/>required.
        else Database fails
            D-->>R: Error
            R-->>X: 500 from the error handler
        else User exists
            D-->>R: Yes
            R->>C: next(), req.user.id from<br/>the token
            C-->>X: 200 or 201 with data
            X-->>P: Data
        end
    end
    opt The answer was 401 and a token is stored
        Note over X: Remove the token
        X-->>P: Event<br/>interntrack:unauthorized
        Note over P: AuthContext drops the user,<br/>ProtectedRoute opens /login
    end
```

**Purpose.** Figure SEQ-3a shows the authentication step that precedes every protected operation. Figures SEQ-4 to SEQ-9 include it in abbreviated form as "requireAuth".

**Sequence of operations**

1. A page calls the shared axios instance, whose request interceptor adds the `Authorization` header.
2. After the general rate limit, `requireAuth` checks that the header has the form `Bearer <token>`.
3. It verifies the signature and the expiry time, accepts HS256 as the only algorithm, and requires the `sub` claim to have the format of a MongoDB ObjectId.
4. It queries the `users` collection to confirm that the account still exists.
5. It assigns the verified identifier to `req.user.id` and passes control to the controller.

**Failure paths**

| Failure | Response | Consequence |
| --- | --- | --- |
| Header missing or malformed; token invalid or expired; account deleted | `401` "A valid Bearer token is required." | The client ends the session |
| Database error during the account lookup | `500` | The token is retained and an error is displayed, except during session restoration |

When a `401` arrives and a token is stored, the response interceptor removes the token and dispatches the browser event `interntrack:unauthorized`. `AuthContext` listens for this event and clears the user, whereupon `ProtectedRoute` opens `/login` and records the current address. After signing in, the user returns to that address, including its query string.

**Design implications**

- **Identity originates only from the verified token.** No endpoint accepts a user identifier from the request body or query string.
- **The account lookup compensates for a property of JWTs.** A signed token remains valid until it expires, even if the account no longer exists. The lookup closes this gap at the cost of one query per request.
- **An outage is not reported as an authentication failure.** Returning `500` for database errors prevents a temporary fault from ending the session of a user who is working in the application.
- **The browser event decouples the layers.** `lib/api.js` needs no knowledge of React or of `AuthContext`.

## 3b. Session restoration after a reload

**Figure SEQ-3b: Restoring or rejecting a stored session when the application starts** ([PNG](png/sequences-3b-restoring-the-session-after-a-reload.png))

```mermaid
%%{init: {"sequence": {"actorMargin": 30, "width": 140, "noteMargin": 8}}}%%
sequenceDiagram
    autonumber
    actor U as User
    participant A as AuthProvider
    participant G as Route guards
    participant M as Middleware<br/>and requireAuth
    participant S as Auth controller<br/>and service
    participant D as MongoDB
    U->>A: Opens or reloads the app
    Note over A: Token in sessionStorage?
    alt No token
        A->>G: ready, no user
        G-->>U: Sign-in page
    else Token found
        A-->>U: "Restoring your session..."
        A->>M: GET /api/auth/me
        alt Token accepted
            M->>S: User id from the token
            S->>D: users: findById
            D-->>S: User
            S-->>A: 200 user, without<br/>passwordHash
            A->>G: ready, user set
            G-->>U: The requested page
        else 401, any other error, or no answer
            M-->>A: Failure
            Note over A: Remove the token
            A->>G: ready, no user
            G-->>U: Sign-in page
        end
    end
```

**Purpose.** Reloading a page discards all React state, but not the token in `sessionStorage`. Figure SEQ-3b shows how `AuthProvider` re-establishes the user from that token.

**Sequence of operations**

1. `AuthProvider` looks for a token when it is initialised.
2. Without a token, it sets `ready` immediately. The guards can then route the visitor to the sign-in page without sending a request.
3. With a token, the guards display "Restoring your session..." while `GET /api/auth/me` is in progress.
4. `requireAuth` verifies the token, and the service loads the user. The response contains the public fields and never `passwordHash`.
5. `AuthProvider` sets the user and `ready`, and the requested page is rendered.

**Failure path.** Any failure removes the token and leads to the sign-in page. This includes `401`, server errors and the absence of a response.

**Design implications.** The client does not decode the token to determine the user. It asks the API, so the displayed identity is always one that the server has just confirmed. Because `sessionStorage` is scoped to a browser tab, a session is not shared with a newly opened tab.

**Known limitation.** The client does not distinguish an invalid token from an unavailable API. A reload during an outage therefore signs the user out.

## 4. Create an application

**Figure SEQ-4: Creating an application record** ([PNG](png/sequences-4-create-an-application.png))

```mermaid
%%{init: {"sequence": {"actorMargin": 30, "width": 140, "noteMargin": 8}}}%%
sequenceDiagram
    autonumber
    actor U as User
    participant P as ApplicationFormPage
    participant M as Middleware
    participant S as Application controller<br/>and service
    participant D as MongoDB
    U->>P: Fills in the form, saves
    Note over P: Zod check in the browser
    alt Company, role, date or link is invalid
        P-->>U: Error under each field,<br/>nothing is sent
    else Valid
        Note over P: Disable the save button
        P->>M: POST /api/applications
        Note over M: requireAuth, else 401
        M->>S: Body and req.user.id
        Note over S: Zod check, unknown fields<br/>refused
        alt Server refuses the input, for example a userId field
            S-->>P: 400 with issues
            P-->>U: "Request validation failed."<br/>Typed values stay
        else Accepted
            S->>D: insert into applications:<br/>{ ...input, userId }
            D-->>S: Saved document
            S-->>P: 201 application
            P-->>U: Details page, "Application<br/>added."
        end
    end
```

**Purpose.** Figure SEQ-4 shows how a record is validated, assigned to its owner and stored.

**Sequence of operations**

1. `ApplicationFormPage` starts with the status *Applied* and the current date. On submission, `applicationFormSchema` validates the values.
2. The save button is disabled while the request is in progress, which prevents an accidental second submission.
3. `requireAuth` establishes the user, and the controller validates the body with the strict `createApplicationSchema`.
4. The service combines the validated input with the authenticated `userId` and calls `Application.create`. Mongoose applies its own constraints before the insert.
5. The API returns `201` with the stored record. The client opens the details page and displays "Application added."

**Failure paths**

| Failure | Response | Result in the interface |
| --- | --- | --- |
| Client-side validation fails | No request is sent | A message below each affected field |
| Server-side validation fails, for example because of an unknown field | `400` with a list of `issues` | "Request validation failed."; the entered values are retained |
| Token rejected | `401` | The session ends |

**Design implications**

- **Ownership cannot be supplied by the client.** The strict schema rejects a `userId` field, and the service sets the owner after validation.
- **The API requires only `companyName` and `role`.** The model supplies defaults for the remaining fields: the status *Applied*, the current date and time, and empty text for the job URL, job description and notes. The form nevertheless submits all of them, including a date.
- **Known limitations.** The form does not assign the `issues` of a `400` response to individual fields. The API has no idempotency key, so two simultaneous requests, or a retry after a lost response, can create duplicate records.

## 5. List applications

**Figure SEQ-5: Retrieving one page of the application list** ([PNG](png/sequences-5-list-applications.png))

```mermaid
%%{init: {"sequence": {"actorMargin": 30, "width": 140, "noteMargin": 8}}}%%
sequenceDiagram
    autonumber
    actor U as User
    participant P as ApplicationsPage
    participant M as Middleware
    participant S as Application controller<br/>and service
    participant D as MongoDB
    U->>P: Opens /applications
    Note over P: Read filters, sorting and<br/>page from the address
    P->>M: GET /api/applications<br/>?sortBy&order&page&limit=10
    Note over M: requireAuth, else 401
    M->>S: Query and req.user.id
    Note over S: Zod check, defaults, limit<br/>up to 100
    par Rows
        S->>D: find { userId },<br/>sort, skip, limit
        D-->>S: Up to 10 records
    and Total
        S->>D: countDocuments { userId }
        D-->>S: Total
    end
    S-->>P: 200 applications and<br/>pagination
    alt Records found
        P-->>U: Table and Previous / Next
    else Address points past the last page
        Note over P: Go to the last page,<br/>request again
    else No applications yet
        P-->>U: "Your list is ready"
    end
    opt Request fails
        P-->>U: Error message with "Try<br/>again"
    end
```

**Purpose.** Figure SEQ-5 shows how the list is filtered by owner, sorted and divided into pages on the server.

**Sequence of operations**

1. `ApplicationsPage` derives the search text, status, sorting and page number from the address through `readListFilters`.
2. It requests one page of 10 records. The API would accept a `limit` of up to 100.
3. The controller validates the query string and applies defaults: sorting by `applicationDate` in descending order, page 1.
4. The service issues two queries concurrently: `find` for the records of the requested page and `countDocuments` for the total.
5. The response contains `applications` and `pagination` with `totalRecords`, `totalPages`, `currentPage` and `limit`.

**Outcomes in the interface**

| Result | Behaviour |
| --- | --- |
| Records found | Displays the table, and the paging controls if there is more than one page |
| Page number beyond the last page | Changes the address to the last page and repeats the request |
| No records and no active filter | Displays "Your list is ready" with a link to add an application |
| Request failed | Displays the error with a "Try again" action |

**Design implications**

- **Paging takes place in the database.** The browser receives at most one page of records, regardless of the length of the list.
- **The sort order is deterministic.** `_id` serves as the second sort key, so records with equal values retain a stable order and do not move between pages.
- **Company names are sorted without regard to case**, by means of a collation applied to the query.
- **The two queries are not one transaction.** A record added between them could make the total differ from the rows until the next request. The [index analysis](../ARCHITECTURE.md#93-indexing-and-query-performance) describes how both queries are executed.

## 6. Search and filter

**Figure SEQ-6: Applying search text and a status filter** ([PNG](png/sequences-6-search-and-filter.png))

```mermaid
%%{init: {"sequence": {"actorMargin": 30, "width": 140, "noteMargin": 8}}}%%
sequenceDiagram
    autonumber
    actor U as User
    participant F as ApplicationFilters
    participant P as ApplicationsPage
    participant S as API: requireAuth,<br/>controller, service
    participant D as MongoDB
    U->>F: Types in the search box
    Note over F: Wait until typing pauses<br/>for 250 ms
    F->>P: onChange { search }
    U->>F: Or picks a status
    F->>P: onChange { status }
    Note over P: Update the address, back to<br/>page 1
    opt An older request is still running
        P--xS: Abort it
    end
    P->>S: GET /api/applications<br/>?search&status...
    Note over S: Zod check of the query
    alt Invalid, for example search over 100 characters
        S-->>P: 400
        P-->>U: Error message with "Try<br/>again"
    else Valid
        Note over S: Escape special characters<br/>in the search text
        S->>D: find and countDocuments:<br/>userId, status, and company<br/>or role contains the text,<br/>ignoring case
        D-->>S: Matching records and total
        S-->>P: 200
        alt Matches
            P-->>U: Rows and "5 applications<br/>found"
        else None
            P-->>U: "No matching applications",<br/>"Clear filters"
        end
    end
```

**Purpose.** Figure SEQ-6 extends the previous workflow with user-defined criteria. In this figure, the participant "API" combines `requireAuth`, the controller and the service.

**Sequence of operations**

1. `ApplicationFilters` waits until typing has paused for 250 milliseconds before it reports the search text. A status selection is reported immediately.
2. `ApplicationsPage` writes the criteria to the address and returns to page 1, because the previous page number may not exist in the new result.
3. The changed address triggers a new request. A request still in progress is aborted through its `AbortController`.
4. The controller validates the query parameters. The service escapes characters that have a special meaning in regular expressions and searches `companyName` and `role` without regard to case.
5. The page displays the matching rows and their number, or "No matching applications" with an action to clear the filters.

**Failure path.** Invalid parameters, such as a search text of more than 100 characters, result in `400`. The input field enforces the same limit, so this case arises only from a manually edited address. An unknown status in the address does not reach the API, because `readListFilters` replaces it with the default.

**Design implications**

- **The address is the single source of truth for the filters.** Reloading, navigating back and opening a bookmark all reproduce the same list without additional synchronisation.
- **Debouncing and cancellation address different problems.** The pause reduces the number of requests; cancellation normally prevents an outdated response from replacing a newer one. The page performs no additional check for a response that arrives despite the cancellation.
- **Escaping keeps the search literal.** A user can search for "C++" without it being interpreted as a pattern.
- **Scope of the search.** Notes and job descriptions are not searched. The pattern can match within a word, so it cannot use an index beyond the restriction to the user's own records.

## 7a. Update through the edit form

**Figure SEQ-7a: Loading and updating a complete application record** ([PNG](png/sequences-7a-update-with-the-edit-form.png))

```mermaid
%%{init: {"sequence": {"actorMargin": 30, "width": 140, "noteMargin": 8}}}%%
sequenceDiagram
    autonumber
    actor U as User
    participant P as ApplicationFormPage
    participant M as Middleware
    participant S as Application controller<br/>and service
    participant D as MongoDB
    U->>P: Opens<br/>/applications/:id/edit
    P->>M: GET /api/applications/:id
    M->>S: After requireAuth
    S->>D: findOne { _id, userId }
    alt Not found, or another user's record
        S-->>P: 404
        P-->>U: "Application not found."
    else Found
        S-->>P: 200 application
        P-->>U: Form with the saved values
        U->>P: Changes and saves
        Note over P: Zod check in the browser
        P->>M: PATCH /api/applications/:id<br/>with all form fields
        M->>S: After requireAuth
        Note over S: Zod check of id and body
        alt Invalid
            S-->>P: 400
            P-->>U: "Request validation<br/>failed."
        else Valid
            S->>D: findOneAndUpdate<br/>{ _id, userId }, $set
            alt No match any more
                S-->>P: 404
                P-->>U: "Application not found."
            else Updated
                D-->>S: New version
                S-->>P: 200 application
                P-->>U: Details page, "Application<br/>updated."
            end
        end
    end
```

**Purpose.** Figure SEQ-7a covers two requests: one that loads the current values and one that saves the changes.

**Sequence of operations**

1. Opening `/applications/:id/edit` triggers `GET /api/applications/:id`. The service searches by `_id` and `userId` together.
2. The form is populated with the stored values. The date is converted to the format of a date input.
3. After client-side validation, the form sends all of its fields with `PATCH`.
4. The controller validates the identifier and then the body. At least one known field must be present.
5. The service calls `findOneAndUpdate` with the condition `{ _id, userId }`, applies the values with `$set` and returns the updated document. `runValidators` is enabled because Mongoose does not validate updates by default.
6. The client opens the details page and displays "Application updated."

**Failure paths**

| Failure | Response | Result in the interface |
| --- | --- | --- |
| Record does not exist or belongs to another user | `404` | "Application not found." |
| Identifier or body invalid | `400` | "Request validation failed." |
| Record deleted after the form was opened | `404` on saving | "Application not found."; the form remains open |

**Design implications.** The ownership condition is part of the update itself. A single atomic operation finds, authorises and modifies the document, so there is no interval between the check and the change. The response `404` for a record of another user avoids confirming that the record exists.

**Known limitation.** The form transmits every field and the API does not compare versions. If the same record is edited in two tabs, the later save overwrites the earlier one without a warning.

## 7b. Update the status only

**Figure SEQ-7b: Changing the status from the details page** ([PNG](png/sequences-7b-change-only-the-status.png))

```mermaid
%%{init: {"sequence": {"actorMargin": 30, "width": 140, "noteMargin": 8}}}%%
sequenceDiagram
    autonumber
    actor U as User
    participant P as ApplicationDetailsPage
    participant M as Middleware
    participant S as Application controller<br/>and service
    participant D as MongoDB
    U->>P: Picks "Interview" under<br/>"Change to"
    Note over P: Disable the menu
    P->>M: PATCH /api/applications/:id<br/>{ status }
    M->>S: After requireAuth
    Note over S: Zod check: one of the five<br/>statuses
    S->>D: findOneAndUpdate<br/>{ _id, userId }, $set status
    alt Updated
        D-->>S: New version
        S-->>P: 200 application
        P-->>U: "Status updated to<br/>Interview."
    else 400, 401, 404, 500 or no answer
        S-->>P: Error
        P-->>U: Error message, status stays<br/>(401 leads to sign-in)
    end
```

**Purpose.** Changing the status is the most common edit, so `ApplicationDetailsPage` offers it without opening the form. The figure uses *Interview* as an example.

**Sequence of operations**

1. The user selects a status, and the page disables the control until the request has finished.
2. The page sends a `PATCH` request that contains only `status`.
3. The controller confirms that the value is one of the five permitted statuses.
4. The service updates the field under the same `{ _id, userId }` condition as in Figure SEQ-7a.
5. The page replaces its record with the returned document and displays a confirmation.

**Failure path.** On any error, the page displays a message and retains the previous status. A `401` additionally ends the session.

**Design implications**

- **One endpoint serves both kinds of update.** `updateApplicationSchema` makes every field optional, and `$set` leaves omitted fields unchanged. A status change therefore cannot overwrite notes edited elsewhere.
- **The interface does not update optimistically.** It shows the new status only after the API has confirmed it, so the display never has to be reverted.
- **Any status may follow any other.** The API validates the value but imposes no order of transitions.

## 8. Delete an application

**Figure SEQ-8: Confirming and deleting an application record** ([PNG](png/sequences-8-delete-an-application.png))

```mermaid
%%{init: {"sequence": {"actorMargin": 30, "width": 140, "noteMargin": 8}}}%%
sequenceDiagram
    autonumber
    actor U as User
    participant P as List or details page
    participant X as DeleteApplicationDialog
    participant S as API: requireAuth,<br/>controller, service
    participant D as MongoDB
    U->>P: Delete
    P->>X: Open with the application
    X-->>U: "Delete this application?"
    alt Cancel
        U->>X: Cancel or Escape
        X->>P: onCancel, nothing is sent
    else Confirm
        U->>X: Delete application
        X->>S: DELETE<br/>/api/applications/:id
        S->>D: findOneAndDelete<br/>{ _id, userId }
        alt Deleted
            D-->>S: Deleted record
            S-->>X: 200 message, deletedId
            X->>P: onDeleted
            P-->>U: List without it,<br/>"... application deleted."
        else Not found, or another user's record
            D-->>S: Nothing
            S-->>X: 404
            X-->>U: "Application not found." in<br/>the dialog
        else 500 or no answer
            S-->>X: Error
            X-->>U: Message in the dialog,<br/>which stays open
        end
    end
```

**Purpose.** Figure SEQ-8 shows the deletion workflow, which is shared by the list and the details page. As in Figure SEQ-6, the participant "API" combines `requireAuth`, the controller and the service.

**Sequence of operations**

1. The page opens `DeleteApplicationDialog` with the selected record. The dialog names the role and the company, so the user can verify the selection.
2. Initial focus is on "Cancel". Choosing it or pressing Escape closes the dialog without a request.
3. After confirmation, the dialog disables its buttons and sends the `DELETE` request.
4. The service calls `findOneAndDelete` with `{ _id, userId }`. The API returns `200` with a message and `deletedId`.
5. The dialog calls `onDeleted`, and the page that opened it determines the next step.

| Origin | Behaviour after deletion |
| --- | --- |
| Details page | Returns to the list with its previous filters and displays a confirmation |
| List | Displays a confirmation and reloads the page, or moves to the preceding page if the deleted record was the only one on a later page |

**Failure paths.** A `404`, a `500` or the absence of a response produces a message inside the dialog, which remains open. The user can then retry or cancel. A `401` ends the session.

**Design implications.** Deletion is permanent: there is no recycle bin and no undo function, which is why confirmation is mandatory. As with updates, authorisation and deletion form one atomic operation.

## 9. Dashboard statistics

**Figure SEQ-9: Computing and displaying the dashboard statistics** ([PNG](png/sequences-9-dashboard-statistics.png))

```mermaid
%%{init: {"sequence": {"actorMargin": 30, "width": 140, "noteMargin": 8}}}%%
sequenceDiagram
    autonumber
    actor U as User
    participant P as DashboardPage
    participant M as Middleware
    participant S as Application controller<br/>and service
    participant D as MongoDB
    U->>P: Opens /dashboard
    P-->>U: Placeholder while loading
    P->>M: GET /api/applications/stats
    Note over M: requireAuth, else 401
    M->>S: req.user.id
    S->>D: aggregate: $match userId,<br/>$facet: total, count per<br/>status, 5 most recent
    alt Success
        D-->>S: One result with three parts
        Note over S: Add 0 for statuses without<br/>records
        S-->>P: 200 totalApplications,<br/>statusCounts,<br/>recentApplications
        P-->>U: Key figures, pipeline,<br/>recent applications
    else 500 or no answer
        S-->>P: Error
        P-->>U: Error message with "Try<br/>again"
    end
```

**Purpose.** Figure SEQ-9 shows how the dashboard obtains all of its figures with a single request.

**Sequence of operations**

1. `DashboardPage` displays a placeholder and requests `GET /api/applications/stats`.
2. After `requireAuth`, the service runs one aggregation. `$match` first restricts the documents to those of the user.
3. `$facet` then processes this set in three branches: the total, the number per status, and the five most recent records by application date.
4. The service adds a count of 0 for each status without records, because `$group` returns only values that occur.
5. The page passes the result to `WelcomePanel`, `StatusPipeline` and `RecentApplications`.

**Failure path.** `500` or the absence of a response produces an error message with a "Try again" action. The welcome panel remains visible and indicates that the figures are unavailable.

**Design implications**

- **One aggregation replaces three queries.** All figures are derived from the same set of matched documents and require one round trip to the database.
- **The API returns facts, and the client derives indicators.** Values such as "In progress" are calculated by `summarize` in `dashboard/summary.js`, so a change in presentation does not require a change to the API.
- **The response has a constant structure.** Every status is always present, so the client needs no special handling for a new user.

## 10. Logout

**Figure SEQ-10: Ending a session in the browser** ([PNG](png/sequences-10-logout.png))

```mermaid
%%{init: {"sequence": {"actorMargin": 30, "width": 140, "noteMargin": 8}}}%%
sequenceDiagram
    autonumber
    actor U as User
    participant N as UserMenu or Sidebar
    participant A as AuthContext
    participant T as sessionStorage
    participant G as ProtectedRoute
    participant S as Express API
    U->>N: Log out
    N->>A: logout()
    A->>T: Remove the token
    Note over A: signedOut = true,<br/>user = null
    A->>G: No user
    G-->>U: /login,<br/>"You're signed out."
    Note over A,S: No request is sent. The API keeps no sessions.
    alt Browser restores an old page after Back
        A->>T: Token still there?
        T-->>A: No
        A->>G: No user
        G-->>U: Sign-in page, nothing<br/>private
    else Someone copied the token before
        Note over S: Accepts it until it expires<br/>or the account is deleted
    end
```

**Purpose.** Figure SEQ-10 shows that logout is a purely client-side operation. The lower part examines two situations that can follow it.

**Sequence of operations**

1. The user selects "Log out" in `UserMenu` or `Sidebar`. Both call the `logout` function of `AuthContext`.
2. `logout` removes the token, sets `signedOut` to `true` and clears the user.
3. `ProtectedRoute` detects the missing user and opens `/login` with the message "You're signed out."

**Subsequent situations**

- **Navigating back.** A browser can restore a complete page, including its previous state, from memory. `AuthContext` handles the `pageshow` event: if the restored page has no stored token, the user is cleared and the sign-in page is displayed.
- **A copied token.** The API keeps no record of sessions and cannot revoke a token. A copy made before logout remains usable until it expires or the account is deleted.

**Design implications.** Because no request is sent, logout has no network failure path and also works offline. The `signedOut` flag distinguishes a deliberate logout from an expired session: only in the latter case is the address recorded for the next login. This prevents another person who signs in on the same computer from being taken to the previous user's page. The non-revocable token is the principal trade-off of stateless authentication and is a **known limitation**; see [ACCESS.md](ACCESS.md#44-token-expiry-and-logout).

