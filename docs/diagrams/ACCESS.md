

# Access Control: Use Cases and Authentication

## 1. Overview

This document describes how InternTrack manages user access, protects application records, and handles authenticated sessions.

It covers three related areas:

- **Functional access:** the operations available to guests and signed-in users.
- **Authentication:** how the API verifies a user's identity using JSON Web Tokens (JWTs).
- **Authorisation:** how the system ensures that users can access and modify only their own application records.

The use-case diagrams define the system's functional scope. The authentication flowcharts illustrate the decisions made during registration, login, protected requests, token expiry, and logout.

For the exact sequence of messages exchanged between the frontend, backend, and database, see [SEQUENCES.md](SEQUENCES.md).

## 2. Access Control Model

InternTrack uses authentication to establish the identity of a user and ownership-based authorisation to control access to application records.

| Concept | Purpose | Implementation |
|---|---|---|
| Authentication | Establish who is making a request. | `requireAuth` verifies the JWT and checks that the associated user account exists. |
| Authorisation | Determine whether the user can access a particular record. | Application queries are scoped to the authenticated user's `userId`. |
| Session handling | Maintain the user's signed-in state between requests. | The browser stores the JWT in `sessionStorage` and sends it with API requests. |

### 2.1 JSON Web Tokens

InternTrack uses signed JSON Web Tokens to authenticate API requests.

The server signs tokens using the HS256 algorithm and the secret configured through `JWT_SECRET`. The token payload contains:

| Claim | Purpose |
|---|---|
| `sub` | Identifies the user. |
| `iat` | Records when the token was issued. |
| `exp` | Specifies when the token expires. |

The default token lifetime is one day.

The signature allows the API to detect modifications to the token. However, JWT payloads are encoded rather than encrypted, so confidential information must not be stored in them.

### 2.2 Session Model

InternTrack uses a stateless authentication model. The API does not maintain a separate server-side session for each user.

For each protected request, the server:

1. Extracts the Bearer token from the `Authorization` header.
2. Verifies its signature and permitted algorithm.
3. Checks its expiry and user identifier.
4. Confirms that the associated user still exists.
5. Makes the authenticated user identifier available to the request handlers.

A valid token therefore establishes the user's identity, while record ownership determines which application data the user may access.

**Important limitation:** Because the server does not maintain a session or token-revocation list, an already-issued token cannot be individually revoked by logging out. It remains valid until expiry or until the associated account is no longer available.

## 3. Use Cases

### 3.1 Actors and Primary Use Cases

**Figure ACC-1: Actors and the operations available to them** ([PNG](png/access-who-can-do-what.png))

```mermaid
flowchart LR
    G(["👤 Guest"])
    R(["👤 Registered user<br/>(signed in)"])

    subgraph SYS["InternTrack"]
        U1(["Create an account"])
        U2(["Sign in"])
        U3(["View the dashboard"])
        U4(["View own applications"])
        U5(["Add an application"])
        U6(["View details"])
        U7(["Log out"])
    end

    G --- U1
    G --- U2
    R --- U3
    R --- U4
    R --- U5
    R --- U6
    R --- U7

    classDef person fill:#ede9fe,stroke:#6d28d9,color:#0f172a
    classDef main fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    class G,R person
    class U1,U2,U3,U4,U5,U6,U7 main
```

**Purpose:** Figure ACC-1 identifies the two actors that interact with InternTrack and the main operations available to each.

#### Actors

| Actor | Description | Available operations |
|---|---|---|
| Guest | A visitor who does not have an active authenticated session. | Create an account and sign in. |
| Registered user | A user with an active session represented by a JWT issued by the API. | View the dashboard; view, add, edit, and delete their own applications; and log out. |

A guest becomes a registered, signed-in user after successful registration or login. A signed-in user returns to the guest state after logging out or when the session becomes invalid.

#### Access Rules

- **Guest restrictions:** Guests cannot access application data or protected pages. Attempts to open protected pages are redirected to `/login`.
- **Ownership-based access:** All registered users have the same application permissions. Their access is restricted to records associated with their own user identifier.
- **Guest-only pages:** Signed-in users cannot access the login and registration forms. `GuestRoute` redirects them to the appropriate authenticated destination.
- **Unknown routes:** Requests to frontend routes that do not exist display the application's not-found page.

#### Functional Scope

