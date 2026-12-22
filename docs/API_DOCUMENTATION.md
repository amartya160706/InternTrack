# API documentation

The InternTrack API is a JSON REST API served by Express. Every example response below was captured from a running instance of this code (against a throwaway database, with fictional data). Identifiers and timestamps will differ on your machine, and tokens are shortened.

- **Base URL (local):** `http://localhost:5000/api`
- **Base URL (deployed):** `https://<your-render-service>.onrender.com/api`
- **Format:** requests and responses use `application/json`.
- **Authentication:** all `/applications` routes and `GET /auth/me` need `Authorization: Bearer <token>`. The token comes from register or login. See [AUTHENTICATION_FLOW.md](AUTHENTICATION_FLOW.md).

## Endpoint summary

| Method | Path | Auth | Purpose | Success |
| --- | --- | --- | --- | --- |
| GET | `/health` | no | Is the API up, and is the database connected? | 200 (or 503) |
| POST | `/auth/register` | no | Create an account | 201 |
| POST | `/auth/login` | no | Sign in | 200 |
| GET | `/auth/me` | yes | Current user | 200 |
| POST | `/applications` | yes | Create an application | 201 |
| GET | `/applications` | yes | List, search, filter, sort, paginate | 200 |
| GET | `/applications/stats` | yes | Dashboard numbers | 200 |
| GET | `/applications/:id` | yes | One application | 200 |
| PATCH | `/applications/:id` | yes | Change some fields | 200 |
| DELETE | `/applications/:id` | yes | Delete | 200 |

## Conventions

### Errors

Every failure has the same shape:

```json
{ "error": { "message": "Human-readable text." } }
```

Validation failures also include `issues`, one entry per problem. `path` names the field. An empty `path` means a problem with the body as a whole.

| Status | Meaning |
| --- | --- |
| 400 | The request is malformed or invalid (validation, bad JSON, bad id, unknown field or query parameter). |
| 401 | No valid token, wrong credentials, or the account no longer exists. |
| 404 | The resource does not exist **or belongs to someone else**. |
| 409 | An account with that email already exists. |
| 413 | The body is larger than 1 MB. |
| 429 | Rate limit exceeded. |
| 500 | Unexpected error. The message is always generic. Details are only in the server log. |
| 503 | Only from `/health`, when the database is not connected. |

### Rate limits

Limits are per IP address in a 15-minute window, and the response carries `RateLimit` headers.

| Scope | Default limit | Configured by |
| --- | --- | --- |
| All of `/api` except `/health` | 300 requests | `RATE_LIMIT_API_MAX` |
| `POST /auth/register` | 20 requests | `RATE_LIMIT_AUTH_MAX` |
| `POST /auth/login` | 20 **failed** attempts (successful logins do not count) | `RATE_LIMIT_AUTH_MAX` |

A limited request gets `429` with `Too many requests. Please slow down and try again shortly.` (or `Too many authentication attempts. Please try again later.`).

### CORS

Browsers may call the API only from the origins in `CLIENT_ORIGIN`. Allowed methods are `GET`, `POST`, `PATCH`, `DELETE` and `OPTIONS`. Requests with no `Origin` header (such as `curl`) are not affected by CORS.

### Data types

- Ids are 24-character hexadecimal MongoDB ObjectIds.
- Dates are ISO 8601 strings. Input may be a date (`2026-12-15`) or a full timestamp with an offset (`2026-12-15T09:30:00+05:30`). A date is stored as midnight UTC.
- `status` is one of `Applied`, `Assessment`, `Interview`, `Offered`, `Rejected`.

---

## Health

### `GET /health`

No authentication, and not counted against the rate limit. Platforms use it to check the service.

```bash
curl http://localhost:5000/api/health
```

```json
{
  "status": "ok",
  "service": "interntrack-api",
  "database": "connected",
  "uptimeSeconds": 1767
}
```

If the database connection is not ready the status is **503** with `"status": "degraded"` and `"database": "disconnected"`.

---

## Authentication

### `POST /auth/register`

Create an account. The response signs the user in.

| Field | Rules |
| --- | --- |
| `name` | Required, 1 to 80 characters (trimmed). |
| `email` | Required, a valid address of at most 254 characters. Trimmed and lower-cased. |
| `password` | Required, 10 to 72 characters and at most 72 bytes. |

