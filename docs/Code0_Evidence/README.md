# Code0 Usage and Development Review

## 1. Overview

I used **Code0 (CodeZero), the VS Code extension provided by Frigga Cloud Labs**, as a conceptual learning, logical reasoning and development-support assistant while working on InternTrack, my MERN stack application.

My primary purpose was to understand the reasoning behind different implementation approaches, explore alternative solutions, identify potential edge cases and learn how existing functionality could be made more efficient and robust.

I used Code0 to discuss the application's architecture, authentication, validation, React behaviour, database queries, performance and testing approaches.

**Code0 was used for conceptual guidance and technical reasoning, not for implementing application features or modifying the source code.** The application code was written with other AI tools, as disclosed in [AI_USAGE.md](../AI_USAGE.md). The documented review took place after the main functionality had been built.

The documented review consists of 25 questions across five development activities, captured in 20 original screenshots from one conversation. Three earlier Code0 conversations are also summarised in Section 7.

### Activities covered

| Activity | Area | Questions |
|---|---|---:|
| 1 | Authentication, authorisation and user data ownership | 4 |
| 2 | Validation, API responses and error handling | 6 |
| 3 | React forms, state management and asynchronous behaviour | 7 |
| 4 | MongoDB queries, pagination and performance | 4 |
| 5 | Testing, debugging and data changes | 4 |
| **Total** | | **25** |

The five activities are a retrospective grouping of the questions. The original conversation explored these topics in a continuous sequence.

## 2. Purpose of Using Code0

InternTrack involves several connected components, including a React frontend, an Express backend, JWT authentication, validation layers and MongoDB.

I used Code0 to develop a deeper conceptual understanding of how these components interact and to consider different ways of approaching common development problems.

The main objectives were to:

- Understand the logic behind the existing application architecture.
- Explore alternatives to the existing implementation and their trade-offs.
- Understand authentication, authorisation and user-specific data ownership.
- Examine validation responsibilities across the frontend, backend and database.
- Explore ways to handle asynchronous requests, repeated submissions and failed operations.
- Understand database indexing, query execution, sorting and pagination.
- Identify potential performance improvements and technical limitations.
- Discuss testing strategies, debugging approaches and edge cases.
- Improve my ability to explain technical decisions and their trade-offs.

The emphasis was on understanding *why* an approach is used, what alternatives exist and what consequences those alternatives may have.

## 3. Development Activities Using Code0

Each activity states the question, how Code0 helped, what was verified independently of Code0, and the outcome. The verification compared Code0's answers with the source code, the automated tests and measurements. Claude Code carried out these checks on my instructions. The automated tests can be repeated with `npm test`.

### Activity 1 — Authentication, Authorisation and User Data Ownership

**Objective**

Understand how user identity is established, how protected API requests work and how the application prevents users from accessing records belonging to other accounts.

**Questions explored**

| No. | Question, summarised | Evidence |
|---:|---|---|
| 1 | Should the frontend send `userId`, or should the backend derive it from the JWT? | [1](Screenshot%20from%202026-12-23%2004-16-00.png), [2](Screenshot%20from%202026-12-23%2004-16-13.png) |
| 4 | What is the difference between `findByIdAndUpdate` and `findOneAndUpdate` with a user ID? How is another user's record protected if its ObjectId is known? | [5](Screenshot%20from%202026-12-23%2004-16-53.png), [6](Screenshot%20from%202026-12-23%2004-17-02.png) |
| 16 | What should happen when a JWT expires during use, particularly when several requests return `401` together? | [14](Screenshot%20from%202026-12-23%2004-18-37.png) |
| 17 | What must be verified in a JWT beyond decoding it? What happens if the signing secret is weak or exposed? | [14](Screenshot%20from%202026-12-23%2004-18-37.png), [15](Screenshot%20from%202026-12-23%2004-18-49.png) |

**Concepts and approaches explored**

- Deriving the authenticated user's identity from the verified JWT instead of trusting a `userId` supplied by the frontend.
- Using both the application ID and authenticated user ID in database queries to enforce ownership.
- Understanding why knowing a MongoDB ObjectId does not grant access to the corresponding record.
- Returning the same `404` response for a missing record and a record belonging to another user to avoid exposing its existence.
- Understanding JWT signature verification, expiry, permitted algorithms such as `HS256`, user ID validation and checking whether the associated user still exists.
- Exploring how Axios interceptors and authentication context can handle expired sessions and multiple simultaneous `401` responses.

**What was independently verified**

Deriving the user from the token and matching the owner in every query were confirmed in `requireAuth.js` and `application.service.js`. Integration tests confirm that invalid, expired and deleted-user tokens receive `401`, that a submitted `userId` is refused with `400`, and that another user's record can be neither read, changed nor deleted (`404`).

