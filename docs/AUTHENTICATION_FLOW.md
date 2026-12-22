# Authentication and authorization

This document explains how a visitor becomes a signed-in user, how every later request is checked, and what the design does and does not protect against.

Two words are used a lot, so here is the difference:

- **Authentication** answers "who are you?" InternTrack answers it with an email and password at login, and with a signed token afterwards.
- **Authorization** answers "what are you allowed to touch?" InternTrack's rule is simple: a user may only read or change their own applications.

Relevant code: [`auth.service.js`](../server/src/modules/auth/auth.service.js), [`auth.schemas.js`](../server/src/modules/auth/auth.schemas.js), [`requireAuth.js`](../server/src/middleware/requireAuth.js), [`api.js`](../client/src/lib/api.js), [`AuthContext.jsx`](../client/src/features/auth/AuthContext.jsx), [`ProtectedRoute.jsx`](../client/src/features/auth/ProtectedRoute.jsx).

## The pieces

| Piece | What it is | Where |
| --- | --- | --- |
| Password hash | bcrypt, cost factor 12, via `bcryptjs` | `users.passwordHash` |
| Access token | JWT, algorithm HS256, 1 day expiry, claim `sub` = user id | created by the API, held by the browser |
| Token storage | `sessionStorage`, key `interntrack.token` | browser |
| Transport | `Authorization: Bearer <token>` header | every API call after login |
| Gatekeeper | `requireAuth` middleware | all `/api/applications/*` routes and `GET /api/auth/me` |

The token contains no personal data. Its payload is only the user id (`sub`), the issue time and the expiry. The name and email are fetched from `GET /api/auth/me` when the page loads.

## Registration

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant C as React client
    participant A as Express API
    participant D as MongoDB

    U->>C: Fill in name, email, password
    C->>C: Validate with Zod (min 10 chars, passwords match)
    C->>A: POST /api/auth/register
    A->>A: Rate limit, then validate body with Zod (strict)
    A->>A: bcrypt.hash(password, cost 12)
    A->>D: insert user (unique index on email)
    alt email already taken
        D-->>A: duplicate key error (11000)
        A-->>C: 409 "An account with this email already exists."
    else created
        D-->>A: user document
        A->>A: sign JWT (sub = user id, 1 day)
        A-->>C: 201 { user, token }
        C->>C: store token in sessionStorage, set user in context
        C-->>U: redirect to /dashboard
    end
```

Details worth knowing:

- Email is trimmed and lower-cased before it is validated and stored, so `Maya@Example.com` and `maya@example.com` are the same account.
- The duplicate check is **the unique index**, not a "find, then insert" pair. Two simultaneous registrations for the same email cannot both succeed. A test fires both at once against a real MongoDB server and expects one `201` and one `409`.
- The API never returns `passwordHash`.

## Login

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant C as React client
    participant A as Express API
    participant D as MongoDB

    U->>C: Email and password
    C->>A: POST /api/auth/login
    A->>A: Rate limit (only failed attempts count)
    A->>D: find user by email (+passwordHash)
    A->>A: bcrypt.compare against the stored hash, or against a dummy hash if no such user
    alt wrong email or wrong password
        A-->>C: 401 "Invalid email or password."
    else correct
        A->>A: sign JWT
        A-->>C: 200 { user, token }
        C->>C: store token, go to the page the user asked for (or /dashboard)
    end
```

Two small protections here:

- **One message for both failures.** The response for an unknown email and for a wrong password is identical, so the login form cannot be used to discover which emails have accounts.
- **Equal work for both failures.** When the email is unknown the code still runs one bcrypt comparison against a fixed dummy hash. Without that, "no such user" would answer much faster than "wrong password" and the timing would give the answer away.

## Authorizing a request

```mermaid
sequenceDiagram
    autonumber
    participant C as React client
    participant M as requireAuth middleware
    participant S as Controller and service
    participant D as MongoDB

    C->>M: GET /api/applications  (Authorization: Bearer token)
    M->>M: header must match "Bearer <token>"
    M->>M: jwt.verify(token, secret, algorithms HS256)
    M->>M: sub must look like a 24-hex ObjectId
    M->>D: User.exists({ _id: sub })
    alt any check fails
        M-->>C: 401 "A valid Bearer token is required."
    else all checks pass
        M->>S: req.user.id = sub
        S->>D: query with { userId: req.user.id }
        D-->>S: only this user's documents
        S-->>C: 200 JSON
    end
```

What each check is for:

| Check | Stops |
| --- | --- |
| Header format | Missing or malformed credentials. |
| `jwt.verify` with `algorithms: ['HS256']` | Forged tokens, expired tokens, and the "alg: none" trick. A test sends an unsigned token and expects 401. |
| `sub` pattern | Odd payloads reaching a database query. |
| `User.exists` | A **deleted account**. A token is valid for one day, but if the user was removed in the meantime the token stops working immediately. |

All of these return the same 401 body. A database error during the user lookup is passed to the error handler and becomes a generic 500, not a 401, so an outage is not mistaken for a bad token.

## Authorization (ownership)

Authentication tells the API who is calling. Authorization is how the API uses that:

