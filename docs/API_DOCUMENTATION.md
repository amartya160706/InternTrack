# InternTrack API Documentation

A comprehensive reference for the InternTrack REST API, covering endpoints, authentication, request parameters, validation rules, response formats, error handling and usage examples.

The API is built using **Node.js, Express.js and MongoDB**. Unless marked otherwise, the example responses were captured from a running application with a disposable database and fictional data. Examples marked **Shortened** omit part of the real response, and examples marked **Illustrative** show the correct structure with sample values. IDs and timestamps will differ between environments.

## Table of Contents

1. [Overview](#1-overview)
2. [Endpoint Summary](#2-endpoint-summary)
3. [API Conventions](#3-api-conventions)
4. [Health Check](#4-health-check)
5. [Authentication](#5-authentication)
6. [Application Management](#6-application-management)
7. [Other Responses and Errors](#7-other-responses-and-errors)
8. [Trying the API](#8-trying-the-api)
9. [Testing](#9-testing)

---

## 1. Overview

### Base URL

| Environment | Base URL |
|---|---|
| Local development | `http://localhost:5000/api` |
| Planned deployment | `https://<your-render-service>.onrender.com/api` |

The deployment URL is a placeholder. The application has not been deployed.

### API characteristics

- **Architecture:** REST API
- **Backend:** Node.js and Express.js
- **Database:** MongoDB with Mongoose
- **Data format:** JSON
- **Authentication:** JWT Bearer tokens
- **Content type:** `application/json`

### Authentication requirements

The following endpoints require a valid JWT access token:

- All `/applications` endpoints.
- `GET /auth/me`.

Include the token in the request header:

`Authorization: Bearer <token>`

Tokens are returned after successful registration or login.

For more information about authentication and ownership enforcement, see [Architecture – Authentication and Ownership](ARCHITECTURE.md#7-authentication-and-ownership).

## 2. Endpoint Summary

| Method | Endpoint | Authentication | Description | Success |
|---|---|---|---|---|
| GET | `/health` | Not required | Checks API and database availability | 200 |
| POST | `/auth/register` | Not required | Registers a new user | 201 |
| POST | `/auth/login` | Not required | Authenticates a user | 200 |
| GET | `/auth/me` | Required | Retrieves the authenticated user | 200 |
| POST | `/applications` | Required | Creates an application | 201 |
| GET | `/applications` | Required | Lists and filters applications | 200 |
| GET | `/applications/stats` | Required | Retrieves dashboard statistics | 200 |
| GET | `/applications/:id` | Required | Retrieves an application | 200 |
| PATCH | `/applications/:id` | Required | Updates an application | 200 |
| DELETE | `/applications/:id` | Required | Deletes an application | 200 |

---

## 3. API Conventions

### 3.1 Request and response format

Requests and responses use JSON.

For requests containing a body, specify:

`Content-Type: application/json`

### 3.2 Error response format

API errors use a consistent response structure (**Illustrative**):

```json
{
  "error": {
    "message": "Human-readable error message."
  }
}
```

Validation failures also include an `issues` array containing information about individual validation errors.

Example:

```json
{
  "error": {
    "message": "Request validation failed.",
    "issues": [
      {
        "path": ["email"],
        "message": "Invalid email address"
      }
    ]
  }
}
```

The `path` identifies the field associated with the validation error. An empty path indicates an error relating to the request body as a whole.

### 3.3 HTTP status codes

| Status | Meaning |
|---|---|
| 200 | Request completed successfully. |
| 201 | Resource created successfully. |
| 400 | Invalid request, malformed JSON, invalid ID, unknown field or invalid query parameter. |
| 401 | Missing or invalid authentication, incorrect credentials or deleted user account. |
| 404 | Requested resource does not exist or belongs to another user. |
| 409 | Account already exists with the supplied email address. |
| 413 | Request body exceeds the configured 1 MB limit. |
| 429 | Rate limit exceeded. |
| 500 | Unexpected server error. Details are recorded in server logs. |
| 503 | Database connection unavailable on the health endpoint. |

Unexpected server errors return a generic message rather than exposing internal error details.

### 3.4 Rate limiting

The API applies rate limits per IP address within a 15-minute window. Responses include `RateLimit` headers.

| Scope | Default limit | Environment variable |
|---|---:|---|
| API requests, excluding `/health` | 300 requests | `RATE_LIMIT_API_MAX` |
| Registration requests | 20 requests | `RATE_LIMIT_AUTH_MAX` |
| Failed login attempts | 20 attempts | `RATE_LIMIT_AUTH_MAX` |

Successful login attempts do not count towards the failed-login limit.

A rate-limited request returns HTTP `429 Too Many Requests`.

Possible response messages include:

- `Too many requests. Please slow down and try again shortly.`
- `Too many authentication attempts. Please try again later.`

### 3.5 Cross-Origin Resource Sharing (CORS)

Browser requests are permitted only from origins configured through the `CLIENT_ORIGIN` environment variable. The server normalises each configured address, so a trailing slash is tolerated.

Allowed HTTP methods:

- GET
- POST
- PATCH
- DELETE
- OPTIONS

Requests without an `Origin` header, such as standard command-line `curl` requests, are not restricted by browser CORS rules.

### 3.6 Data types and conventions

**MongoDB identifiers**

- IDs use MongoDB ObjectIds.
- A valid ObjectId is represented as a 24-character hexadecimal string.

**Dates**

Dates are accepted as ISO 8601 strings.

Supported examples:

- Calendar date: `2026-12-15`
- Timestamp with timezone offset: `2026-12-15T09:30:00+05:30`

Calendar dates are stored at midnight UTC. Timestamps with timezone offsets are converted to UTC. Timestamps without an explicit timezone offset are rejected.

**Application statuses**

The permitted application statuses are:

- `Applied`
- `Assessment`
- `Interview`
- `Offered`
- `Rejected`

---

## 4. Health Check

### `GET /health`

Checks whether the API is running and whether its database connection is available.

This endpoint:

- Does not require authentication.
- Is excluded from API rate limiting.
- Can be used by monitoring systems and hosting platforms.

**Request**

```bash
curl http://localhost:5000/api/health
```

**200 OK**

```json
{
  "status": "ok",
  "service": "interntrack-api",
  "database": "connected",
  "uptimeSeconds": 1767
}
```

**503 Service Unavailable**

If the database connection is lost after the API has started, the endpoint returns a degraded response (**Illustrative** uptime value):

```json
{
  "status": "degraded",
  "service": "interntrack-api",
  "database": "disconnected",
  "uptimeSeconds": 1802
}
```

**Startup behaviour:** The API does not start successfully if it cannot establish its required database connection during startup. The `503` health response applies when a running API subsequently loses database connectivity.

---

## 5. Authentication

InternTrack uses JWT-based authentication to identify users and protect private application data.

### 5.1 Register a user

**Endpoint:** `POST /auth/register`

Creates a new account and returns the authenticated user and access token.

#### Request fields

| Field | Required | Validation |
|---|---|---|
| `name` | Yes | 1–80 characters; trimmed. |
| `email` | Yes | Valid email address; maximum 254 characters; trimmed and lower-cased. |
| `password` | Yes | 10–72 characters and no more than 72 bytes. |

Unknown fields are rejected.

**Example request**

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sam Rivera",
    "email": "sam.rivera@example.test",
    "password": "a-long-demo-password"
  }'
```

**201 Created** (**Shortened**: the token is cut off)

```json
{
  "user": {
    "id": "6b2ac533f876b1ef2d1fe639",
    "name": "Sam Rivera",
    "email": "sam.rivera@example.test",
    "createdAt": "2026-12-22T18:45:07.438Z",
    "updatedAt": "2026-12-22T18:45:07.438Z"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**409 Conflict**

Returned when an account already exists with the supplied email address.

```json
{
  "error": {
    "message": "An account with this email already exists."
  }
}
```

**400 Bad Request**

Returned when the supplied registration details fail validation.

```json
{
  "error": {
    "message": "Request validation failed.",
    "issues": [
      {
        "path": ["name"],
        "message": "Name is required."
      },
      {
        "path": ["email"],
        "message": "Invalid email address"
      },
      {
        "path": ["password"],
        "message": "Password must be at least 10 characters long."
      }
    ]
  }
}
```

### 5.2 Login

**Endpoint:** `POST /auth/login`

Authenticates an existing user.

#### Request fields

| Field | Required | Validation |
|---|---|---|
| `email` | Yes | Valid email address; maximum 254 characters; trimmed and lower-cased. |
| `password` | Yes | Must not be empty. |

Unknown fields are rejected.

**Request**

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "sam.rivera@example.test",
    "password": "a-long-demo-password"
  }'
```

**200 OK**

Returns the same response structure as registration, containing the user information and JWT access token.

The token validity period is controlled by `JWT_EXPIRES_IN`. Its default value is one day.

**401 Unauthorized**

Returned for an unknown email address or an incorrect password.

```json
{
  "error": {
    "message": "Invalid email or password."
  }
}
```

The same error response is used for both cases.

**400 Bad Request**

Returned when `email` or `password` is missing or invalid, or when an unknown field is sent.

```json
{
  "error": {
    "message": "Request validation failed.",
    "issues": [
      {
        "path": ["email"],
        "message": "Invalid email address"
      },
      {
        "path": ["password"],
        "message": "Password is required."
      }
    ]
  }
}
```

**429 Too Many Requests**

Returned after 20 failed attempts from one IP address within 15 minutes, by default. See [Rate limiting](#34-rate-limiting).

```json
{
  "error": {
    "message": "Too many authentication attempts. Please try again later."
  }
}
```

### 5.3 Retrieve the authenticated user

**Endpoint:** `GET /auth/me`

Returns information about the currently authenticated user.

The frontend calls this endpoint when the application loads to restore the user's authenticated session.

**Request**

```bash
curl http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

**200 OK**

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

**401 Unauthorized**

Returned when:

- The Authorization header is missing.
- The Bearer token is malformed.
- The token is expired or invalid.
- The user associated with the token no longer exists.

Example:

```json
{
  "error": {
    "message": "A valid Bearer token is required."
  }
}
```

---

## 6. Application Management

All application endpoints require a valid JWT access token.

Every application is associated with the user identified by the verified token. The server determines the owner from the authenticated identity rather than accepting a `userId` supplied by the client.

Users cannot retrieve, update or delete another user's application records.

### 6.1 Application object

The application resource contains the following fields:

| Field | Type | Description |
|---|---|---|
| `_id` | String | MongoDB application identifier. |
| `userId` | String | Application owner, assigned by the server. |
| `companyName` | String | Company name, 1–160 characters. |
| `role` | String | Job role, 1–160 characters. |
| `status` | String | One of the five supported statuses. Defaults to `Applied`. |
| `applicationDate` | Date-time string | Application date; defaults to creation time. |
| `jobUrl` | String | Empty or a valid HTTP/HTTPS URL, maximum 2048 characters. |
| `jobDescription` | String | Optional description, maximum 20,000 characters. |
| `notes` | String | Optional notes, maximum 10,000 characters. |
| `createdAt` | Date-time string | Creation timestamp generated by the server. |
| `updatedAt` | Date-time string | Last update timestamp generated by the server. |
| `__v` | Number | Mongoose version key. |

### 6.2 Create an application

**Endpoint:** `POST /applications`

Creates a new internship application for the authenticated user.

Only `companyName` and `role` are required.

Unknown fields are rejected, including `userId`.

**Request**

```bash
curl -X POST http://localhost:5000/api/applications \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "companyName": "Northstar Labs",
    "role": "Backend Developer Intern",
    "status": "Applied",
    "applicationDate": "2026-12-15",
    "jobUrl": "https://careers.northstarlabs.example/backend-intern",
    "notes": "Applied through the campus portal."
  }'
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

**400 Bad Request**

Returned when request data fails validation.

For example, an empty company name, unsupported status, invalid URL or forbidden `userId` field:

```json
{
  "error": {
    "message": "Request validation failed.",
    "issues": [
      {
        "path": ["companyName"],
        "message": "Company name is required."
      },
      {
        "path": ["status"],
        "message": "Invalid option: expected one of \"Applied\"|\"Assessment\"|\"Interview\"|\"Offered\"|\"Rejected\""
      },
      {
        "path": ["jobUrl"],
        "message": "Job URL must be a valid HTTP or HTTPS URL."
      },
      {
        "path": [],
        "message": "Unrecognized key: \"userId\""
      }
    ]
  }
}
```

### 6.3 List applications

**Endpoint:** `GET /applications`

Retrieves applications belonging to the authenticated user.

The endpoint supports searching, status filtering, sorting and pagination.

All query parameters are optional. Unknown query parameters are rejected.

#### Query parameters

| Parameter | Accepted values | Default | Description |
|---|---|---|---|
| `search` | Text, up to 100 characters | None | Case-insensitive search in company name and role. |
| `status` | Supported application status | All | Filters by application status. |
| `sortBy` | `applicationDate`, `companyName`, `updatedAt` | `applicationDate` | Selects the sorting field. |
| `order` | `asc`, `desc` | `desc` | Sorting direction. |
| `page` | Integer from 1 to 1,000,000 | `1` | Requested page. |
| `limit` | Integer from 1 to 100 | `10` | Number of records per page. |

Search characters such as `.` and `(` are treated literally. Company-name sorting is case-insensitive.

**Example request**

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
  "pagination": {
    "totalRecords": 1,
    "totalPages": 1,
    "currentPage": 1,
    "limit": 5
  }
}
```

If the requested page is beyond the available records, the API returns an empty `applications` array while retaining the correct total record count.

**400 Bad Request**

For example, a `limit` greater than 100:

```json
{
  "error": {
    "message": "Request validation failed.",
    "issues": [
      {
        "path": ["limit"],
        "message": "Too big: expected number to be <=100"
      }
    ]
  }
}
```

### 6.4 Retrieve dashboard statistics

**Endpoint:** `GET /applications/stats`

Returns the summary information used by the dashboard.

The response includes:

- Total number of applications.
- Application counts for every supported status, including statuses with zero records.
- The five most recent applications.

**200 OK**

**Shortened:** the application object is cut for readability. The actual response contains every field of the application object for each entry in `recentApplications`.

```json
{
  "totalApplications": 1,
  "statusCounts": {
    "Applied": 0,
    "Assessment": 0,
    "Interview": 1,
    "Offered": 0,
    "Rejected": 0
  },
  "recentApplications": [
    {
      "_id": "6b2ac535f876b1ef2d1fe63b",
      "companyName": "Northstar Labs",
      "status": "Interview",
      "remaining fields": "omitted here"
    }
  ]
}
```

### 6.5 Retrieve an application

**Endpoint:** `GET /applications/:id`

Retrieves an individual application using its MongoDB ObjectId.

**Request**

```bash
curl http://localhost:5000/api/applications/6b2ac535f876b1ef2d1fe63b \
  -H "Authorization: Bearer $TOKEN"
```

**200 OK**

Returns the requested application:

```json
{
  "application": {
    "_id": "6b2ac535f876b1ef2d1fe63b",
    "companyName": "Northstar Labs",
    "role": "Backend Developer Intern",
    "status": "Interview"
  }
}
```

**Shortened:** the actual response contains every field of the [application object](#61-application-object).

**404 Not Found**

Returned when the application does not exist or belongs to another user.

```json
{
  "error": {
    "message": "Application not found."
  }
}
```

Both cases intentionally produce the same response.

**400 Bad Request**

Returned when the supplied ID is not a valid 24-character hexadecimal MongoDB ObjectId.

```json
{
  "error": {
    "message": "Request validation failed.",
    "issues": [
      {
        "path": [],
        "message": "Application ID must be a valid MongoDB ObjectId."
      }
    ]
  }
}
```

### 6.6 Update an application

**Endpoint:** `PATCH /applications/:id`

Updates selected fields of an existing application.

Only the fields that need to change should be included in the request body. At least one application field must be provided.

The same validation rules used during creation apply to updates. Mongoose validators also run during the update operation.

**Request**

```bash
curl -X PATCH http://localhost:5000/api/applications/6b2ac535f876b1ef2d1fe63b \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "Interview"
  }'
```

**200 OK**

Returns the updated application object with a refreshed `updatedAt` timestamp.

**400 Bad Request**

An empty update body is rejected:

```json
{
  "error": {
    "message": "Request validation failed.",
    "issues": [
      {
        "path": [],
        "message": "At least one application field must be provided."
      }
    ]
  }
}
```

**404 Not Found**

Returned when the application does not exist or is not accessible to the authenticated user.

### 6.7 Delete an application

**Endpoint:** `DELETE /applications/:id`

Permanently deletes the specified application belonging to the authenticated user.

**Request**

```bash
curl -X DELETE http://localhost:5000/api/applications/6b2ac535f876b1ef2d1fe63b \
  -H "Authorization: Bearer $TOKEN"
```

**200 OK**

```json
{
  "message": "Application deleted.",
  "deletedId": "6b2ac535f876b1ef2d1fe63b"
}
```

Attempting to delete the same application again returns `404 Not Found`.

There is no undo operation.

---

## 7. Other Responses and Errors

The following responses cover common situations outside the main endpoint examples.

| Situation | HTTP status | Description |
|---|---:|---|
| Invalid JSON body | 400 | Request body must contain valid JSON. |
| Unknown route | 404 | Requested API route does not exist. |
| Missing authentication | 401 | Valid Bearer token required. |
| Invalid or expired token | 401 | Token cannot be authenticated. |
| Deleted user account | 401 | Associated account no longer exists. |
| Rate limit exceeded | 429 | Request limit has been reached. |
| Database unavailable after startup | 503 | Health endpoint reports degraded status. |
| Database failure on other endpoints | 500 | Generic message without internal details. |

**Invalid JSON example**

```json
{
  "error": {
    "message": "Request body must contain valid JSON."
  }
}
```

**Unknown route example**

```json
{
  "error": {
    "message": "Route not found: GET /api/nothing-here"
  }
}
```

**Missing or invalid authentication example**

```json
{
  "error": {
    "message": "A valid Bearer token is required."
  }
}
```

---

## 8. Trying the API

The following example demonstrates registration, application creation and application listing using `curl`.

### Prerequisites

- Node.js installed.
- InternTrack backend running locally.
- Access to a development or disposable test database.
- `curl` available in the terminal.

### Example script

```bash
API=http://localhost:5000/api

TOKEN=$(curl -s -X POST "$API/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sam Rivera",
    "email": "sam@example.test",
    "password": "a-long-demo-password"
  }' \
  | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')

curl -s -X POST "$API/applications" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "companyName": "Acme",
    "role": "Intern"
  }'

curl -s "$API/applications?search=acme" \
  -H "Authorization: Bearer $TOKEN"
```

### Important

Run this example against a development or test database only. Registration and application creation write records to the connected database.

The example is intended for a fresh test database. Running it again against the same database will attempt to register an email address that already exists.

---

## 9. Testing

The InternTrack backend and frontend include automated tests covering application functionality, API behaviour, validation and error handling.

### Backend integration tests

The integration tests in `server/tests/integration/` exercise:

- API endpoints.
- Request validation.
- Authentication and user ownership.
- Database operations.

They use a real MongoDB server provided through `mongodb-memory-server`, separately from the development database.

Additional error-handling scenarios are covered by backend unit tests.

### Reported test results

The reported test run on 23 December 2026 produced the following results:

| Test suite | Passed |
|---|---:|
| Backend unit tests | 62 |
| Backend integration tests | 75 |
| Frontend tests | 208 |
| **Total** | **345** |

For the commands required to run the test suites, refer to the [README testing section](../README.md#testing).

### Testing limitations

Passing automated tests does not guarantee that every possible application scenario is covered or that the application is free from defects. Additional testing may be required when functionality, dependencies or the deployment environment change.

---

## Conclusion

This document provides a practical reference for interacting with the InternTrack REST API. It describes the available endpoints, authentication requirements, application-management operations, validation behaviour, response formats and testing approach.

The API is intended to support the InternTrack frontend while enforcing authenticated access and user-specific application ownership.