**Outcome and learning**

This activity strengthened my understanding of authentication as more than simply logging in or hiding protected pages.

It helped me understand the importance of enforcing ownership at the backend and considering security at every stage of an authenticated request.

**Final result:** The existing design was confirmed and kept.

**Implementation:** No application code was generated or modified by Code0.

---

### Activity 2 — Validation, API Responses and Error Handling

**Objective**

Explore how validation should be organised across application layers and how different types of errors should be handled consistently.

**Questions explored**

| No. | Question, summarised | Evidence |
|---:|---|---|
| 2 | If the frontend validates forms with Zod, must the backend validate the same fields? How can duplicated rules be managed? | [2](Screenshot%20from%202026-12-23%2004-16-13.png), [3](Screenshot%20from%202026-12-23%2004-16-26.png) |
| 3 | How can validation errors, expired JWTs, server errors and network problems be distinguished in Axios? | [3](Screenshot%20from%202026-12-23%2004-16-26.png), [4](Screenshot%20from%202026-12-23%2004-16-38.png), [5](Screenshot%20from%202026-12-23%2004-16-53.png) |
| 8 | How can API validation issues be mapped to React Hook Form fields? | [8](Screenshot%20from%202026-12-23%2004-17-27.png), [9](Screenshot%20from%202026-12-23%2004-17-47.png) |
| 9 | How should earlier server errors be cleared when a user corrects a field? | [9](Screenshot%20from%202026-12-23%2004-17-47.png), [10](Screenshot%20from%202026-12-23%2004-18-00.png) |
| 20 | What is the difference between an omitted field, an empty string and `null` in a `PATCH` request? | [17](Screenshot%20from%202026-12-23%2004-19-04.png) |
| 21 | Why validate with both Zod and Mongoose? Can invalid data bypass the API? | [17](Screenshot%20from%202026-12-23%2004-19-04.png), [18](Screenshot%20from%202026-12-23%2004-19-14.png) |

**Concepts and approaches explored**

- Using frontend validation for immediate user feedback while retaining independent backend validation as the actual API security boundary.
- Dividing validation responsibilities between Zod schemas, Mongoose models and database constraints.
- Understanding why direct API requests and scripts can bypass frontend validation.
- Distinguishing omitted fields, empty strings and `null` in partial update requests.
- Exploring how API validation issues can be mapped to individual React Hook Form fields using `setError`.
- Considering how field-level errors can be cleared when users correct their input.
- Understanding the difference between validation errors, authentication errors, server errors and network failures.

**What was independently verified**

The frontend schemas, API schemas, error handler and Mongoose models were compared with the answers. Tests confirm that a partial update leaves other fields unchanged, that an empty string clears an optional field, and that `null` is refused. The code also confirms the limitation that API issues are not shown beside individual fields.

**Outcome and learning**

This activity helped me understand why validation is necessary at multiple layers and why each layer has a different responsibility.

It also introduced alternative ways to improve form feedback, make error handling clearer and prevent invalid or incomplete data from reaching the database.

**Final result:** The layered validation was confirmed and kept. The general error message is documented as a known limitation.

**Implementation:** No application code was generated or modified by Code0.

---

### Activity 3 — React Forms, State Management and Asynchronous Behaviour

**Objective**

Explore how the frontend handles repeated submissions, overlapping requests, failed operations and situations where the server response is delayed or lost.

**Questions explored**

| No. | Question, summarised | Evidence |
|---:|---|---|
| 6 | Why might the list or dashboard show old data after an edit? Should data be refetched or updated optimistically? | [6](Screenshot%20from%202026-12-23%2004-17-02.png), [7](Screenshot%20from%202026-12-23%2004-17-16.png) |
| 10 | Can repeated submit-button clicks create duplicate records? What are the roles of disabled buttons, `isSubmitting` and idempotency? | [10](Screenshot%20from%202026-12-23%2004-18-00.png) |
| 11 | How can rapid clicks and overlapping `POST` requests be tested? | [10](Screenshot%20from%202026-12-23%2004-18-00.png), [11](Screenshot%20from%202026-12-23%2004-18-09.png) |
| 12 | Can an older filter response overwrite a newer one? How do `AbortController` and stale-response checks help? | [11](Screenshot%20from%202026-12-23%2004-18-09.png), [12](Screenshot%20from%202026-12-23%2004-18-20.png) |
| 15 | How can the list, dashboard and details page remain consistent after a deletion? | [13](Screenshot%20from%202026-12-23%2004-18-29.png), [14](Screenshot%20from%202026-12-23%2004-18-37.png) |
| 19 | What happens if an update succeeds but its response is lost? How do retries of `PUT`, `PATCH` and `POST` differ? | [16](Screenshot%20from%202026-12-23%2004-18-58.png), [17](Screenshot%20from%202026-12-23%2004-19-04.png) |
| 25 | How can a failed `PATCH` request preserve the user's other form changes? | [20](Screenshot%20from%202026-12-23%2004-19-36.png) |