The current application does not implement administrator privileges, password recovery, email verification, or account deletion. These capabilities are intentionally excluded from the use-case diagrams because they are not part of the implemented functionality.

### 3.2 Application Record Management

**Figure ACC-2: Optional and mandatory extensions of application record use cases** ([PNG](png/access-what-a-registered-user-can-do-with-the-applications.png))

```mermaid
flowchart LR
    subgraph SYS["InternTrack — Signed-in user"]
        direction LR
        E1(["Search by company or role"])
        E2(["Filter by status"])
        E3(["Sort"])
        E4(["Change page"])
        E5(["Edit"])
        E6(["Change the status"])
        E7(["Delete"])
        E8(["Open the job posting"])
        U4(["View own applications"])
        U6(["View details"])
        I1(["Confirm deletion"])
    end

    E1 -. "«extend»" .-> U4
    E2 -. "«extend»" .-> U4
    E3 -. "«extend»" .-> U4
    E4 -. "«extend»" .-> U4
    E7 -. "«extend»" .-> U4
    E7 -. "«extend»" .-> U6
    E5 -. "«extend»" .-> U6
    E6 -. "«extend»" .-> U6
    E8 -. "«extend»" .-> U6
    E7 -. "«include»" .-> I1

    classDef main fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef extra fill:#cffafe,stroke:#0e7490,color:#0f172a
    class U4,U6 main
    class E1,E2,E3,E4,E5,E6,E7,E8,I1 extra
```

**Purpose:** Figure ACC-2 expands the application-management use cases introduced in Figure ACC-1. It shows the optional operations available when a signed-in user views their application list or opens an individual record.

The registered user is the actor for all operations in this figure.

#### Use-Case Relationships

In the diagram:

- `«extend»` represents an optional operation that extends a primary use case.
- `«include»` represents a required operation that forms part of another use case.

| Primary use case | Optional operations |
|---|---|
| View own applications | Search by company or role, filter by status, sort, change page, and delete a record. |
| View details | Edit the record, change its status, open the associated job posting, and delete the record. |

The diagram shows the principal starting points. In the actual interface, each application row also provides a direct link to its edit form.

#### Protected API Operations

The backend enforces ownership through authenticated user identifiers.

| Operation | API endpoint | Authorisation condition |
|---|---|---|
| List, search, filter, sort, and paginate applications | `GET /api/applications` | The query returns only records belonging to the authenticated user. |
| View an individual application | `GET /api/applications/:id` | Both the record `_id` and authenticated `userId` must match. |
| Edit an application or change its status | `PATCH /api/applications/:id` | Both the record `_id` and authenticated `userId` must match. |
| Delete an application | `DELETE /api/applications/:id` | Both the record `_id` and authenticated `userId` must match. |

#### Additional Behaviour

- Deletion can be initiated from the application list or the detail view.
- Both deletion paths require confirmation because deletion is permanent.
- Opening a job posting is an external browser action. The browser opens the stored URL in a new tab; no InternTrack API request is required.

## 4. Authentication Flowcharts

Figures ACC-3 to ACC-6 describe the decisions involved in authentication and session management.

The diagrams use the following visual conventions:

| Colour | Meaning |
|---|---|
| Blue | Browser-side action or state |
| Green | API-side action or decision |
| Red | Rejection or error |
| Purple | Start, end, or central flow state |
| Diamond | Conditional decision |

### 4.1 Registration Decision Flow

**Figure ACC-3: Decisions during account creation** ([PNG](png/access-registration.png))

```mermaid
flowchart TB
    S(["Guest opens /register"]) --> F["Complete the registration form"]
    F --> V1{"Valid in the<br/>browser?"}

    V1 -- no --> X1["Display field errors<br/>No request is sent"]
    V1 -- yes --> RL{"Within the<br/>rate limit?"}

    RL -- no --> X2["429 Too many attempts"]
    RL -- yes --> V2{"Valid against the<br/>server schema?"}

    V2 -- no --> X3["400 Request validation failed"]
    V2 -- yes --> H["Hash password using<br/>bcrypt, cost 12"]

    H --> I{"Can the account be<br/>inserted with a unique email?"}
    I -- no --> X4["409 Account already exists"]
    I -- yes --> J["Sign JWT using HS256<br/>with user identifier and expiry"]

    J --> T["Browser stores token<br/>in sessionStorage"]
    T --> D(["Dashboard"])

    classDef client fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef server fill:#dcfce7,stroke:#15803d,color:#0f172a
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#0f172a
    classDef person fill:#ede9fe,stroke:#6d28d9,color:#0f172a

    class F,V1,T client
    class RL,V2,H,I,J server
    class X1,X2,X3,X4 bad
    class S,D person
```