- The user id comes **only** from the verified token (`req.user.id`). It is never read from the URL or the body, and the strict Zod schemas reject a body that tries to include `userId`.
- Every query is filtered by that id (`{ _id, userId }`). See [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md#ownership).
- Someone else's application id returns **404**, the same as an id that does not exist. A 403 would confirm that the record exists.

There is only one role (the owner of the data), so there is no role table or permission matrix.

## On the client

1. After login or registration `acceptSession` saves the token in `sessionStorage` and puts the user in React context.
2. An axios request interceptor adds the `Authorization` header to every call.
3. On page load `AuthProvider` finds a stored token, calls `GET /api/auth/me`, and only then marks the session as ready. While that is pending, `ProtectedRoute` shows "Restoring your session…" instead of flashing the login page.
4. `ProtectedRoute` redirects visitors without a user to `/login` and remembers the page they wanted. `GuestRoute` does the reverse for `/login` and `/register`: as soon as there is a user, it moves on to the remembered page, or to the dashboard.
5. If any API call comes back **401** while a token is stored, an axios response interceptor clears the token and fires a window event. The auth context clears the user and the route guard sends the person to the sign-in page.
6. **Logout** is one function in the auth context. The account menu, the side menu and the phone drawer all call it. It removes the token from `sessionStorage` and clears the user, and `ProtectedRoute` then replaces the open page with `/login`. The page someone logged out on is not remembered, so the next person starts on their own dashboard.
7. **After logging out, Back shows nothing private.** Every earlier address passes `ProtectedRoute` again, which finds no user and asks the API for nothing. Browsers can also restore a complete page from memory (the back/forward cache). `AuthProvider` listens for that (`pageshow`) and closes the restored page if the token is gone.

```mermaid
flowchart TD
    A[Open a protected URL] --> B{Token in sessionStorage?}
    B -- no --> L[Redirect to /login, remember the page]
    B -- yes --> M[GET /api/auth/me]
    M -- 200 --> P[Render the page]
    M -- 401 --> X[Clear token] --> L
    L --> S[Sign in] --> R[Return to the remembered page]
    P -- Log out --> Z[Clear token and user] --> O["/login, nothing remembered"]
```

## Configuration that affects authentication

| Variable | Effect |
| --- | --- |
| `JWT_SECRET` | Signs tokens. Must be at least 32 characters with at least 16 distinct characters, and must not look like the example placeholder. The API refuses to start otherwise. |
| `JWT_EXPIRES_IN` | Token lifetime. Default `1d`. |
| `RATE_LIMIT_AUTH_MAX` | Auth attempts allowed per 15 minutes per IP. Default 20. |
| `TRUST_PROXY` | Number of reverse proxies in front of the API. Must be `1` on Render so rate limiting sees each visitor's own IP instead of the proxy's. |
| `CLIENT_ORIGIN` | Browser origins allowed by CORS. |

## Threats considered

| Threat | Mitigation | Remaining risk |
| --- | --- | --- |
| Stolen database | Passwords stored as bcrypt hashes with a per-hash salt. | A weak password can still be guessed offline. |
| Password guessing | Auth rate limit, uniform error message, minimum length of 10. | Limits are per IP, so a distributed attack is only slowed. |
| Account enumeration at login | Same message and similar timing for unknown email and wrong password. | **Registration still says "email already exists"**, which reveals that an address has an account. This is a deliberate usability trade-off and is listed in [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md). |
| Token forgery | HS256 with a long secret and an algorithm allow-list. | Anyone who learns the secret can mint tokens. Keep it out of the repository. |
| Cross-user data access | Owner filter on every query; 404 for foreign ids. | None known. Covered by integration tests. |
| Cross-site request forgery | The token is sent in a header by JavaScript, not in a cookie, so a foreign site cannot make the browser attach it. | None for this design. |
| Cross-site scripting (XSS) | React escapes output; Helmet sets security headers; no `dangerouslySetInnerHTML` is used. | A token in `sessionStorage` can be read by script, so an XSS bug would expose it. See below. |
| Stale session after account deletion | `User.exists` on every request. | Costs one small query per request. |

## Design decisions and trade-offs

**Why a token in `sessionStorage` rather than a cookie?** The front end and the API live on different domains (Vercel and Render). A header-based token avoids cross-site cookie configuration and makes CSRF a non-issue. The cost is that JavaScript can read the token. An `httpOnly` cookie would protect better against XSS but would require same-site hosting or careful `SameSite=None; Secure` setup and CSRF protection. `sessionStorage` (instead of `localStorage`) limits exposure a little: the token disappears when the tab closes and is not shared between tabs.

**Why no refresh tokens?** One day of validity is a reasonable lifetime for a personal tracker, and it keeps the system small. The consequences are that a user must sign in again after a day, and that there is no server-side "log out everywhere". Both are listed as limitations.

**Why bcrypt cost 12 with `bcryptjs`?** It is a well-understood adaptive hash. `bcryptjs` is pure JavaScript, so it installs without native build tools on Render and Vercel, at the price of being slower than native bcrypt. At cost 12 one hash took a median of about 0.65 seconds on the 8-core development machine (measured with `bcryptjs`, five runs). That slowness is the point, because it makes mass guessing expensive. A free hosting tier has far less CPU, so sign-in will be slower there. Check after deploying, and if it is too slow, lower the cost to 10 or switch to native bcrypt.

**Why check the user on every request?** The token alone cannot be revoked, so deleting a user would otherwise leave a working token for up to a day. The extra `exists` query is cheap and closes that gap. An audit of the project found this gap and it is now covered by tests.

## Tests that cover this

| Area | Where |
| --- | --- |
| Register, duplicate email, concurrent duplicate registration, login errors, `me` | `server/tests/integration/auth.integration.test.js` (real MongoDB) |
| Token tampering, expired token, `alg: none`, deleted user | `server/tests/unit/auth.test.js`, `server/tests/integration/auth.integration.test.js` |
| Ownership isolation between two users | `server/tests/integration/applications.integration.test.js` |
| Rate limiter configuration | `server/tests/unit/rateLimiters.test.js` |
| Route guard, redirect after login, 401 handling, logout | `client/src/app/*.test.jsx`, `client/src/lib/api.test.js` |

Numbers are in [TESTING_REPORT.md](TESTING_REPORT.md).