**Concepts and approaches explored**

- Comparing refetching data with optimistic UI updates after an edit.
- Understanding how disabling a submit button and using `isSubmitting` can reduce accidental duplicate submissions.
- Exploring idempotency keys as a stronger backend-level approach to duplicate prevention.
- Understanding how `AbortController` can cancel outdated requests and how stale-response checks can provide additional protection.
- Comparing different approaches to keeping dashboard, list and detail views consistent after a deletion.
- Understanding the uncertainty created when a request times out after the server may already have completed the operation.
- Exploring the differences between retrying `POST`, `PUT` and `PATCH` operations.
- Considering how form state can be preserved when an API request fails.

**What was independently verified**

The answers were compared with the form, the list page and its `AbortController`. An ordinary double click created one record, because the button is disabled while saving. Two simultaneous requests sent to the API created two records, which confirms the gap that Code0 described.

**Outcome and learning**

This activity highlighted the importance of handling asynchronous behaviour carefully.

It helped distinguish frontend protections from backend guarantees and introduced possible improvements such as idempotency, concurrency control and more robust request handling.

The current application has known limitations involving duplicate submissions, concurrent edits and stale responses. These are documented in the project's [Known Limitations](../../README.md#known-limitations) section.

**Final result:** Three gaps were confirmed and documented: duplicate records, overwritten parallel edits, and no second check for outdated responses.

**Implementation:** No application code was generated or modified by Code0.

---

### Activity 4 — MongoDB Queries, Pagination and Performance

**Objective**

Understand how application records are filtered, sorted, counted and paginated, and explore how database indexes influence query efficiency.

**Questions explored**

| No. | Question, summarised | Evidence |
|---:|---|---|
| 5 | Why might the dashboard total differ from the sum of the status counts, and how can this be investigated? | [6](Screenshot%20from%202026-12-23%2004-17-02.png) |
| 13 | Should the page reset to 1 when search, filters or sorting change? | [12](Screenshot%20from%202026-12-23%2004-18-20.png) |
| 14 | What are the trade-offs between `skip`/`limit` and cursor-based pagination, and how do indexes affect them? | [12](Screenshot%20from%202026-12-23%2004-18-20.png), [13](Screenshot%20from%202026-12-23%2004-18-29.png) |
| 18 | Why does compound-index field order matter? Can too many indexes affect performance, and how is `explain` used? | [15](Screenshot%20from%202026-12-23%2004-18-49.png), [16](Screenshot%20from%202026-12-23%2004-18-58.png) |

**Concepts and approaches explored**

- Understanding how aggregation results can differ when records contain missing or unsupported status values.
- Keeping search, filter, sorting and pagination state synchronised with URL parameters.
- Comparing offset-based pagination using `skip`/`limit` with cursor-based pagination.
- Understanding how compound-index field order influences query execution.
- Exploring the storage and write-performance costs of maintaining additional indexes.
- Understanding why ordinary indexes do not necessarily improve case-insensitive substring searches.
- Using MongoDB `explain` execution statistics to examine index usage, documents examined and in-memory sorting.

**What was independently verified**

The list and dashboard queries were measured with `explain("executionStats")` on 10,000 test records in a local MongoDB server. The existing index limits the search to one user's 1,000 records, but MongoDB still sorts them in memory. A trial index with a matching collation read only 10 records.

**Outcome and learning**

This activity helped me understand that database performance should be evaluated using actual query behaviour rather than assumptions about indexes.

It also provided a better understanding of the trade-offs between implementation simplicity and scalability.

The existing index and its measured performance are discussed in the project's [Architecture Documentation](../ARCHITECTURE.md#93-indexing-and-query-performance).

**Final result:** An incorrect statement about the index in the project's documentation was corrected. The index was kept, because the expected list per user is small.

**Implementation:** No application code was generated or modified by Code0.

---

### Activity 5 — Testing, Debugging and Data Changes

**Objective**

Explore testing strategies, investigate test-isolation problems and understand how new database fields can be introduced without damaging existing records.

**Questions explored**