**Purpose:** Figure ACC-3 illustrates the registration process and the checks that must succeed before an account is created and authenticated.

#### Registration Steps

| Step | Component | Action or validation | Failure outcome |
|---|---|---|---|
| 1 | Browser | Validate the form fields and confirm that the passwords match. | Field-level errors are displayed; no request is sent. |
| 2 | API | Check whether the request is within the registration rate limit. | `429 Too Many Requests`. |
| 3 | API | Validate the submitted data against the server-side schema. | `400 Bad Request`. |
| 4 | API | Hash the password using bcrypt with a cost factor of 12. | Not applicable. |
| 5 | Database | Insert the account while enforcing email uniqueness. | `409 Conflict` if the email is already registered. |
| 6 | API | Sign a JWT containing the user identifier. | Not applicable. |
| 7 | Browser | Store the token and navigate to the dashboard. | Not applicable. |

#### Validation Order

The process performs inexpensive checks before computationally expensive operations.

In particular, rate limiting and server-side validation occur before bcrypt password hashing. This reduces unnecessary processing for invalid or excessive requests.

#### Failure Handling

When a validation or account-creation step fails, the user receives an appropriate error response. Form-level validation failures are shown near the relevant fields, allowing the user to correct the submitted information.

Unexpected server errors are not represented as separate branches in the diagram; they result in a `500 Internal Server Error` response.

#### Design Consideration: Unique Email Addresses

The database insert operation determines whether an email address is available. The unique database constraint protects against duplicate accounts, including cases where two registration requests attempt to use the same email address concurrently.

