

# System Structure and Deployment

## 1. Overview

This document describes the static architecture of **InternTrack**, a MERN-stack application for managing and tracking internship applications.

It explains how the application is organised, the responsibilities of its components, the dependencies between modules, and the environments in which the system operates.

The documentation progresses through four architectural levels:

1. **System architecture:** The overall relationship between the browser, Express API, and MongoDB database.
2. **Frontend architecture:** React application structure, routing, page composition, shared components, context, and custom hooks.
3. **Backend architecture:** Express middleware, feature modules, controllers, services, models, and database access.
4. **Deployment architecture:** The current local development environment and the proposed hosting configuration, which has not yet been deployed.

This document focuses on the organisation and responsibilities of system components. Runtime interactions are described in [SEQUENCES.md](SEQUENCES.md), data structures and database relationships in [DATA.md](DATA.md), and authentication and access control in [ACCESS.md](ACCESS.md).

The [diagram index](README.md) provides an overview of all architecture diagrams.

## 2. Contents

- [System architecture](#3-system-architecture)
- [Frontend architecture](#4-frontend-architecture)
  - [Routing and access guards](#42-routing-and-access-guards)
  - [Layout of authenticated pages](#43-layout-of-authenticated-pages)
  - [Authentication and dashboard pages](#44-authentication-and-dashboard-pages)
  - [Application management pages](#45-application-management-pages)
  - [Context and custom hooks](#46-context-and-custom-hooks)
- [Backend architecture](#5-backend-architecture)
  - [Module overview](#52-module-overview)
  - [Authentication module](#53-authentication-module)
  - [Applications module](#54-applications-module)
- [Deployment architecture](#6-deployment-architecture)
  - [Current local development environment](#61-current-environment-local-development)
  - [Proposed hosting environment](#62-proposed-hosting-environment-not-deployed)

---

## 3. System Architecture

**Figure STR-1: Runtime architecture of InternTrack** ([PNG](png/structure-system-architecture.png))

```mermaid
flowchart TB
    USER(["User"])
    subgraph BROWSER["Browser"]
        direction LR
        REACT["<b>React app</b><br/>pages, features,<br/>components, forms"]
        CTX["<b>AuthContext</b><br/>signed-in user"]
        AXIOS["<b>lib/api.js</b><br/>axios: adds the token,<br/>handles 401, 10 s timeout"]
        SESSION[("sessionStorage<br/>interntrack.token")]
        REACT <--> CTX
        REACT --> AXIOS
        CTX --> AXIOS
        CTX <--> SESSION
        AXIOS <--> SESSION
    end
    subgraph NODE["Node.js process: Express API"]
        direction LR
        MW["<b>Middleware</b><br/>helmet, CORS, JSON,<br/>morgan, rate limits,<br/>requireAuth"]
        CTRL["<b>Controllers</b><br/>Zod validation,<br/>HTTP answers"]
        SVC["<b>Services</b><br/>rules, bcrypt, JWT,<br/>queries per owner"]
        MODEL["<b>Mongoose models</b><br/>User, Application"]
        MW --> CTRL --> SVC --> MODEL
        MW -- "user still exists?" --> MODEL
    end
    DB[("<b>MongoDB</b><br/>users, applications")]
    USER -- "clicks and types" --> REACT
    AXIOS == "HTTP request: JSON,<br/>Authorization: Bearer token" ==> MW
    NODE == "HTTP response: JSON<br/>data or { error }" ==> AXIOS
    MODEL <== "MongoDB driver" ==> DB

    classDef client fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef server fill:#dcfce7,stroke:#15803d,color:#0f172a
    classDef data fill:#fef3c7,stroke:#b45309,color:#0f172a
    classDef person fill:#ede9fe,stroke:#6d28d9,color:#0f172a
    class REACT,CTX,AXIOS client
    class MW,CTRL,SVC,MODEL server
    class SESSION,DB data
    class USER person
```

### 3.1 Purpose

Figure STR-1 presents the overall runtime architecture of InternTrack. The application follows a three-tier architecture consisting of:

- A **React single-page application** running in the user's browser.
- An **Express REST API** running in a Node.js process.
- A **MongoDB database** accessed through Mongoose.

The browser handles the user interface and client-side state. The Express API is responsible for authentication, validation, business logic, and data access. MongoDB provides persistent storage for user accounts and application records.

### 3.2 Architectural Components

| Tier | Component | Responsibility |
|---|---|---|
| Browser | React application | Renders pages, manages interface state, handles forms, and performs client-side validation. |
| Browser | `AuthContext` | Maintains the authenticated user and shared session state. |
| Browser | `lib/api.js` | Provides the shared Axios instance and common request and response handling. |
| Browser | `sessionStorage` | Stores the JWT under `interntrack.token`. |
| API | Middleware | Handles security headers, CORS, JSON parsing, logging, rate limiting, and authentication. |
| API | Controllers | Validate incoming requests, invoke services, and construct HTTP responses. |
| API | Services | Implement business rules, authentication operations, and owner-scoped database queries. |
| API | Mongoose models | Define document structures, validation constraints, indexes, and database operations. |
| Database | MongoDB | Persists the `users` and `applications` collections. |

### 3.3 Request and Response Flow

The main request lifecycle follows this sequence:

1. A user interacts with a React page, which initiates an API request through `lib/api.js`.
2. The Axios request interceptor reads the JWT from `sessionStorage`. If a token exists, it attaches it to the `Authorization` header using the Bearer scheme.
3. The request is transmitted to the Express API as HTTP, with a JSON body where applicable.
4. Express middleware processes the request before it reaches the appropriate controller.
5. The controller validates the incoming data and invokes the corresponding service.
6. The service applies the business rules and performs database operations through the relevant Mongoose model.
7. The API returns a JSON response containing either the requested data or an error object.
8. The Axios response interceptor handles common failures. A `401` response received while a token is stored causes the token to be removed and the authentication context to be notified.
9. API requests have a configured timeout of 10 seconds.

The standard error response follows this structure:

```json
{
  "error": {
    "message": "Error description"
  }
}
```

### 3.4 Architectural Boundaries

**Client and server trust boundary**

The browser is controlled by the user and cannot be treated as a trusted environment. Client-side validation improves usability, but all security-sensitive validation and authorisation checks must be enforced by the API.

**Database access boundary**

The Express API is the only application component that directly accesses MongoDB. Database credentials are not exposed to the browser, and all application data operations pass through the backend.

**Session architecture**

The API does not maintain server-side session records. Each protected request carries its own JWT.

The rate-limit counters are an exception to complete statelessness: they are maintained in process memory and are reset when the server restarts.

**Authentication middleware**

`requireAuth` verifies the token and checks whether the associated user still exists. This requires a database lookup through the User model.

The complete authentication process is illustrated in [SEQ-3a](SEQUENCES.md#3a-token-verification-on-a-protected-request).

---

## 4. Frontend Architecture

The frontend is implemented using React 18 and organised by responsibility under `client/src/`.

### 4.1 Source Directory Organisation

| Directory | Responsibility |
|---|---|
| `app/` | Application entry configuration and route definitions, including `App.jsx`. |
| `pages/` | Screen-level components responsible for page-specific requests and state. |
| `features/` | Feature-specific components and modules for authentication, applications, and the dashboard. |
| `components/` | Reusable interface elements, including common components and layout components. |
| `hooks/` | Reusable stateful behaviour implemented through custom React hooks. |
| `lib/` | Shared utilities, including the API client, constants, and formatting functions. |
| `styles/` | Design tokens and one stylesheet per area of the interface. |
| `assets/` | The self-hosted typeface. |
| `test/` | Shared setup for the frontend tests. |

The component diagrams in this section illustrate the principal import relationships and runtime composition.

Solid arrows indicate that a source file imports and uses the target. Some small, widely reused components are omitted to keep the diagrams readable; their roles are explained in the accompanying descriptions.

### 4.2 Routing and Access Guards

**Figure STR-2: Component hierarchy from the entry point to the routed pages** ([PNG](png/structure-routes-and-guards.png))

```mermaid
flowchart TB
    MAIN["main.jsx"] --> EB["ErrorBoundary"] --> BR["BrowserRouter"] --> APP["App"] --> AP["AuthProvider"] --> SU["Suspense<br/>shows LoadingState"] --> RT{"Routes"}
    RT -- "/login, /register" --> GR{{"GuestRoute"}}
    RT -- "/, /dashboard,<br/>/applications..." --> PR{{"ProtectedRoute"}}
    RT -- "any other address" --> UR{{"UnknownRoute"}}
    GR -- "/login" --> LoginPage
    GR -- "/register" --> RegisterPage
    PR --> AL["AppLayout"]
    AL -- "/dashboard<br/>(/ leads here)" --> DashboardPage
    AL -- "/applications" --> ApplicationsPage
    AL -- "/applications/new<br/>/applications/:id/edit" --> ApplicationFormPage
    AL -- "/applications/:id" --> ApplicationDetailsPage
    UR -- "inside AppLayout<br/>when signed in" --> NotFoundPage

    classDef frame fill:#f1f5f9,stroke:#475569,color:#0f172a
    classDef guard fill:#ede9fe,stroke:#6d28d9,color:#0f172a
    classDef page fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    class MAIN,EB,BR,APP,AP,SU,RT,AL frame
    class GR,PR,UR guard
    class LoginPage,RegisterPage,DashboardPage,ApplicationsPage,ApplicationFormPage,ApplicationDetailsPage,NotFoundPage page
```

#### 4.2.1 Purpose

Figure STR-2 illustrates the application entry point, provider hierarchy, route definitions, and access guards.

It shows how the application establishes its shared infrastructure before rendering the appropriate page.

#### 4.2.2 Provider and Application Hierarchy

The components are nested in the following order:

| Element | Responsibility |
|---|---|
| `main.jsx` | Mounts the React application in the HTML document. |
| `ErrorBoundary` | Provides a fallback interface when a component throws during rendering. |
| `BrowserRouter` | Provides routing, navigation, and access to the current URL. |
| `App` | Defines the application's route table. |
| `AuthProvider` | Restores the session and exposes authentication state. |
| `Suspense` | Displays `LoadingState` while a lazily loaded page is being downloaded. |

This hierarchy ensures that routed pages can access the router and authentication context.

#### 4.2.3 Route Guards

InternTrack uses three route guards to control navigation.

| Guard | Condition | Behaviour |
|---|---|---|
| `GuestRoute` | An authenticated user attempts to access a guest-only page. | Redirects to the originally requested address or `/dashboard`. |
| `ProtectedRoute` | An unauthenticated user attempts to access a protected page. | Redirects to `/login` and records the requested address, except after an intentional logout. |
| `UnknownRoute` | The requested address does not match a defined route. | Displays `NotFoundPage`, using `AppLayout` when the user is authenticated. |

All three guards wait for the `ready` state from `AuthContext`.

While the initial session check is in progress, they display a loading state. This prevents the application from briefly showing the wrong page during session restoration.

#### 4.2.4 Application Routes

| Route | Page | Access |
|---|---|---|
| `/` | Dashboard redirect | Protected |
| `/dashboard` | `DashboardPage` | Protected |
| `/login` | `LoginPage` | Guest |
| `/register` | `RegisterPage` | Guest |
| `/applications` | `ApplicationsPage` | Protected |
| `/applications/new` | `ApplicationFormPage` | Protected |
| `/applications/:id` | `ApplicationDetailsPage` | Protected |
| `/applications/:id/edit` | `ApplicationFormPage` | Protected |
| Other addresses | `NotFoundPage` | Guard-dependent |

#### 4.2.5 Design Considerations

- `ApplicationFormPage` supports both record creation and editing. The presence of an `:id` parameter determines which mode is used, allowing both operations to share the same form and validation rules.
- All pages except `NotFoundPage` are loaded using `React.lazy`, reducing the amount of JavaScript required during the initial application load.
- Route guards control which pages are displayed, but they do not secure backend data. API authentication and ownership checks provide the actual data protection. See [ACCESS.md](ACCESS.md#43-protected-routes-and-jwt-verification).

### 4.3 Layout of Authenticated Pages

**Figure STR-3: Composition of the frame around every authenticated page** ([PNG](png/structure-layout-of-the-signed-in-pages.png))

```mermaid
flowchart LR
    AppLayout --> Sidebar
    AppLayout --> NavigationDrawer
    AppLayout --> Breadcrumbs
    AppLayout --> UserMenu
    AppLayout --> ErrorBoundary
    AppLayout --> Brand
    NavigationDrawer -. "contains a second<br/>Sidebar on phones" .-> Sidebar
    ErrorBoundary -. "contains" .-> OUT["Outlet:<br/>the current page"]
    Sidebar --> Brand
    Breadcrumbs --> useListPath(["useListPath"])
    ErrorBoundary --> EmptyState
    AppLayout --> useAuth(["useAuth"])

    classDef layout fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef common fill:#f1f5f9,stroke:#475569,color:#0f172a
    classDef hook fill:#ede9fe,stroke:#6d28d9,color:#0f172a
    class AppLayout,Sidebar,NavigationDrawer,Breadcrumbs,UserMenu,OUT layout
    class ErrorBoundary,Brand,EmptyState common
    class useListPath,useAuth hook
```

#### 4.3.1 Purpose

Figure STR-3 shows the composition of `AppLayout`, the shared frame surrounding authenticated pages.

Solid arrows represent imports, while dotted arrows represent runtime containment.

The layout provides consistent navigation and account controls without requiring each page to implement them independently.

#### 4.3.2 Layout Components

| Component | Responsibility |
|---|---|
| `Sidebar` | Provides primary navigation, account details, and a logout control. |
| `NavigationDrawer` | Displays a sliding navigation panel on smaller screens using a second instance of `Sidebar`. |
| `Breadcrumbs` | Derives the navigation trail from the current route. |
| `UserMenu` | Provides account information and an additional logout control in the top navigation area. |
| `ErrorBoundary` | Isolates rendering failures within the page area, keeping the surrounding navigation available. |
| `Outlet` | Defines where React Router renders the active child page. |
| `Brand` | Displays the application's branding. |

`Avatar`, `IconButton`, and `LoadingState` are omitted from the diagram for readability.

#### 4.3.3 Component Interaction

`AppLayout` obtains the authenticated user and logout function through `useAuth`.

It passes these values to `Sidebar` and `UserMenu` as props. Consequently, these components do not need to access the authentication context directly.

Both logout controls invoke the same function, maintaining consistent session-ending behaviour.

`Breadcrumbs` uses `useListPath` to preserve the application list's previous URL, including its search terms, filters, sorting, and pagination state.

#### 4.3.4 Error Boundary Design

InternTrack uses two error boundaries for different scopes:

- The outer boundary protects the entire React application.
- The inner boundary protects the content rendered within `AppLayout`.

The inner boundary is keyed by the current route path. Navigating to a different page therefore resets the page-level error state while keeping the surrounding layout available.

### 4.4 Authentication and Dashboard Pages

**Figure STR-4: Dependencies of the authentication and dashboard pages** ([PNG](png/structure-sign-in-and-dashboard-pages.png))

```mermaid
flowchart LR
    LoginPage --> AuthPageShell
    RegisterPage --> AuthPageShell
    LoginPage --> FormField
    RegisterPage --> FormField
    LoginPage --> PasswordInput
    RegisterPage --> PasswordInput
    LoginPage --> VAL["auth/validation.js<br/>loginSchema, registerSchema"]
    RegisterPage --> VAL
    LoginPage -- "POST /auth/login" --> API["lib/api.js"]
    RegisterPage -- "POST /auth/register" --> API
    AuthPageShell --> Brand
    PasswordInput --> IconButton
    DashboardPage -- "GET /applications/stats" --> API
    DashboardPage --> WelcomePanel
    DashboardPage --> StatusPipeline
    DashboardPage --> RecentApplications
    WelcomePanel --> SUM["dashboard/summary.js"]
    StatusPipeline --> StageGlyph
    RecentApplications --> StatusBadge
    RecentApplications --> Monogram
    RecentApplications --> EmptyState
    StatusBadge --> StageGlyph

    classDef page fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef feature fill:#cffafe,stroke:#0e7490,color:#0f172a
    classDef common fill:#f1f5f9,stroke:#475569,color:#0f172a
    classDef lib fill:#dcfce7,stroke:#15803d,color:#0f172a
    class LoginPage,RegisterPage,DashboardPage page
    class AuthPageShell,WelcomePanel,StatusPipeline,RecentApplications feature
    class FormField,PasswordInput,Brand,IconButton,StageGlyph,StatusBadge,Monogram,EmptyState common
    class VAL,API,SUM lib
```

#### 4.4.1 Purpose

Figure STR-4 illustrates the dependencies of the login, registration, and dashboard pages.

It distinguishes between page components, feature-specific components, reusable interface components, and shared JavaScript modules.

The diagram omits `Alert`, `LoadingState`, formatting helpers, constants, and custom hooks to maintain readability.

#### 4.4.2 Authentication Pages

`LoginPage` and `RegisterPage` use a shared component structure.

| Component or module | Responsibility |
|---|---|
| `AuthPageShell` | Provides the common visual structure for authentication pages. |
| `FormField` | Associates form labels, input controls, and validation messages. |
| `PasswordInput` | Provides password entry and visibility controls. |
| `auth/validation.js` | Defines the Zod schemas used to validate login and registration input. |
| `lib/api.js` | Sends authentication requests to the backend. |

After a successful login or registration response, the page passes the user and token to `acceptSession`.

`GuestRoute` then redirects the authenticated user to the appropriate destination.

#### 4.4.3 Dashboard Page

`DashboardPage` sends one request:

`GET /api/applications/stats`

The returned data is distributed to the dashboard's feature components.

| Component | Data received | Responsibility |
|---|---|---|
| `WelcomePanel` | User name and dashboard statistics | Displays the greeting and key figures. |
| `StatusPipeline` | Application counts grouped by status | Presents the status distribution and links to filtered application lists. |
| `RecentApplications` | Five most recent application records | Displays recent records and links to their detail pages. |

`dashboard/summary.js` contains the calculations used by `WelcomePanel`.

`StatusPipeline` uses `StageGlyph`, while `RecentApplications` uses reusable elements such as `StatusBadge`, `Monogram`, and `EmptyState`.

#### 4.4.4 Design Considerations

The dashboard page owns the API request and passes the resulting data to its child components as props.

This separates data retrieval from presentation and allows the dashboard components to be tested independently of the network.

The calculations in `dashboard/summary.js` are also kept separate from the rendering logic.

The corresponding runtime workflow is documented in [SEQ-9](SEQUENCES.md#9-dashboard-statistics).

### 4.5 Application Management Pages

**Figure STR-5: Dependencies of the list, form, and details pages** ([PNG](png/structure-application-pages.png))

```mermaid
flowchart LR
    ApplicationsPage --> ApplicationFilters
    ApplicationsPage --> ApplicationTable
    ApplicationsPage --> Pagination
    ApplicationsPage --> DeleteApplicationDialog
    ApplicationsPage --> LF["listFilters.js"]
    ApplicationFilters --> LF
    ApplicationFormPage --> ApplicationForm
    ApplicationFormPage --> AV["applicationValidation.js"]
    ApplicationForm --> AV
    ApplicationForm --> FormField
    ApplicationForm --> SelectInput
    ApplicationFilters --> SelectInput
    ApplicationDetailsPage --> SelectInput
    ApplicationDetailsPage --> StageTrack
    ApplicationDetailsPage --> DeleteApplicationDialog
    ApplicationDetailsPage --> StatusBadge
    ApplicationTable --> StatusBadge
    DeleteApplicationDialog --> ConfirmDialog
    ApplicationsPage -- "GET list" --> API["lib/api.js"]
    ApplicationFormPage -- "GET, POST, PATCH" --> API
    ApplicationDetailsPage -- "GET, PATCH status" --> API
    DeleteApplicationDialog -- "DELETE" --> API

    classDef page fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef feature fill:#cffafe,stroke:#0e7490,color:#0f172a
    classDef common fill:#f1f5f9,stroke:#475569,color:#0f172a
    classDef lib fill:#dcfce7,stroke:#15803d,color:#0f172a
    class ApplicationsPage,ApplicationFormPage,ApplicationDetailsPage page
    class ApplicationFilters,ApplicationTable,Pagination,DeleteApplicationDialog,ApplicationForm,StageTrack feature
    class FormField,SelectInput,StatusBadge,ConfirmDialog common
    class LF,AV,API lib
```

#### 4.5.1 Purpose

Figure STR-5 presents the component organisation of the three principal application-management pages.

These pages support creating, viewing, editing, searching, filtering, and deleting application records.

#### 4.5.2 Page Responsibilities

| Page | Responsibility | API operations |
|---|---|---|
| `ApplicationsPage` | Displays the application list and coordinates search, filters, sorting, and pagination. | `GET` list |
| `ApplicationFormPage` | Creates a new application or loads and updates an existing record. | `GET`, `POST`, `PATCH` |
| `ApplicationDetailsPage` | Displays an individual application and supports direct status updates. | `GET`, `PATCH` |

#### 4.5.3 Supporting Components and Modules

**`ApplicationFilters`**

Provides the search and status-filter controls used by the application list.

**`ApplicationTable`**

Displays the application records returned by the backend, including their status indicators.

**`Pagination`**

Provides navigation between pages of application records.

**`ApplicationForm`**

Contains the reusable fields used when creating and editing application records.

**`StageTrack`**

Presents the application status and progression information on the details page.

**`DeleteApplicationDialog`**

Provides the confirmation interface and performs the deletion request. It is reused by the list and details pages.

**`listFilters.js`**

Translates between URL query parameters and the application's list-filter state.

Unknown filter values are replaced with defaults so that malformed URLs can still produce a usable list.

**`applicationValidation.js`**

Contains the form validation schema, initial values for new applications, and conversion logic for existing records.

#### 4.5.4 Design Considerations

`DeleteApplicationDialog` is the only feature component in this diagram that directly calls the API.

It owns the confirmation interaction, loading state, and deletion error handling. This avoids duplicating deletion logic across the list and details pages.

The originating page remains responsible for navigation after a successful deletion because the appropriate destination differs between the two workflows.

The runtime deletion process is described in [SEQ-8](SEQUENCES.md#8-delete-an-application).

### 4.6 Context and Custom Hooks

**Figure STR-6: Consumers of the authentication context and custom hooks** ([PNG](png/structure-contexts-and-hooks.png))

```mermaid
flowchart LR
    subgraph USERS["Components"]
        UnknownRoute["App: UnknownRoute"]
        GuestRoute
        ProtectedRoute
        AppLayout
        LoginPage
        RegisterPage
        DashboardPage
        ApplicationsPage
        ApplicationDetailsPage
        ApplicationFormPage
        Breadcrumbs
    end
    subgraph HOOKS["Hooks"]
        useAuth(["useAuth"])
        useScrollMemory(["useScrollMemory<br/>scroll position after Back"])
        useRouteNotice(["useRouteNotice<br/>one-time message"])
        useListPath(["useListPath<br/>way back to the list"])
    end
    AC["AuthContext<br/>user, ready, signedOut,<br/>acceptSession, logout"]
    UnknownRoute & GuestRoute & ProtectedRoute & AppLayout & LoginPage & RegisterPage & DashboardPage --> useAuth
    DashboardPage & ApplicationsPage --> useScrollMemory
    ApplicationsPage & ApplicationDetailsPage --> useRouteNotice
    ApplicationDetailsPage & ApplicationFormPage & Breadcrumbs --> useListPath
    useAuth --> AC

    classDef comp fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef hook fill:#ede9fe,stroke:#6d28d9,color:#0f172a
    classDef ctx fill:#fef3c7,stroke:#b45309,color:#0f172a
    class UnknownRoute,GuestRoute,ProtectedRoute,AppLayout,LoginPage,RegisterPage,DashboardPage,ApplicationsPage,ApplicationDetailsPage,ApplicationFormPage,Breadcrumbs comp
    class useAuth,useScrollMemory,useRouteNotice,useListPath hook
    class AC ctx
```

#### 4.6.1 Purpose

Figure STR-6 illustrates how authentication state and reusable stateful behaviour are shared across the frontend.

The diagram distinguishes page and layout components, custom hooks, and the authentication context.

#### 4.6.2 Custom Hooks

| Hook | Responsibility | Architectural purpose |
|---|---|---|
| `useAuth` | Provides access to `AuthContext` and throws if used outside `AuthProvider`. | Gives pages, layout components, and route guards a consistent source of authentication state. |
| `useScrollMemory` | Restores scroll position after browser Back or Forward navigation. | Handles cases where the browser restores the previous scroll position before asynchronous data has loaded. |
| `useRouteNotice` | Displays a message passed from the previous page once, then removes it from the history entry. | Prevents confirmation messages from reappearing after a reload. |
| `useListPath` | Returns the previous application-list address. | Preserves search criteria, filters, and pagination when returning to the list. |

A fifth custom hook, `useDocumentTitle`, sets the browser tab title. It is used by all seven pages and is omitted from the figure.

#### 4.6.3 Authentication Context

`AuthContext` is the only React context used by the frontend.

`AuthProvider` supplies five members:

| Member | Responsibility |
|---|---|
| `user` | Stores the currently authenticated user's safe information. |
| `ready` | Indicates whether the initial session restoration check has completed. |
| `signedOut` | Distinguishes an intentional logout from other unauthenticated states. |
| `acceptSession` | Establishes an authenticated session after login or registration. |
| `logout` | Clears the stored token and authenticated user state. |

#### 4.6.4 State Management Approach

InternTrack uses a deliberately limited shared-state architecture.

- Authentication information is shared through `AuthContext`.
- List filters and pagination are represented in the URL.
- Server data is managed by the page that requested it.
- Form values are managed through `react-hook-form`.

The application does not require a separate global state-management library.

A trade-off is that pages do not share a common server-data cache. A page may request its data again when it is reopened.

---

## 5. Backend Architecture

The backend is implemented using ECMAScript modules and Express 4.

It is organised into feature modules under `server/src/modules/`. The `auth/` and `applications/` modules follow a layered architecture that separates routing, request handling, business logic, and database operations.

### 5.1 Backend Layer Responsibilities

| Layer | File | Responsibility | Excluded concerns |
|---|---|---|---|
| Routing | `*.routes.js` | Maps HTTP methods and paths to controllers and attaches middleware. | Business rules and database operations. |
| Controller | `*.controller.js` | Validates requests, invokes services, and selects HTTP status codes. | Direct database access. |
| Service | `*.service.js` | Implements business rules and performs database operations. | Express request and response handling. |
| Model | `*.model.js` | Defines document structures, validation constraints, and indexes. | HTTP request handling. |

Each layer depends on the layer beneath it.

Services accept ordinary values rather than Express request or response objects. This keeps business logic independent of the HTTP framework and makes it easier to test.

### 5.2 Module Overview

**Figure STR-7: Dependencies between the main server files** ([PNG](png/structure-overview.png))

```mermaid
flowchart TB
    SERVER["<b>server.js</b><br/>start and shutdown"]
    APP["<b>app.js</b><br/>helmet, CORS, JSON,<br/>morgan, /api/health"]
    DBC["<b>config/database.js</b><br/>connect, build indexes"]
    RL["<b>rateLimiters.js</b><br/>middleware"]
    EH["<b>errorHandler.js</b><br/>middleware, 404 and errors"]
    AUTH["<b>modules/auth/</b><br/>register, login, me"]
    APPS["<b>modules/applications/</b><br/>records, list, statistics"]
    RA["<b>requireAuth.js</b><br/>middleware, token check"]
    UM["<b>User</b><br/>modules/users/"]
    PM["<b>Application</b><br/>in modules/applications/"]
    U[("users")]
    A[("applications")]
    SERVER --> APP
    SERVER --> DBC
    APP --> EH
    APP --> RL
    APP --> AUTH
    APP --> APPS
    AUTH --> RL
    AUTH --> RA
    APPS --> RA
    AUTH --> UM
    RA --> UM
    APPS --> PM
    DBC --> PM
    DBC --> UM
    UM --> U
    PM --> A

    classDef client fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef server fill:#dcfce7,stroke:#15803d,color:#0f172a
    classDef data fill:#fef3c7,stroke:#b45309,color:#0f172a
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#0f172a
    classDef person fill:#ede9fe,stroke:#6d28d9,color:#0f172a
    classDef frame fill:#f1f5f9,stroke:#475569,color:#0f172a
    class SERVER,APP,DBC frame
    class RL,EH,RA person
    class AUTH,APPS server
    class UM,PM,U,A data
```

#### 5.2.1 Purpose

Figure STR-7 illustrates how the Express application is assembled and how the main backend modules depend on shared infrastructure and database models.

Arrows between source files represent imports. Arrows from models to collections indicate where their documents are stored.

#### 5.2.2 Main Backend Components

| Component | Responsibility |
|---|---|
| `server.js` | Connects to the database, starts the HTTP listener, and handles `SIGINT` and `SIGTERM` shutdown signals. |
| `app.js` | Creates the Express application, registers middleware, and mounts the health endpoint and feature routers. |
| `config/database.js` | Establishes the MongoDB connection and waits for model indexes to be created. |
| `rateLimiters.js` | Defines the general API rate limiter and the authentication rate limiter. |
| `requireAuth.js` | Authenticates protected requests using a Bearer token. |
| `errorHandler.js` | Handles unknown routes and converts application errors into JSON responses. |
| `modules/auth/` | Implements registration, login, and current-user retrieval. |
| `modules/applications/` | Implements application creation, retrieval, updates, deletion, and statistics. |

`config/env.js` is not shown in the figure. It is imported by multiple backend files and validates environment variables during startup.

An invalid configuration causes the process to terminate before it begins accepting requests. The format of `JWT_EXPIRES_IN` is not checked by this configuration validation.

#### 5.2.3 Database Initialisation and Startup

The startup process is coordinated by `server.js`.

1. The application loads and validates its environment configuration.
2. `server.js` invokes `connectDatabase`.
3. The MongoDB connection is established.
4. Mongoose model indexes are initialised.
5. The server begins listening for HTTP requests only after database initialisation completes.

Waiting for index initialisation is important because the unique index on the user's email address enforces email uniqueness.

Accepting registration requests before that index exists could leave a period in which duplicate email addresses are not prevented by the database.

#### 5.2.4 Architectural Decisions

**Separation of application assembly and server startup**

`app.js` exports the Express application independently of the network listener. This allows the test suites to import the application without automatically opening a network port or connecting to the configured database.

**Feature isolation**

The authentication and applications modules do not import each other. Shared authentication behaviour is provided through `requireAuth`.

This limits unnecessary coupling between application features.

**Middleware ordering**

Middleware order is part of the backend architecture.

The health endpoint is registered before the general rate limiter so that monitoring requests do not consume the normal API quota.

The error handler is registered last so that errors from preceding middleware and routes can be passed to it.

The complete request pipeline is described in [ARCHITECTURE.md](../ARCHITECTURE.md#52-request-processing-pipeline).

### 5.3 Authentication Module

**Figure STR-8: Internal structure of the authentication module** ([PNG](png/structure-inside-the-auth-module.png))

```mermaid
flowchart TB
    R["<b>auth.routes.js</b><br/>POST /register<br/>POST /login<br/>GET /me"]
    LIM["<b>createAuthLimiter</b><br/>register, login"]
    RA["<b>requireAuth</b><br/>me only"]
    CO["<b>auth.controller.js</b><br/>register, login, me"]
    SC["<b>auth.schemas.js</b><br/>registerSchema,<br/>loginSchema"]
    SV["<b>auth.service.js</b><br/>registerUser, loginUser,<br/>getAuthenticatedUser"]
    LIB["<b>bcryptjs, jsonwebtoken</b><br/>hash, compare, sign"]
    HE["<b>HttpError</b><br/>401, 409"]
    UM["<b>User model</b>"]
    U[("users")]
    R --> LIM
    R --> RA
    R --> CO
    CO --> SC
    CO --> SV
    SV --> LIB
    SV --> HE
    SV --> UM
    RA --> UM
    UM --> U

    classDef client fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef server fill:#dcfce7,stroke:#15803d,color:#0f172a
    classDef data fill:#fef3c7,stroke:#b45309,color:#0f172a
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#0f172a
    classDef person fill:#ede9fe,stroke:#6d28d9,color:#0f172a
    classDef frame fill:#f1f5f9,stroke:#475569,color:#0f172a
    class LIM,RA person
    class R,CO,SC,SV server
    class LIB,HE frame
    class UM,U data
```

#### 5.3.1 Purpose

Figure STR-8 expands the authentication module and identifies its dependencies on middleware, validation schemas, security libraries, and the User model.

#### 5.3.2 Authentication Endpoints

| Endpoint | Route middleware | Controller function | Service function |
|---|---|---|---|
| `POST /api/auth/register` | Authentication limiter; counts all attempts. | `register` | `registerUser` |
| `POST /api/auth/login` | Authentication limiter; counts failed attempts. | `login` | `loginUser` |
| `GET /api/auth/me` | `requireAuth` | `me` | `getAuthenticatedUser` |

#### 5.3.3 Processing Responsibilities

The authentication workflow follows the standard backend layering:

1. The route applies its relevant middleware.
2. The controller validates the request body using `registerSchema` or `loginSchema`.
3. Both schemas reject unknown fields.
4. The controller calls the appropriate service.
5. The service performs the required password and database operations.
6. The service generates a JWT when authentication succeeds.
7. The controller prepares the HTTP response.

The service uses:

- `bcryptjs` to hash registration passwords and verify login passwords.
- `jsonwebtoken` to sign authentication tokens.
- The User model to create and retrieve account records.

#### 5.3.4 Error Handling

Expected authentication failures are represented using `HttpError`, which carries an HTTP status code and a message suitable for returning to the client.

Examples include:

| Condition | Status |
|---|---|
| Invalid credentials | `401 Unauthorized` |
| Email address already registered | `409 Conflict` |

The controller forwards errors using `next(error)`. The shared `errorHandler.js` middleware converts them into the API's standard JSON error format.

#### 5.3.5 Security Responsibilities

Password hashing, password comparison, token generation, and user database queries are contained within the authentication service.

The controller and route definitions do not directly manage password hashes.

`toSafeUser` limits the user information returned to the frontend to an explicitly selected set of fields, preventing the password hash from being exposed in ordinary user responses.

Further authentication and session details are documented in [ACCESS.md](ACCESS.md).

### 5.4 Applications Module

**Figure STR-9: Internal structure of the applications module** ([PNG](png/structure-inside-the-applications-module.png))

```mermaid
flowchart TB
    R["<b>application.routes.js</b><br/>POST, GET, PATCH, DELETE<br/>and GET /stats"]
    RA["<b>requireAuth</b><br/>on every route"]
    CO["<b>application.controller.js</b><br/>create, list, getOne,<br/>update, remove, stats"]
    SC["<b>application.schemas.js</b><br/>body, query and id"]
    SV["<b>application.service.js</b><br/>createApplication,<br/>listApplications,<br/>getApplication,<br/>updateApplication,<br/>deleteApplication,<br/>getApplicationStats"]
    PM["<b>application.model.js</b><br/>Application,<br/>APPLICATION_STATUSES"]
    A[("applications")]
    R --> RA
    R --> CO
    CO --> SC
    CO --> SV
    SC -- "status list" --> PM
    SV --> PM
    PM --> A

    classDef client fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef server fill:#dcfce7,stroke:#15803d,color:#0f172a
    classDef data fill:#fef3c7,stroke:#b45309,color:#0f172a
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#0f172a
    classDef person fill:#ede9fe,stroke:#6d28d9,color:#0f172a
    classDef frame fill:#f1f5f9,stroke:#475569,color:#0f172a
    class RA person
    class R,CO,SC,SV server
    class PM,A data
```

#### 5.4.1 Purpose

Figure STR-9 presents the internal architecture of the applications module, which implements the primary application-management functionality.

It shows how routes, authentication middleware, controllers, validation schemas, services, and the Application model work together.

#### 5.4.2 API Endpoints

| HTTP method | Endpoint | Controller function | Service function |
|---|---|---|---|
| `POST` | `/api/applications` | `create` | `createApplication` |
| `GET` | `/api/applications` | `list` | `listApplications` |
| `GET` | `/api/applications/stats` | `stats` | `getApplicationStats` |
| `GET` | `/api/applications/:id` | `getOne` | `getApplication` |
| `PATCH` | `/api/applications/:id` | `update` | `updateApplication` |
| `DELETE` | `/api/applications/:id` | `remove` | `deleteApplication` |

#### 5.4.3 Request Processing

`router.use(requireAuth)` is registered at the beginning of the applications router.

Consequently, every endpoint in the module requires authentication, including endpoints added to the router later.

The controller validates incoming request data using the appropriate Zod schema:

- Request-body validation.
- Query-parameter validation.
- Application identifier validation.

After validation, the controller passes the authenticated identifier from `req.user.id` to the service as its first argument.

#### 5.4.4 Ownership and Data Access

Ownership is explicit throughout the applications service.

Each service function receives `userId` as its first argument.

- When a record is created, the service assigns the authenticated `userId`.
- When a record is retrieved, the query includes the owner identifier.
- When a record is updated, the update query includes the owner identifier.
- When a record is deleted, the deletion query includes the owner identifier.
- When records are listed or aggregated, the query is restricted to the authenticated user.

This prevents a user from accessing another user's application records by manipulating an identifier in the request.

#### 5.4.5 Status Management

The permitted application status values are defined in `APPLICATION_STATUSES` within the application model file.

The backend validation schemas reuse this definition, avoiding a separate backend status list.

The frontend maintains its corresponding list in `client/src/lib/constants.js`. Both definitions must be updated together when a new status is introduced.

#### 5.4.6 Routing and Not-Found Behaviour

The `/stats` endpoint is registered before the `/:id` route.

This ordering prevents Express from interpreting the literal value `stats` as an application identifier.

When an application does not exist or does not belong to the authenticated user, the service returns `null` and the controller responds with `404 Not Found`.

A missing record is therefore handled as an expected outcome rather than an unexpected server exception.

---

## 6. Deployment Architecture

InternTrack currently runs in a local development environment.

The deployment section distinguishes between the environment that has been implemented and used, and a proposed hosting topology that has not yet been deployed.

### 6.1 Current Environment: Local Development

**Figure STR-10: Local development environment, in use** ([PNG](png/structure-today-on-one-computer.png))

```mermaid
flowchart TB
    subgraph PC["Developer's computer (npm run dev)"]
        BROWSER["<b>Browser</b><br/>React app"]
        VITE["<b>Vite dev server</b><br/>port 5173"]
        NODE["<b>Node.js + Express API</b><br/>port 5000<br/>node --watch"]
        ENV[/"server/.env and client/.env<br/>not in Git"/]
    end
    DB[("<b>MongoDB</b><br/>address in MONGODB_URI:<br/>Atlas, or a local server<br/>on port 27017")]
    VITE -- "HTML, JavaScript, CSS" --> BROWSER
    BROWSER -- "HTTP, JSON<br/>localhost:5000/api" --> NODE
    NODE -- "Mongoose" --> DB
    ENV -. "settings" .-> NODE
    ENV -. "VITE_API_URL" .-> VITE

    classDef client fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef server fill:#dcfce7,stroke:#15803d,color:#0f172a
    classDef data fill:#fef3c7,stroke:#b45309,color:#0f172a
    class BROWSER,VITE client
    class NODE server
    class DB,ENV data
```

**Status: Implemented and used for local development.**

#### 6.1.1 Components

| Component | Configuration | Responsibility |
|---|---|---|
| Vite development server | Port `5173` | Serves the frontend HTML, JavaScript, and CSS. |
| Browser | Local browser | Executes the React application. |
| Express API | Port `5000` | Serves backend endpoints under `/api`. |
| Node.js watcher | `node --watch` | Restarts the backend process after source changes. |
| MongoDB | Configured through `MONGODB_URI` | Stores application and user records. |
| Environment files | `server/.env`, `client/.env` | Supply environment-specific configuration and are excluded from Git. |

MongoDB can be reached through the connection specified by `MONGODB_URI`. Depending on the configured environment, this may point to MongoDB Atlas or a local MongoDB instance on port `27017`.

#### 6.1.2 Development Workflow

The root `npm run dev` command starts the frontend and backend development processes using `concurrently`.

The browser loads the React application from the Vite server and sends API requests directly to:

`http://localhost:5000/api`

Vite does not proxy these API requests.

Because the frontend and backend use different ports, they have different origins. Browser requests are therefore subject to Cross-Origin Resource Sharing (CORS).

The API permits the origins specified by `CLIENT_ORIGIN`, which defaults to:

`http://localhost:5173`

#### 6.1.3 Testing Environment

The integration tests use a separate, temporary MongoDB server, started by `mongodb-memory-server`, rather than the development database. `TEST_MONGODB_URI` can direct the API test suites to another server.

The test setup also checks that the database name contains `test`. If it does not, the setup disconnects and stops before any test runs. This helps prevent integration tests from accidentally modifying a development or production database.

#### 6.1.4 Architectural Implications

The local environment exercises communication between two separate origins, providing a useful approximation of the proposed hosting arrangement.

The frontend and API can be developed independently while communicating through the same HTTP interface used by the application.

### 6.2 Proposed Hosting Environment: Not Deployed

**Figure STR-11: Proposed hosting topology** ([PNG](png/structure-proposed-hosting.png))

```mermaid
flowchart TB
    DEV(["Developer"])
    USER(["User's browser"])
    GH["<b>GitHub</b><br/>repository"]
    CI["<b>GitHub Actions</b><br/>ci.yml: tests, build"]
    VER["<b>Vercel</b><br/>static React build<br/>client/vercel.json"]
    REN["<b>Render, free plan</b><br/>Express API, Node.js 22<br/>render.yaml"]
    ATL[("<b>MongoDB Atlas</b><br/>interntrack")]
    DEV -. "git push" .-> GH
    GH -. "runs" .-> CI
    GH -. "deploys client/" .-> VER
    GH -. "deploys server/" .-> REN
    VER -. "HTML, JavaScript, CSS" .-> USER
    USER -. "HTTPS, JSON" .-> REN
    REN -. "Mongoose, TLS" .-> ATL

    classDef plan fill:#ffffff,stroke:#64748b,color:#0f172a,stroke-dasharray:6 4
    class DEV,USER,GH,CI,VER,REN,ATL plan
```

**Status: Planned configuration. InternTrack has not been deployed.**

The diagram represents a proposed hosting arrangement, not an operational deployment.

The configuration files for the planned environment exist in the repository, but the services have not been created and the CI workflow has not been executed in the hosted environment.

The topology and configuration described below are therefore intended behaviour, not verified deployment results.

#### 6.2.1 Proposed Hosting Components

| Component | Intended responsibility | Prepared configuration |
|---|---|---|
| GitHub | Hosts the repository and provides the source for CI and deployment. | Repository configuration |
| GitHub Actions | Installs dependencies, runs server and client tests, and builds the client. | `.github/workflows/ci.yml` |
| Vercel | Hosts the compiled React frontend. | `client/vercel.json` |
| Render | Hosts the Express API using Node.js 22. | `render.yaml` |
| MongoDB Atlas | Provides the hosted MongoDB database. | `MONGODB_URI` |

#### 6.2.2 Intended Request Flow

Under the proposed topology:

1. The developer pushes changes to the GitHub repository.
2. GitHub Actions is intended to run the configured checks and build steps.
3. Vercel hosts the compiled frontend.
4. Render hosts the Express API.
5. The user's browser loads the frontend from Vercel.
6. The frontend sends API requests to Render over HTTPS.
7. The Render API connects to MongoDB Atlas through Mongoose.

Render would be the only application component with direct database access.

#### 6.2.3 Environment Configuration

| Variable or endpoint | Hosting location | Purpose |
|---|---|---|
| `VITE_API_URL` | Vercel | Specifies the API base URL. It is compiled into the frontend build, so changing it requires a new build. Without it, the build uses the local address `http://localhost:5000/api`. |
| `CLIENT_ORIGIN` | Render | Specifies the frontend origin permitted by the API's CORS configuration. |
| `MONGODB_URI` | Render | Supplies the MongoDB Atlas connection string. |
| `JWT_SECRET` | Render | Supplies the JWT signing secret. The prepared Render configuration instructs the service to generate this value. |
| `TRUST_PROXY=1` | Render | Configures Express to trust the hosting proxy when determining the client IP address for rate limiting. |
| `/api/health` | Render | Provides a health-check endpoint that reports `503` when the database is disconnected. |

#### 6.2.4 Deployment Considerations

**Separate frontend and backend origins**

The browser would load the frontend from Vercel and send API requests to a separate Render domain.

The existing Bearer-token authentication design allows the frontend to send the JWT through the `Authorization` header.

**Secret management**

Database credentials and JWT signing secrets must be configured as server-side environment variables. They must not be included in the frontend build or committed to the repository.

**Proxy-aware rate limiting**

The Express API must correctly identify client addresses behind the Render proxy. The proposed configuration uses `TRUST_PROXY=1`.

**CI and deployment independence**

The prepared workflow and deployment configuration do not establish a dependency that guarantees deployments will wait for successful tests.

A successful CI run must not be assumed to mean that a deployment has occurred, and the existence of deployment configuration must not be described as a completed deployment.

**Verification boundary**

The proposed topology has not been tested in a hosted environment. Service provisioning, environment variables, CORS configuration, database connectivity, CI execution, and live application behaviour remain to be verified.

Further deployment considerations are documented in [ARCHITECTURE.md](../ARCHITECTURE.md#12-deployment-architecture).

---

## 7. Architectural Summary

InternTrack uses a modular three-tier architecture with a React frontend, Express backend, and MongoDB persistence layer.

The frontend separates route management, page-level responsibilities, feature components, shared interface components, and reusable hooks.

The backend follows a layered structure in which routes handle request mapping, controllers validate and coordinate operations, services implement business logic, and Mongoose models manage persistence.

Several design principles are applied consistently throughout the system:

1. **Separation of concerns:** Presentation, HTTP handling, business logic, and persistence are maintained in separate layers.
2. **Centralised authentication:** The shared authentication context and backend middleware provide consistent session handling.
3. **Server-enforced ownership:** Application queries use the authenticated user's identifier to restrict access to records.
4. **Validation at multiple boundaries:** Client-side validation supports usability, while API and model validation enforce data integrity.
5. **Reusable components:** Shared layouts, form controls, status indicators, and confirmation dialogs reduce duplicated interface logic.
6. **Explicit deployment status:** The documentation distinguishes the working local environment from the proposed but undeployed hosting configuration.

## 8. Related Architecture Documentation

| Document | Coverage |
|---|---|
| [Diagram Index](README.md) | Complete index of the architecture figures and their reading order. |
| [SEQUENCES.md](SEQUENCES.md) | Runtime request flows and interactions between frontend, backend, and database components. |
| [DATA.md](DATA.md) | Data models, relationships, database structures, and data flows. |
| [ACCESS.md](ACCESS.md) | Authentication, authorisation, protected routes, and session management. |
| [ARCHITECTURE.md](../ARCHITECTURE.md) | Technical architecture, request pipeline, implementation decisions, and deployment considerations. |
| [API Documentation](../API_DOCUMENTATION.md) | API endpoints, validation, request parameters, and response formats. |
| [Project README](../../README.md) | Project overview, features, setup, execution, testing, and project limitations. |


