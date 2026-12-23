

# InternTrack — System Architecture

## 1. Introduction

InternTrack is a three-tier web application developed using the MERN stack. It provides a centralised platform for managing job applications, monitoring application progress, and viewing relevant statistics through a dashboard.

The application follows a separation-of-concerns architecture comprising three primary layers:

- **Presentation layer:** A React single-page application responsible for the user interface, navigation, forms, and client-side interactions.
- **Application layer:** A Node.js and Express REST API responsible for authentication, authorization, request validation, business logic, and database operations.
- **Data layer:** A MongoDB database accessed through Mongoose for persistent storage and retrieval.

The frontend and backend are maintained within a single repository using npm workspaces (`client/` and `server/`). This structure allows the two applications to share a repository and development workflow while maintaining independent responsibilities.

For the complete repository structure, refer to the [README](../README.md#project-structure).

## 2. Architecture diagrams

The architecture is documented through a collection of diagrams covering the system structure, component relationships, request flows, data model, and access-control mechanisms.

- **[Structure](diagrams/STRUCTURE.md):** System architecture, frontend component architecture, backend architecture, and deployment architecture.
- **[Sequences](diagrams/SEQUENCES.md):** Registration, login, token verification, application creation, listing, searching, updating, deletion, dashboard operations, and logout.
- **[Data](diagrams/DATA.md):** UML class diagrams, database design, entity relationships, and data-flow architecture.
- **[Users and access](diagrams/ACCESS.md):** Use-case diagrams and authentication flowcharts.

## 3. System architecture

```mermaid
flowchart TB
    subgraph CLIENT["Browser — React application"]
        direction LR
        PG["Pages and features<br/>Screens, forms, client validation"] --> AX["lib/api.js<br/>Axios and bearer-token handling"]
    end

    subgraph SERVER["Express API"]
        direction LR
        MW["Application and middleware<br/>Security, CORS, JSON, rate limits, authentication"] --> CT["Controllers<br/>Request validation and HTTP responses"] --> SV["Services<br/>Business rules and database queries"] --> MO["Mongoose models<br/>Schemas, constraints and indexes"]
    end

    DB[("MongoDB<br/>Users and applications")]

    CLIENT -- "HTTP / JSON<br/>Authorization: Bearer token" --> SERVER
    SERVER -- "MongoDB driver" --> DB
```

The browser loads the frontend assets and communicates with the backend through HTTP requests. The backend acts as the trusted application boundary: it validates incoming data, verifies authentication, enforces authorization and ownership rules, executes business logic, and interacts with MongoDB.

The frontend performs validation to provide immediate feedback and improve usability. However, client-side validation is not considered a security boundary. All relevant validation and authorization checks are independently enforced by the backend.

The database is accessed exclusively through the backend. The browser does not communicate directly with MongoDB.

## 4. Technology components

| Component | Responsibility | Technologies |
|---|---|---|
| Frontend | User interface, routing, forms, client-side validation, and session handling | React 18, React Router 7, React Hook Form, Zod, Axios, Vite 7 |
| Backend API | Authentication, authorization, validation, business logic, and persistence | Node.js 22, Express 4, Zod 4, jsonwebtoken, bcryptjs |
| Security middleware | HTTP security headers, CORS, rate limiting, and request-size restrictions | Helmet, cors, express-rate-limit |
| Database | Persistent storage, uniqueness constraints, and indexing | MongoDB, Mongoose 9 |
| Testing | Backend unit and integration tests, and frontend component and workflow tests | Jest 29, Supertest, mongodb-memory-server, Vitest 5, Testing Library |

## 5. Backend architecture

### 5.1 Layered architecture

The backend follows a feature-oriented modular structure. Authentication and application-management functionality are organised into separate modules under `server/src/modules/`.

The primary modules are:

- `auth/` — User registration, login, and authenticated-user operations.
- `applications/` — Application creation, retrieval, updates, deletion, filtering, and statistics.
- `users/` — User model and associated database definitions.

Each feature follows a layered architecture:

```text
Routes
  |
  v
Controllers
  |
  v
Services
  |
  v
Models
  |
  v
MongoDB
```

**Routes**

Define API endpoints and HTTP methods, associate requests with controllers, and attach the required middleware, such as `requireAuth`.

**Controllers**

Validate incoming request data using Zod schemas, invoke the appropriate service operations, and construct HTTP responses. Controllers do not contain database queries.

**Services**

Contain business rules and database operations. They receive validated data and authenticated-user identifiers as arguments, keeping application logic independent of HTTP request and response objects.

**Models**

Define Mongoose schemas, field constraints, validation rules, timestamps, and database indexes.

This layered design separates request handling from business logic and persistence. It also improves maintainability and testability by keeping responsibilities clearly defined.

### 5.2 Request-processing pipeline

```mermaid
flowchart TD
    REQ[Incoming request] --> HEL[Helmet: security headers]
    HEL --> COR[CORS allow-list]
    COR --> JSON["Express JSON parser<br/>1 MB limit"]
    JSON --> LOG[Morgan request logging]
    LOG --> HEALTH{"GET /api/health?"}

    HEALTH -- Yes --> HOK["200: healthy<br/>or 503: degraded"]
    HEALTH -- No --> LIM["API rate limiter<br/>300 requests / 15 minutes / IP"]

    LIM --> ROUTE{Route}
    ROUTE -- Register or login --> AUTHLIM["Authentication rate limiter<br/>20 requests / 15 minutes / IP"] --> AUTHC[Authentication controller]
    ROUTE -- Authenticated user --> RA1[requireAuth] --> AUTHC
    ROUTE -- Applications --> RA2[requireAuth] --> APPC[Application controller]
    ROUTE -- Unknown --> NF["Not-found handler<br/>404 JSON"]

    AUTHC --> SVC[Service layer]
    APPC --> SVC
    SVC --> MDL[("Mongoose models")]

    AUTHC -. Error .-> ERR[Central error handler]
    APPC -. Error .-> ERR
```

The middleware sequence is intentional:

1. Helmet applies HTTP security headers.
2. CORS validates the requesting browser origin against the configured allow-list.
3. Express parses JSON request bodies and enforces the 1 MB request-size limit.
4. Morgan records HTTP request information.
5. The health endpoint is handled before the general API rate limiter.
6. Other API requests pass through the general rate limiter.
7. Authentication and route-specific middleware protect the relevant endpoints.
8. The central error handler processes errors propagated by route handlers and controllers.

The health endpoint is registered before rate limiting so that hosting-platform health checks do not consume the general API request quota.

The central error handler is registered after the route definitions, providing a consistent mechanism for handling errors across the API.

### 5.3 Environment configuration

The backend validates its environment configuration through `server/src/config/envSchema.js`, using Zod during application startup.

Configuration includes:

- MongoDB connection URI.
- JWT signing secret and token expiry.
- Allowed frontend origin.
- API and authentication rate limits.
- Server port and runtime environment.

Missing or invalid required configuration can prevent the server from starting. In particular, a missing or weak `JWT_SECRET`, or invalid port, origin, or rate-limit settings, causes startup validation to fail with readable configuration errors.

Some configuration values receive more limited validation:

- A malformed `MONGODB_URI` causes the database connection process to fail during startup.
- An invalid `JWT_EXPIRES_IN` value is not fully validated at startup and may cause token generation to fail during registration or login.

Production environments must explicitly provide the correct `MONGODB_URI` and `CLIENT_ORIGIN` values. Development defaults must not be relied upon for production connectivity.

Environment files containing secrets and credentials must remain excluded from version control. Production secrets should be supplied through the hosting platform's environment configuration.

### 5.4 Startup and graceful shutdown

The backend follows a controlled startup sequence:

1. Load and validate the environment configuration.
2. Establish the MongoDB connection.
3. Wait for the required Mongoose indexes to be created.
4. Start the HTTP server and accept incoming requests.

This prevents the API from accepting requests before its database connection and required indexes are ready.

When the process receives `SIGINT` or `SIGTERM`, it performs a graceful shutdown:

1. Stops accepting new connections.
2. Allows in-flight requests to complete.
3. Closes the MongoDB connection.
4. Completes process shutdown.

### 5.5 Health check

The backend exposes:

`GET /api/health`

The endpoint reports the availability of the database connection:

- **200 OK:** The database connection is available, with the database status reported as connected.
- **503 Service Unavailable:** The running API has lost its database connection and reports a degraded status.

The endpoint is configured as the planned Render health-check path in `render.yaml`.

A successful local health check does not establish that the complete application is operational in a hosted environment.

## 6. Frontend architecture

### 6.1 Routing structure

The frontend uses React Router to manage navigation and access to application pages.

| Route | Functionality | Access |
|---|---|---|
| `/login` | User authentication | Unauthenticated users |
| `/register` | Account registration | Unauthenticated users |
| `/dashboard` | Dashboard statistics and recent applications | Authenticated users |
| `/applications` | Application listing, search, filtering, sorting, and pagination | Authenticated users |
| `/applications/new` | Application creation | Authenticated users |
| `/applications/:id` | Application details | Authenticated users |
| `/applications/:id/edit` | Application editing | Authenticated users |
| Unknown routes | Not-found page | All users |

The root route `/` redirects to the dashboard.

`ProtectedRoute` restricts access to authenticated users, while `GuestRoute` prevents authenticated users from accessing login and registration pages. An authenticated user who navigates to `/login` is redirected to the dashboard.

Unknown routes display the not-found page within the appropriate application layout.

Page components are loaded using `React.lazy`, enabling route-level code splitting and reducing the amount of JavaScript required during initial loading.

The dashboard pipeline visualisation is implemented using HTML and CSS rather than an external charting library.

### 6.2 State management

The frontend does not use a dedicated global state-management library. State is maintained according to its scope and responsibility.

| State | Implementation | Rationale |
|---|---|---|
| Authenticated user and session status | React `AuthContext` | Shared across route guards, layouts, and pages |
| Search, filters, sorting, and pagination | URL query parameters | Preserves state across refreshes, browser navigation, and bookmarks |
| Server data | Component-level state | Each page manages its own data and fetching lifecycle |
| Form values and validation state | React Hook Form | Manages form state, validation, errors, and dirty-state tracking |

The application-list page synchronises its search, filter, sorting, and pagination state with URL query parameters.

The `listFilters.js` utility handles conversion between URL parameters and application filter state, replacing unrecognised values with configured defaults.

Search input is debounced by 250 milliseconds to reduce unnecessary API requests. When a new request is initiated, an `AbortController` attempts to cancel the previous request.

This reduces the likelihood of an outdated response replacing newer results. However, the implementation does not include a separate stale-response check for a server that ignores cancellation.

During data refreshes, existing rows remain visible in a dimmed state rather than being replaced by a full-page loading indicator.

### 6.3 Navigation and focus management

Navigation behaviour is designed to preserve context and support accessible interaction.

- **Breadcrumbs:** Generated from the current route.
- **Return navigation:** The originating application-list URL is preserved in router state when opening an application.
- **Deletion navigation:** Users are returned to the relevant list location after deleting a record.
- **Scroll restoration:** `useScrollMemory` restores the previous scroll position during browser-back navigation.
- **Focus management:** Focus moves to the main page content when navigation occurs.
- **Logout:** A shared logout function in `AuthContext` is used by the top navigation, side menu, and mobile drawer.

### 6.4 Design system

The frontend uses a centralised design-token system to maintain visual consistency.

`tokens.css` defines the raw design values used throughout the application, including colours, typography, font sizes, border radii, shadows, and animation durations.

Other styles reference these variables rather than introducing independent raw design values.

`designSystem.test.js` verifies design-token usage, checks for missing or unused variables, and validates the configured contrast requirements for text and background combinations.

Status indicators use text and icons in addition to colour, ensuring that status information is not communicated through colour alone.

The logo, status icons, application progress indicator, and empty states use a consistent visual motif based on steps leading towards a goal.

### 6.5 API communication

The frontend uses a shared Axios instance defined in `lib/api.js`.

It centralises:

- API base URL configuration.
- Bearer-token attachment.
- Unauthorized-response handling.
- Request timeout management.

The request interceptor attaches the stored bearer token from `sessionStorage` to authenticated API requests.

The response interceptor handles `401 Unauthorized` responses by clearing the stored token and notifying the authentication context.

Requests have a configured timeout of 10 seconds.

The API base URL is supplied through `VITE_API_URL`, which Vite embeds into the frontend bundle at build time.

If the variable is not configured, the client uses the development fallback:

`http://localhost:5000/api`

This fallback is intended for local development. A production build must explicitly configure `VITE_API_URL` with the deployed API address. Otherwise, the frontend may attempt to contact the local development server.

### 6.6 Validation

Frontend forms use Zod schemas integrated through `@hookform/resolvers`.

The backend maintains independent Zod schemas for request validation.

The two validation layers serve complementary purposes:

- **Client-side validation** provides immediate feedback and improves the user experience.
- **Server-side validation** enforces data integrity and security at the API boundary.

The backend does not rely on frontend validation. Requests are validated independently, including requests originating outside the application's user interface.

Because the schemas are maintained separately, changes to validation rules must be reviewed on both sides to prevent inconsistencies.

### 6.7 Accessibility and robustness

The frontend incorporates accessibility and reliability measures across its pages and shared components:

- A skip link to the main content.
- One primary `h1` heading per page.
- Route-specific document titles.
- Explicit labels for form inputs.
- Accessible associations between fields, hints, and validation messages through `FormField`.
- Keyboard-accessible delete confirmation dialogs.
- Focus trapping, Escape-key handling, and focus restoration in dialogs.
- Appropriate accessibility handling for the mobile navigation drawer.
- Text and icons accompanying status colours.
- Reduced-motion support.
- An `ErrorBoundary` that displays a recovery interface when a component throws an error.

Text and background contrast are checked through design-system tests and automated accessibility scanning.

## 7. Authentication and ownership

### 7.1 Authentication workflow

```mermaid
sequenceDiagram
    actor U as User
    participant R as React application
    participant A as Express API
    participant M as MongoDB

    U->>R: Register or sign in
    R->>A: POST /api/auth/register or /login
    A->>A: Rate limiting and Zod validation

    alt Registration
        A->>A: Hash password using bcrypt
        A->>M: Create user with unique email
    else Login
        A->>M: Retrieve user and passwordHash
        A->>A: Compare password hash
    end

    A-->>R: User details and signed JWT
    R->>R: Store token in sessionStorage

    U->>R: Open protected page
    R->>A: Authenticated API request
    A->>A: Verify JWT signature, algorithm and expiry
    A->>M: Confirm user still exists
    A->>M: Query applications using authenticated userId
    A-->>R: Return authorised records
```

Passwords are hashed using bcrypt before storage. The password hash is never included in API responses.

Following successful registration or login, the backend returns user details and a signed JSON Web Token.

The token uses HS256 and has a configured expiry of one day. The frontend stores it in `sessionStorage` and includes it in subsequent authenticated requests.

### 7.2 Token verification

The `requireAuth` middleware verifies authentication credentials before granting access to protected endpoints.

| Verification | Purpose |
|---|---|
| Bearer-token header | Rejects missing or malformed credentials |
| JWT signature | Rejects forged or modified tokens |
| HS256 algorithm | Restricts verification to the configured signing algorithm |
| Token expiry | Rejects expired credentials |
| Subject format | Ensures the user identifier has a valid ObjectId format |
| User existence | Rejects tokens associated with deleted accounts |

Authentication failures return `401 Unauthorized`.

A database failure during the user-existence check is treated as an internal server error rather than being misclassified as an authentication failure.

### 7.3 Ownership enforcement

The authenticated user's identifier is derived from the verified JWT. It is not accepted from client-submitted application data.

Every application operation is scoped to the authenticated user's identifier:

- Listing retrieves only the user's applications.
- Creation assigns the authenticated user's identifier to the new record.
- Retrieval matches both the application ID and owner ID.
- Updates match both the application ID and owner ID.
- Deletion matches both the application ID and owner ID.
- Dashboard aggregation includes only the authenticated user's records.

Ownership is enforced within the database query itself. This ensures that the record being accessed or modified is checked against the authenticated user as part of the same operation.

If a record does not exist or belongs to another user, the API returns `404 Not Found`. This avoids disclosing the existence of records belonging to other users.

Strict Zod schemas reject a client-supplied `userId` field with `400 Bad Request`.

### 7.4 Additional authentication considerations

**Registration**

Registration relies on the unique email index rather than a separate preliminary existence check. If two requests attempt to register the same email concurrently, one succeeds with `201 Created` and the other receives `409 Conflict`.

**Login**

When an email address does not correspond to an existing account, the backend still performs a bcrypt comparison against a dummy hash. This reduces timing differences between unknown-email and incorrect-password responses.

**Token contents**

The token contains the user identifier and timestamps. Password hashes are not returned by the API.

**Session restoration**

On page load, the application calls `GET /api/auth/me` to determine the authenticated user. If this request fails for any reason, including API unavailability, the current session is ended.

**Expired sessions**

An expired session redirects the user to the sign-in page and preserves the original destination, including list filters. Following an intentional logout, the original destination is not retained.

**Authentication storage trade-off**

Bearer-token authentication was selected because the frontend and backend are planned to operate on separate domains. It avoids requiring cross-origin cookie configuration or a shared server-side session store.

However, `sessionStorage` is accessible to JavaScript. An XSS vulnerability could expose a stored token. The application does not currently implement refresh tokens or server-side token revocation.

## 8. Application-management workflow

```mermaid
flowchart LR
    subgraph UI["React frontend"]
        L["ApplicationsPage"]
        F["ApplicationFormPage"]
        D["ApplicationDetailsPage"]
        B["DashboardPage"]
    end

    subgraph SV["Application service"]
        S1["listApplications<br/>Filter by userId"]
        S2["createApplication<br/>Assign authenticated userId"]
        S3["getApplication<br/>Match _id and userId"]
        S4["updateApplication<br/>Match _id and userId"]
        S5["deleteApplication<br/>Match _id and userId"]
        S6["getApplicationStats<br/>Aggregate by userId"]
    end

    DB[("MongoDB applications")]

    L --> S1
    F --> S2
    F --> S3
    F --> S4
    D --> S3
    D --> S4
    D --> S5
    L --> S5
    B --> S6

    S1 --> DB
    S2 --> DB
    S3 --> DB
    S4 --> DB
    S5 --> DB
    S6 --> DB
```

The application service provides the following operations:

| Operation | API endpoint | Responsibility |
|---|---|---|
| Create | `POST /api/applications` | Validate and create an application |
| List | `GET /api/applications` | Retrieve the authenticated user's applications |
| Retrieve | `GET /api/applications/:id` | Retrieve an individual application owned by the user |
| Update | `PATCH /api/applications/:id` | Update an application owned by the user |
| Delete | `DELETE /api/applications/:id` | Delete an application owned by the user |
| Statistics | `GET /api/applications/stats` | Calculate dashboard statistics for the authenticated user |

### 8.1 Application-creation workflow

The application-creation process follows a defined request lifecycle:

1. The user completes the application form.
2. React Hook Form and the frontend Zod schema validate the entered values.
3. The frontend sends a `POST /api/applications` request.
4. The Axios request interceptor attaches the bearer token.
5. Express processes the request through security middleware, CORS, JSON parsing, and rate limiting.
6. `requireAuth` verifies the JWT and confirms that the associated user exists.
7. The controller validates the request body using the server-side Zod schema. Unknown fields are rejected, and date values must follow the accepted ISO format.
8. The service assigns the authenticated user's identifier to the application.
9. Mongoose validates the document against the application schema.
10. MongoDB persists the application.
11. The API returns a `201 Created` response containing the created application.
12. The frontend navigates to the application-details page and displays a success message.

The backend derives the ownership identifier from the authenticated session rather than accepting it from the request body.

## 9. Database architecture

### 9.1 Data model

InternTrack uses two primary MongoDB collections:

- `users`
- `applications`

The relationship is one-to-many: a user may own multiple applications, and each application is associated with one user.

```mermaid
erDiagram
    USERS ||--o{ APPLICATIONS : owns

    USERS {
        ObjectId _id
        string name
        string email UK
        string passwordHash "never returned"
        date createdAt
        date updatedAt
    }

    APPLICATIONS {
        ObjectId _id
        ObjectId userId
        string companyName
        string role
        string status
        date applicationDate
        string jobUrl
        string jobDescription
        string notes
        date createdAt
        date updatedAt
    }
```

The `users` collection stores account information, including a uniquely constrained email address and a hashed password.

The `applications` collection stores job-application information and the `userId` reference identifying its owner.

Both models use `createdAt` and `updatedAt` timestamps.

For complete field definitions, constraints, defaults, and validation limits, refer to the [README data-model section](../README.md#data-model).

### 9.2 Data integrity and date handling

MongoDB does not enforce relational foreign-key constraints. The application therefore enforces ownership and reference integrity through backend logic.

Deleting a user manually from MongoDB does not automatically delete that user's application records.

The `applicationDate` field represents a calendar day and is stored at midnight UTC. The frontend displays the calendar date consistently across time zones to avoid unintended date shifts.

Mongoose updates use `runValidators: true`, ensuring that model-level validation is applied during update operations.

The backend waits for the required indexes to be created before accepting requests.

### 9.3 Indexing and query performance

The application collection uses the following compound index:

```javascript
{ userId: 1, applicationDate: -1 }
```

Application queries begin by filtering on `userId`, allowing MongoDB to narrow the search to records belonging to the authenticated user.

Query behaviour was evaluated using `explain("executionStats")` against a local MongoDB 8.3 server containing 10,000 test records, of which 1,000 belonged to the test user.

| Query | Index entries examined | Documents examined | In-memory sort |
|---|---:|---:|---|
| Default list, page 1 or page 50 | 1,000 | 1,000 | Yes |
| Status filter | 1,000 | 1,000 | Yes |
| Sort by company or last update | 1,000 | 1,000 | Yes |
| Search | 1,000 | 1,000 | Yes |
| Unfiltered count | 1,000 | 0 | No |
| Dashboard statistics | 1,000 | 1,000 | Not applicable |

The current index narrows the query to a user's records but does not cover all sorting requirements.

The default list query also sorts by `_id` to maintain stable pagination ordering. In addition, the queries use case-insensitive collation, which is not included in the existing index definition.

An experimental index was evaluated:

```javascript
{ userId: 1, applicationDate: -1, _id: -1 }
```

When created with the same collation as the query, the experimental index examined 10 index entries and 10 documents for the tested page without an in-memory sort.

An experimental index containing `_id` but not the matching collation still required an in-memory sort across 1,000 entries.

The existing index was retained because the expected number of application records per user is relatively small. These measurements were obtained from a local MongoDB instance; performance on MongoDB Atlas has not been measured.

### 9.4 Search and pagination

The application uses offset-based pagination through MongoDB's `skip` and `limit` operations.

This approach provides straightforward page-number navigation and supports total-page calculations. Pagination state is reflected in the URL, allowing users to retain their current list context.

However, deeper pages can require MongoDB to process and skip an increasing number of records. Changes to the underlying collection can also cause records to shift between pages.

Search uses case-insensitive regular-expression matching to support substring searches in the company name and role.

This approach avoids requiring a separate search service, but unanchored substring regular expressions do not benefit from ordinary B-tree indexes in the same way as suitable prefix searches. Search performance may therefore become a consideration as the number of records grows.

## 10. Error-handling architecture

The backend uses a central error handler to standardise API error responses.

```mermaid
flowchart TD
    Z["Zod or Mongoose validation failure<br/>Malformed JSON"] --> EH
    H["Expected application errors<br/>Invalid credentials or duplicate email"] --> EH
    X["Unexpected errors<br/>Database or internal failures"] --> EH

    EH["Central error handler"] --> INT["Standardised JSON response"]

    T["Authentication middleware<br/>Missing, invalid or expired token"] --> INT
    N["Unknown route or inaccessible record"] --> INT
    RL["Rate limiter"] --> INT
    NET["Network failure or timeout"] --> CLIENT

    INT --> CLIENT["Axios response handling"]
    CLIENT --> AUTH{"401 and token stored?"}

    AUTH -- Yes --> OUT["Clear token<br/>Update authentication context<br/>Redirect to sign-in"]
    AUTH -- No --> MSG["Display API error message"]
```

API errors follow a consistent response structure:

```json
{
  "error": {
    "message": "Error description"
  }
}
```

Validation errors may additionally include an `issues` array containing the affected field paths and validation messages.

Expected application errors are returned with appropriate HTTP status codes. Unexpected errors are converted into generic `500 Internal Server Error` responses, while detailed internal information remains in server logs.

The frontend handles unauthorized responses centrally. When an API request returns `401 Unauthorized` and a token is stored, the Axios interceptor clears the token and notifies the authentication context.

The current implementation has the following limitations:

- Server-side validation issues are not displayed beside individual form fields.
- Network failures may display Axios-generated messages, such as `Network Error`.
- A failed `GET /api/auth/me` request during initial session restoration ends the local session, even when the failure is caused by temporary API unavailability.

## 11. Testing architecture

Testing is organised into backend unit tests, backend integration tests, and frontend tests.

| Test location | Frameworks and tools | Coverage |
|---|---|---|
| `server/tests/unit/` | Jest, Supertest, mocked models | Routes, validation, error handling, rate limits, CORS, and configuration |
| `server/tests/integration/` | Jest, Supertest, mongodb-memory-server | Authentication, ownership, CRUD, search, sorting, pagination, statistics, and indexes |
| `client/src/app/*.test.jsx` | Vitest, Testing Library | Application workflows and navigation |
| Other `client/src/**/*.test.*` | Vitest, Testing Library | Individual components, utilities, and design tokens |

Integration tests use `mongodb-memory-server` to provide an isolated MongoDB environment. They do not depend on the development database or local environment files.

The integration test setup also checks that the database name contains `test` before execution, reducing the risk of running tests against an unintended database.

The recorded test results and coverage figures are maintained in the [README testing section](../README.md#testing).

### 11.1 Verification scope

The project has been evaluated through automated test suites and additional API and browser checks.

The recorded verification covered:

| Workflow | Automated tests | API checks | Browser checks |
|---|---|---|---|
| Registration, login, and protected pages | Yes | Yes | Yes |
| Application creation, viewing, editing, and deletion | Yes | Yes | Yes |
| Dashboard statistics | Yes | Yes | Yes |
| Search, filtering, sorting, and pagination | Yes | Yes | Yes |
| Invalid input | Yes | Yes | Yes |
| Requests without valid authentication | Yes | Yes | Yes |
| Access to another user's records | Yes | Yes | Reading only |
| CORS, security headers, and request-size limits | CORS and size limit | Yes | Not applicable |
| Rate limiting | Yes | Sign-in only | Not applicable |
| Expired sessions, lost connections, and timeouts | Session behaviour | Not applicable | Yes |

The additional API and browser checks were performed in a local production-mode environment using a disposable MongoDB database on 23 December 2026.

These results demonstrate local verification. They do not establish successful deployment or live operation on Vercel, Render, or MongoDB Atlas.

### 11.2 Issues identified during testing

Testing and review identified several issues during development:

- A previously issued token could remain usable after its associated user had been deleted.
- Application dates could shift by one day under certain time-zone conditions.
- An initial date-handling correction did not cover dashboard behaviour.
- Invalid date values, including `null` and numeric values, could be interpreted incorrectly.
- Case-insensitive sorting did not initially produce the expected ordering.
- Concurrent registrations using the same email could produce an incorrect server error.
- Some form validation errors were not programmatically associated with their corresponding fields for screen-reader users.

The identified issues were addressed, and corresponding behaviour is covered by the project's tests.

## 12. Deployment architecture

The deployment configuration has been prepared, but the application has not been deployed. The following describes the intended hosting arrangement, not a verified live deployment.

| Component | Planned platform | Configuration |
|---|---|---|
| Frontend | Vercel | Project root: `client/`; build and SPA rewrite configuration in `vercel.json` |
| Backend API | Render | Web service configuration in `render.yaml` |
| Database | MongoDB Atlas | Connection supplied through `MONGODB_URI` |

### 12.1 Frontend configuration

The frontend uses `VITE_API_URL` to identify the backend API.

Vite embeds this environment variable into the frontend bundle during the build process. Consequently, changing the API address requires a new frontend build.

When the variable is not supplied, the application uses the development fallback:

```text
http://localhost:5000/api
```

This fallback is intended for local development. A production build must explicitly configure `VITE_API_URL` with the deployed backend address. Otherwise, the application may attempt to contact the local development server.

### 12.2 Backend CORS configuration

The backend uses `CLIENT_ORIGIN` to define the browser origins permitted to access the API.

For production, this configuration must correspond to the deployed frontend origin.

The server normalises the configured origin, so a trailing slash is tolerated. Nevertheless, the configured value should identify the intended frontend domain accurately.

CORS controls browser-origin access. It does not replace authentication, authorization, or server-side request validation.

### 12.3 Reverse-proxy configuration

The planned Render configuration uses:

```text
TRUST_PROXY=1
```

This enables Express to use forwarded client-IP information supplied by the hosting proxy.

Correct proxy configuration is important because the rate limiter uses client IP information to identify request sources. Incorrect proxy settings may cause requests from different visitors to be treated as originating from the same address.

The setting must be verified against the actual proxy chain after deployment. Its behaviour in the live hosting environment has not yet been confirmed.

### 12.4 MongoDB Atlas network security

MongoDB Atlas must permit database connections originating from the backend hosting environment.

The preferred approach is to configure the Atlas network access list with the outbound IP ranges published by Render for the service's deployment region, which is Singapore in `render.yaml`. These ranges are available in Render's service configuration under **Connect → Outbound**.

Render's published outbound ranges may be shared with other customers in the same region. Allowing these ranges narrows network access but does not make the connection exclusive to InternTrack.

The following rule:

```text
0.0.0.0/0
```

allows connection attempts from any IPv4 address, so anyone who obtains or guesses the database credentials can connect from anywhere. It is a broad network-access rule and is not a requirement of Render's free tier. It should not be presented as the preferred production configuration.

If it is used temporarily because narrower network rules cannot be configured, it should be treated as a security compromise and replaced when a more restrictive configuration is available.

Database credentials provide an additional security boundary and must follow the principle of least privilege:

- Generate a strong, unique database password.
- Create a dedicated Atlas database user for the application.
- Grant only the permissions required by the application, preferably `readWrite` on the `interntrack` database.
- Avoid unnecessary administrative or database-wide permissions.
- Use separate database users for development and production where practical.
- Store the connection string securely in the hosting platform's environment configuration.
- Rotate credentials if they are exposed or suspected of compromise.

These are setup recommendations. The permissions and network rules of the Atlas account currently used for development have not been verified against them.

A strong password does not make unrestricted network access safe. Network restrictions and least-privilege database permissions should be used together.

### 12.5 Hosting limitations and verification status

The planned Render free-tier service may pause after inactivity. A request made after a pause can take additional time while the service starts again.

The following activities have not been verified in a live environment:

- Actual Vercel deployment and build behaviour.
- Frontend route rewrites after deployment.
- CORS communication between the deployed frontend and backend.
- MongoDB Atlas connectivity from the Render service.
- Actual proxy-chain behaviour and rate limiting.
- Live health-check behaviour.
- CI execution in the hosted repository.

These remain deployment-verification tasks rather than confirmed application capabilities.

## 13. Design decisions and trade-offs

| Design decision | Rationale | Trade-off |
|---|---|---|
| Monorepo with npm workspaces | Maintains frontend and backend in one repository with a shared development workflow | Deployment tools must use the correct workspace or project root |
| Feature-based backend modules | Keeps related authentication and application functionality organised | Introduces more files than a single large route module |
| Separate controller and service layers | Separates HTTP handling from business logic and supports independent testing | Adds an additional layer to the request flow |
| Zod validation on both sides | Uses a consistent validation library and provides structured validation errors | Rules must be maintained in separate frontend and backend schemas |
| JWT bearer authentication | Supports a stateless API and communication between separate application domains | Tokens are accessible to JavaScript and cannot be revoked through a server-side session store |
| React Context and component-level state | Provides sufficient state management for the application's current requirements | Does not provide a central cache for server data |
| URL-based list state | Preserves search, filters, sorting, and pagination across refreshes and browser navigation | Requires explicit URL-state parsing and synchronisation |
| Offset-based pagination | Provides straightforward page-number navigation | Deep-page queries can require additional database work |
| Regular-expression search | Supports substring matching without an additional search service | Unanchored searches do not benefit from ordinary B-tree indexes |
| Existing compound database index | Narrows application queries to the authenticated user's records | Does not cover every sorting requirement and may require in-memory sorting |
| MongoDB integration testing | Exercises database behaviour, indexes, collation, aggregation, and concurrency | Requires a MongoDB binary in the test environment |
| CSS design tokens without a UI framework | Provides a consistent visual system without an additional UI dependency | Shared interface components must be implemented and tested within the project |

## 14. Known limitations and potential improvements

The current implementation has several documented limitations:

1. **Duplicate submissions:** The API does not implement idempotency keys. Concurrent submissions may create duplicate application records.
2. **Concurrent updates:** The update mechanism uses last-write-wins behaviour when the same record is edited from multiple sessions.
3. **Error presentation:** Network failures may display technical Axios messages, and server-side validation issues are not displayed beside individual form fields.
4. **Session restoration:** A failure during initial authentication restoration can end the local session even when the API is temporarily unavailable.
5. **Search scalability:** Regular-expression substring searches may become expensive as individual application collections grow.
6. **Pagination scalability:** Offset-based pagination may become inefficient for deep pages in larger collections.
7. **Token lifecycle:** The application does not currently implement refresh tokens or server-side token revocation.
8. **Deployment verification:** The hosting configuration requires validation after an actual deployment.

Potential improvements include idempotent application creation, optimistic concurrency control, more informative error presentation, improved search indexing, cursor-based pagination where justified, and a more robust session lifecycle.

These improvements can be prioritised according to actual usage patterns, performance measurements, and future application requirements.

## 15. Related documentation

- [Project overview, installation, and usage](../README.md)
- [REST API documentation](API_DOCUMENTATION.md)
- [AI development disclosure](AI_USAGE.md)
- [Architecture diagram collection](diagrams/README.md)