For the component-to-component message sequence, see [SEQ-1: Registration](SEQUENCES.md#1-registration).

### 4.2 Login Decision Flow

**Figure ACC-4: Decisions during login** ([PNG](png/access-login.png))

```mermaid
flowchart TB
    S(["Guest opens /login"]) --> F["Complete the login form"]
    F --> V1{"Valid in the<br/>browser?"}

    V1 -- no --> X1["Display field errors<br/>No request is sent"]
    V1 -- yes --> RL{"Fewer than 20<br/>failed attempts?"}

    RL -- no --> X2["429 Too many attempts"]
    RL -- yes --> V2{"Valid against the<br/>server schema?"}

    V2 -- no --> X3["400 Request validation failed"]
    V2 -- yes --> Q["Find user by email<br/>Use dummy hash if unknown"]

    Q --> C{"User found and<br/>bcrypt comparison succeeds?"}
    C -- no --> X4["401 Invalid email<br/>or password"]
    C -- yes --> J["Sign JWT using HS256<br/>with user identifier and expiry"]

    J --> T["Browser stores token<br/>in sessionStorage"]
    T --> D(["Original requested page<br/>or dashboard"])

    classDef client fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef server fill:#dcfce7,stroke:#15803d,color:#0f172a
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#0f172a
    classDef person fill:#ede9fe,stroke:#6d28d9,color:#0f172a

    class F,V1,T client
    class RL,V2,Q,C,J server
    class X1,X2,X3,X4 bad
    class S,D person
```

**Purpose:** Figure ACC-4 describes how InternTrack validates login requests and verifies user credentials before issuing an authenticated session.

#### Login Steps

1. The browser validates the login form.
2. The API checks the login rate limit.
3. The server validates the request against its input schema.
4. The API searches for the account using the submitted email address.
5. bcrypt compares the submitted password with the stored password hash.
6. If authentication succeeds, the API issues a JWT.
7. The browser stores the token and navigates to the originally requested protected page, or to the dashboard.

#### Login-Specific Security Behaviour

**Rate limiting**

The API permits up to 20 failed login attempts per IP address within a 15-minute window by default. Successful login attempts do not count towards the failed-attempt limit.

**Password verification**

The server does not hash the submitted password for storage during login. Instead, bcrypt compares the submitted password against the stored hash.

When the supplied email address does not correspond to an existing account, the server performs a comparison against a dummy hash. This helps reduce obvious timing differences between unknown-account and incorrect-password responses.

**Generic authentication errors**

Both an unknown email address and an incorrect password produce the same `401 Unauthorized` response:

`Invalid email or password.`

This avoids explicitly revealing whether a particular email address is registered.

#### Rate-Limit Limitation

The login rate limiter is maintained in memory and operates per IP address. It helps slow repeated attempts from a single source, but it does not lock individual accounts. Its counters are also reset when the server restarts.

For the full request sequence, see [SEQ-2: Login](SEQUENCES.md#2-login).

### 4.3 Protected Routes and JWT Verification

**Figure ACC-5: Authentication and authorisation of protected data** ([PNG](png/access-protected-routes-and-jwt-verification.png))

```mermaid
flowchart TB
    OPEN(["Open a protected page"]) --> TOK{"Token in<br/>sessionStorage?"}

    TOK -- no --> LOGIN(["Redirect to /login<br/>Remember requested address"])
    TOK -- yes --> ME["Page load: GET /auth/me<br/>Later: page API request"]

    ME --> C1{"Well-formed<br/>Bearer header?"}
    C1 -- no --> E401["401 Unauthorised"]
    C1 -- yes --> C2{"JWT valid?<br/>Signature, HS256, expiry,<br/>user identifier"}

    C2 -- no --> E401
    C2 -- yes --> C4{"User still exists<br/>in the database?"}

    C4 -- no --> E401
    C4 -- database error --> E500["500 Internal Server Error"]
    C4 -- yes --> SET["Set req.user.id from<br/>verified token subject"]

    SET --> OWN{"Record belongs<br/>to this user?"}
    OWN -- yes --> OK(["Authorised data returned"])
    OWN -- no --> E404["404 Application not found"]

    E401 --> CLR["Browser removes token"]
    CLR --> LOGIN

    classDef client fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef server fill:#dcfce7,stroke:#15803d,color:#0f172a
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#0f172a
    classDef person fill:#ede9fe,stroke:#6d28d9,color:#0f172a

    class TOK,ME,CLR client
    class C1,C2,C4,SET,OWN server
    class E401,E500,E404 bad
    class OPEN,LOGIN,OK person
```

**Purpose:** Figure ACC-5 combines frontend route protection, API authentication, and record-level authorisation. It illustrates how InternTrack protects data even if a user attempts to bypass the frontend navigation controls.

#### Access Evaluation

| Step | Component | Check | Failure outcome |
|---|---|---|---|
| 1 | Client | Is a token present in `sessionStorage`? | Redirect to `/login` and retain the requested address. |
| 2 | `requireAuth` | Is the `Authorization` header a valid Bearer credential? | `401 Unauthorized`. |
| 3 | `requireAuth` | Does the JWT have a valid signature, permitted algorithm, expiry, and user identifier? | `401 Unauthorized`. |
| 4 | `requireAuth` | Does the associated user still exist? | `401 Unauthorized`, or `500` if the database operation fails. |
| 5 | Application service | Does the requested record match both its identifier and the authenticated user's identifier? | `404 Not Found` if no matching owned record exists. |

#### Authentication and Authorisation

Steps 2–4 establish the identity of the requester. They are performed for each protected API request, including `GET /api/auth/me`, which the client uses to restore the authenticated state when a page loads with a stored token.

Step 5 enforces record-level ownership. For operations involving an individual application, the database query uses both the record `_id` and the authenticated `userId`.

List and statistics operations apply the same ownership principle through user-scoped queries.

#### Failure Behaviour

- **`401 Unauthorized`:** The client removes the stored token, clears the authenticated user state, and redirects to the login page.
- **`404 Not Found`:** The session remains active. The same response is used when a record does not exist and when it belongs to another user. This prevents the API from revealing whether another user's record identifier is valid.
- **`500 Internal Server Error`:** The request fails and an error is displayed. During initial session restoration, a failed authentication check can also result in the client ending the local session.

#### Security Design Considerations

**Frontend route protection is not the security boundary.**

`ProtectedRoute` controls navigation and prevents users from opening pages that require authentication. It does not replace backend security. Even if a user bypasses the frontend route guard, the API independently verifies every protected request.

**Ownership is enforced within database queries.**

The backend does not rely on a separate frontend ownership check. The authenticated user identifier is used directly in application queries, ensuring that the record is retrieved or modified only when both the record identifier and owner match.

**Authentication failures use a common response.**

The API does not reveal whether a token is malformed, expired, or associated with an account that no longer exists. These cases share the authentication failure response.

### 4.4 Token Expiry and Logout

**Figure ACC-6: The three ways in which a session ends** ([PNG](png/access-token-expiry-and-logout.png))

```mermaid
flowchart TB
    IN(["Signed in"]) --> EV{"What happens?"}

    EV -- "Token expires or account is deleted" --> REQ["Next API request receives 401"]
    EV -- "User clicks Log out" --> OUT["logout() in AuthContext"]
    EV -- "Tab is closed" --> TAB["Browser discards sessionStorage"]

    REQ --> C1["lib/api.js removes token<br/>and notifies AuthContext"]
    C1 --> N1["AuthContext clears user state"]
    N1 --> L1(["/login<br/>Requested address remembered"])
    L1 -- "Sign in again" --> BACK(["Return to requested page"])

    OUT --> C2["Remove token<br/>Set signedOut = true<br/>Clear user state"]
    C2 --> L2(["/login<br/>Signed-out message"])
    L2 -- "Sign in again" --> DASH(["Dashboard"])

    TAB --> L3(["New tab starts<br/>at sign-in page"])

    classDef step fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#0f172a
    classDef edge fill:#ede9fe,stroke:#6d28d9,color:#0f172a

    class OUT,C1,N1,C2,TAB step
    class REQ bad
    class IN,L1,L2,L3,BACK,DASH,EV edge
```

**Purpose:** Figure ACC-6 compares the three events that can end a user's local session: token expiry or account removal, an explicit logout action, and closing the browser tab.

#### Session-End Behaviour

| Event | Detected by | Client behaviour | Destination after signing in again |
|---|---|---|---|
| Token expires or account no longer exists | API, when the next protected request receives `401` | Removes the token and records the requested address. | Returns to the previously requested page, including its query string. |
| User selects Log out | `logout()` in `AuthContext` | Removes the token, sets `signedOut`, and clears the user state. | Opens the dashboard after the next login. |
| Browser tab closes | Browser | Discards the tab's `sessionStorage`. | A new tab starts at the sign-in page. |

#### Token Expiry

The frontend does not run a timer to detect token expiry and does not independently inspect the JWT expiry claim.

Instead, expiry is detected when the API rejects a request. Therefore, an already-open page may remain visible until another API request is made.

InternTrack does not implement refresh tokens. Once the token expires, the user must sign in again.

#### Explicit Logout

Logout is handled locally by `AuthContext`. The browser removes the token and clears the authenticated user state. No server-side logout request is sent.

The client deliberately does not preserve the previous requested address for an explicit logout. After signing in again, the user is taken to the dashboard.

#### Session Management Trade-offs

| Design decision | Benefit | Limitation |
|---|---|---|
| No server-side session list | Avoids the need to store and clean up server-side sessions. | A copied token remains usable until it expires or its associated account is deleted. |
| Token stored in `sessionStorage` | The session is scoped to the browser tab and is discarded when that tab closes. | JavaScript can access the token, so a successful cross-site scripting attack could expose it. |
| Token sent through the `Authorization` header | The browser does not attach the token automatically to cross-site requests, reducing exposure to CSRF attacks. | The frontend must explicitly attach the header, which is handled through the interceptor in `lib/api.js`. |

For the broader architectural discussion, see [Authentication and Ownership](../ARCHITECTURE.md#7-authentication-and-ownership).

For the complete list of known application limitations, see [Known Limitations](../../README.md#known-limitations).

## 5. Summary

InternTrack combines frontend navigation controls with backend-enforced authentication and ownership-based authorisation.

The main security boundaries are:

1. **Account authentication:** Registration and login validate submitted data and use bcrypt for password handling.
2. **Token verification:** Protected API requests require a valid JWT and an existing user account.
3. **Record ownership:** Application queries are restricted to the authenticated user's identifier.
4. **Session handling:** The frontend stores the token in `sessionStorage`, handles authentication failures, and clears local authentication state when a session ends.

The frontend improves the user experience, but the backend remains responsible for enforcing access permissions. This ensures that application data is protected independently of the navigation controls presented in the browser.