| No. | Question, summarised | Evidence |
|---:|---|---|
| 7 | Why can tests pass individually but fail when the complete suite runs? How can a failing test be isolated? | [7](Screenshot%20from%202026-12-23%2004-17-16.png), [8](Screenshot%20from%202026-12-23%2004-17-27.png) |
| 22 | How can a field such as `employmentType` be introduced consistently across the application? | [18](Screenshot%20from%202026-12-23%2004-19-14.png) |
| 23 | How should older records without a newly introduced field be handled? | [18](Screenshot%20from%202026-12-23%2004-19-14.png), [19](Screenshot%20from%202026-12-23%2004-19-29.png) |
| 24 | How can modified fields be sent selectively, while distinguishing cleared, changed and untouched fields? | [19](Screenshot%20from%202026-12-23%2004-19-29.png), [20](Screenshot%20from%202026-12-23%2004-19-36.png) |

**Concepts and approaches explored**

- Understanding how shared database state, unfinished asynchronous operations, mocks and browser storage can cause tests to behave differently when run individually or as a complete suite.
- Exploring ways to isolate failing tests and identify dependencies between test cases.
- Understanding the impact of adding a new field across the database model, API schemas, frontend forms, tests and documentation.
- Considering backward compatibility when older database records do not contain a newly introduced field.
- Exploring a gradual schema-change approach in which a field is introduced as optional before being made mandatory.
- Understanding the difference between sending all form fields and sending only modified fields.
- Exploring React Hook Form's `dirtyFields` as a way to construct selective update requests.

The `employmentType` field was a hypothetical example discussed during the conversation. It is not part of the current InternTrack implementation.

**What was independently verified**

The test setup was inspected: each integration test file starts its own temporary database. The code confirms that the edit form sends every field, as Code0 noticed. The commands that Code0 suggested for running a single test did **not** work as described: they ran the complete test file.

**Outcome and learning**

This activity provided a clearer approach to debugging test-isolation issues and planning future schema changes.

It also reinforced the importance of checking whether suggested commands and techniques work as expected rather than relying on an explanation alone.

**Final result:** The plan for new fields and the edit-form limitation were recorded. No field was added.

**Implementation:** No application code was generated or modified by Code0.

## 4. Overall Contribution of Code0

Code0 supported the development process by providing conceptual explanations, discussing alternative approaches and helping explore the reasoning behind technical decisions.

Its contribution covered the following areas:

| Area | Contribution |
|---|---|
| Architecture | Helped explore responsibilities and interactions between frontend, backend and database layers. |
| Security | Discussed JWT verification, user ownership and protected API requests. |
| Validation | Explained validation at different layers and alternative error-handling approaches. |
| Efficiency | Discussed query optimisation, pagination, indexing and asynchronous request handling. |
| Reliability | Explored duplicate submissions, concurrent updates and failure scenarios. |
| Testing | Discussed test isolation, debugging approaches and future schema changes. |
| Technical understanding | Helped compare alternative approaches and understand their advantages and limitations. |

The emphasis was on developing a stronger understanding of the application and evaluating possible improvements rather than automatically applying suggested solutions.

## 5. Scope and Implementation Responsibility

Code0 was used as a conceptual and analytical assistant during the documented review.

Its role was limited to:

- Answering questions about existing implementation concepts.
- Explaining technical behaviour and design decisions.
- Discussing alternative approaches.
- Highlighting possible edge cases and limitations.
- Suggesting potential improvements to efficiency and robustness.

Code0 did not implement application features, modify source files or apply its suggested improvements to the project.

Some responses included illustrative code examples. These were used to understand possible approaches and were not applied as part of the documented Code0 review.

Suggestions such as idempotency keys, concurrent-update version checks and field-level API validation feedback remain possible future improvements rather than implemented features.

## 6. Reflection

Using Code0 provided an opportunity to approach InternTrack from a conceptual and analytical perspective.

Rather than focusing only on whether individual features worked, I explored why particular approaches were used, what alternatives were available and how different decisions could affect security, efficiency, reliability and maintainability.

The discussions covered authentication, validation, asynchronous behaviour, database performance, testing and future improvements.

The main value of Code0 was helping me reason through technical problems, understand trade-offs and develop a clearer understanding of the application without using it to implement or modify the project.

This supported my ability to make informed development decisions and explain the reasoning behind the implementation.

## 7. Earlier Code0 Conversations

There are no screenshots of these conversations. This summary is based on the session records that the extension stores on my computer.

| Conversation | Topic | Result | Files changed |
|---|---|---|---|
| 22 December 2026, 19:39 | Analysis and plan for building InternTrack | Ended with a provider error before a plan was delivered | None |
| 23 December 2026, from 02:59 | Architecture, layer responsibilities and the endpoint for creating an application | Explanations, and a plan for two additional fields that was not carried out | None |
| 23 December 2026, 03:45 | Reading the project before further questions | Interrupted | None |