Unknown fields are rejected.

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Sam Rivera","email":"sam.rivera@example.test","password":"a-long-demo-password"}'
```

**201 Created**

```json
{
  "user": {
    "id": "6b2ac533f876b1ef2d1fe639",
    "name": "Sam Rivera",
    "email": "sam.rivera@example.test",
    "createdAt": "2026-12-22T18:45:07.438Z",
    "updatedAt": "2026-12-22T18:45:07.438Z"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5…"
}
```

**409 Conflict** (email already registered)

```json
{ "error": { "message": "An account with this email already exists." } }
```

**400 Bad Request** (invalid input)

```json
{
  "error": {
    "message": "Request validation failed.",
    "issues": [
      { "path": ["name"], "message": "Name is required." },
      { "path": ["email"], "message": "Invalid email address" },
      { "path": ["password"], "message": "Password must be at least 10 characters long." }
    ]
  }
}
```

### `POST /auth/login`

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"sam.rivera@example.test","password":"a-long-demo-password"}'
```

**200 OK** returns the same body as registration (`user` and `token`). The token is valid for `JWT_EXPIRES_IN` (default one day).

**401 Unauthorized**, for an unknown email **and** for a wrong password:

```json
{ "error": { "message": "Invalid email or password." } }
```

### `GET /auth/me`

Returns the signed-in user. The client calls this when the page loads to restore a session.

```bash
curl http://localhost:5000/api/auth/me -H "Authorization: Bearer $TOKEN"
```

```json
{
  "user": {
    "id": "6b2ac533f876b1ef2d1fe639",
    "name": "Sam Rivera",
    "email": "sam.rivera@example.test",
    "createdAt": "2026-12-22T18:45:07.438Z",
    "updatedAt": "2026-12-22T18:45:07.438Z"
  }
}
```

**401** with `A valid Bearer token is required.` if the header is missing or malformed, the token is expired or forged, or the user has been deleted.

---

## Applications

An application belongs to the user in the token. You cannot read or change anyone else's. All the examples below use the header `Authorization: Bearer $TOKEN`.

### The application object

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | string | Id of the application. |
| `userId` | string | Owner. Set by the server. |
| `companyName` | string | 1 to 160 characters. |
| `role` | string | 1 to 160 characters. |
| `status` | string | One of the five statuses. Default `Applied`. |
| `applicationDate` | string (date-time) | Default is the time of creation. |
| `jobUrl` | string | Empty, or an `http` or `https` URL of at most 2048 characters. |
| `jobDescription` | string | Up to 20,000 characters. |
| `notes` | string | Up to 10,000 characters. |
| `createdAt`, `updatedAt` | string (date-time) | Set by the server. |
| `__v` | number | Mongoose version key. Ignore it. |

### `POST /applications`

Only `companyName` and `role` are required. Unknown fields (including `userId`) are rejected.

```bash
curl -X POST http://localhost:5000/api/applications \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"companyName":"Northstar Labs","role":"Backend Developer Intern","status":"Applied","applicationDate":"2026-12-15","jobUrl":"https://careers.northstarlabs.example/backend-intern","notes":"Applied through the campus portal."}'
```

**201 Created**

```json
{
  "application": {
    "userId": "6b2ac533f876b1ef2d1fe639",
    "companyName": "Northstar Labs",
    "role": "Backend Developer Intern",
    "jobDescription": "",
    "status": "Applied",
    "applicationDate": "2026-12-15T00:00:00.000Z",
    "jobUrl": "https://careers.northstarlabs.example/backend-intern",
    "notes": "Applied through the campus portal.",
    "_id": "6b2ac535f876b1ef2d1fe63b",
    "createdAt": "2026-12-22T18:45:09.410Z",
    "updatedAt": "2026-12-22T18:45:09.410Z",
    "__v": 0
  }
}
```

**400 Bad Request.** A request with an empty company, an unknown status, a `javascript:` link and a forbidden `userId` field:

```json
{
  "error": {
    "message": "Request validation failed.",
    "issues": [
      { "path": ["companyName"], "message": "Company name is required." },
      { "path": ["status"], "message": "Invalid option: expected one of \"Applied\"|\"Assessment\"|\"Interview\"|\"Offered\"|\"Rejected\"" },
      { "path": ["jobUrl"], "message": "Job URL must be a valid HTTP or HTTPS URL." },
      { "path": [], "message": "Unrecognized key: \"userId\"" }
    ]
  }
}
```

### `GET /applications`

Lists the current user's applications. All query parameters are optional, and unknown parameters are rejected with 400.

| Parameter | Values | Default | Notes |
| --- | --- | --- | --- |
| `search` | text, up to 100 characters | none | Case-insensitive match on `companyName` or `role`. Characters like `.` and `(` are treated literally. |
| `status` | one of the five statuses | all | |
| `sortBy` | `applicationDate`, `companyName`, `updatedAt` | `applicationDate` | Sorting by company name ignores case. |
| `order` | `asc`, `desc` | `desc` | |
| `page` | integer 1 or more | `1` | |
| `limit` | integer 1 to 100 | `10` | |

```bash
curl "http://localhost:5000/api/applications?search=north&status=Interview&sortBy=companyName&order=asc&page=1&limit=5" \
  -H "Authorization: Bearer $TOKEN"
```

**200 OK**

```json
{
  "applications": [
    {
      "_id": "6b2ac535f876b1ef2d1fe63b",
      "userId": "6b2ac533f876b1ef2d1fe639",
      "companyName": "Northstar Labs",
      "role": "Backend Developer Intern",
      "jobDescription": "",
      "status": "Interview",
      "applicationDate": "2026-12-15T00:00:00.000Z",
      "jobUrl": "https://careers.northstarlabs.example/backend-intern",
      "notes": "Applied through the campus portal.",
      "createdAt": "2026-12-22T18:45:09.410Z",
      "updatedAt": "2026-12-22T18:45:09.428Z",
      "__v": 0
    }
  ],
  "pagination": { "totalRecords": 1, "totalPages": 1, "currentPage": 1, "limit": 5 }
}
```

A page past the end returns an empty `applications` array with the correct `totalRecords`. An out-of-range query is a 400, for example `limit=1000`:

```json
{
  "error": {
    "message": "Request validation failed.",
    "issues": [{ "path": ["limit"], "message": "Too big: expected number to be <=100" }]
  }
}
```

### `GET /applications/stats`

The dashboard numbers in one call: the total, a count for **every** status (zero when there are none) and the five most recent applications.

```json
{
  "totalApplications": 1,
  "statusCounts": { "Applied": 0, "Assessment": 0, "Interview": 1, "Offered": 0, "Rejected": 0 },
  "recentApplications": [
    { "_id": "6b2ac535f876b1ef2d1fe63b", "companyName": "Northstar Labs", "status": "Interview", "…": "full application object" }
  ]
}
```

### `GET /applications/:id`

**200** returns `{ "application": { … } }`.

**404** if the id does not exist or belongs to another user. The two cases are indistinguishable on purpose:

```json
{ "error": { "message": "Application not found." } }
```

**400** if the id is not a 24-character hexadecimal string:

```json
{
  "error": {
    "message": "Request validation failed.",
    "issues": [{ "path": [], "message": "Application ID must be a valid MongoDB ObjectId." }]
  }
}
```

### `PATCH /applications/:id`

Send only the fields to change. At least one is required. The same rules apply as on create, and Mongoose validators run on the update as well.

```bash
curl -X PATCH http://localhost:5000/api/applications/6b2ac535f876b1ef2d1fe63b \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"Interview"}'
```

**200** returns the updated application with a new `updatedAt`.

**400** for an empty body:

```json
{
  "error": {
    "message": "Request validation failed.",
    "issues": [{ "path": [], "message": "At least one application field must be provided." }]
  }
}
```

**404** if the application is not found.

### `DELETE /applications/:id`

**200**

```json
{ "message": "Application deleted.", "deletedId": "6b2ac535f876b1ef2d1fe63b" }
```

Deleting it again returns **404** `Application not found.` There is no undo.

---

## Other responses

| Situation | Response |
| --- | --- |
| Invalid JSON body | `400` `{ "error": { "message": "Request body must contain valid JSON." } }` |
| Unknown route | `404` `{ "error": { "message": "Route not found: GET /api/nothing-here" } }` |
| Missing, invalid or expired token on a protected route | `401` `{ "error": { "message": "A valid Bearer token is required." } }` |

## Trying it with a script

```bash
API=http://localhost:5000/api

TOKEN=$(curl -s -X POST $API/auth/register -H "Content-Type: application/json" \
  -d '{"name":"Sam Rivera","email":"sam@example.test","password":"a-long-demo-password"}' \
  | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')

curl -s -X POST $API/applications -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"companyName":"Acme","role":"Intern"}'
curl -s "$API/applications?search=acme" -H "Authorization: Bearer $TOKEN"
```

Run this against a development or test database, not against data you want to keep.

## How this is tested

Each endpoint, each error case above and the ownership rule are covered by integration tests that run against a real MongoDB server (`server/tests/integration/`). See [TESTING_REPORT.md](TESTING_REPORT.md).
