

# InternTrack Architecture Diagrams

## 1. Introduction

This directory contains the architecture and design diagrams for **InternTrack**, a web application for tracking internship applications.

The documentation comprises **36 diagrams organised into ten categories**, covering the application's static structure, runtime behaviour, data model, data flow, authentication, access control, and deployment environments.

The diagrams are intended for developers, technical reviewers, and evaluators who need to understand how the application is organised, how its components interact, and how its data and access permissions are managed.

The diagrams are based on the project's implementation and use the corresponding source-code names for files, modules, components, functions, and API endpoints. Each figure is accompanied by an explanation of its purpose, relevant elements, interactions, and design considerations.

## 2. Documentation Structure

The architecture documentation is divided into four complementary documents. Each focuses on a different aspect of the system.

| Document | Primary focus | Figures | Questions answered |
|---|---|---:|---|
| [STRUCTURE.md](STRUCTURE.md) | Static architecture and deployment | 11 | What components make up InternTrack, how are they organised, and where do they run? |
| [SEQUENCES.md](SEQUENCES.md) | Runtime workflows and interactions | 12 | How do components communicate during application workflows, and how are errors handled? |
| [DATA.md](DATA.md) | Data models, database relationships, and data flow | 7 | What information is stored, how is it related, and how does it move through the system? |
| [ACCESS.md](ACCESS.md) | Use cases, authentication, and authorisation | 6 | Who can use the application, which operations are permitted, and how is access enforced? |
| **Total** | **Complete architecture diagram collection** | **36** | |

### Supporting Technical Documentation

The following documents provide additional implementation details and are complementary to the 36-diagram collection.

- **[ARCHITECTURE.md](../ARCHITECTURE.md)** — Explains the request pipeline, application operations, error handling, architectural decisions, performance observations, and verification details. It contains six additional diagrams that are not included in the 36-figure count.
- **[API_DOCUMENTATION.md](../API_DOCUMENTATION.md)** — Describes the API interface, endpoints, request and response structures, authentication requirements, and validation behaviour.
- **[Project README](../../README.md)** — Provides the project overview, features, technologies, setup instructions, testing information, and known limitations.

The six additional diagrams in `ARCHITECTURE.md` cover:

1. Request pipeline.
2. Application operations.
3. Error handling.
4. Condensed system architecture.
5. Condensed authentication flow.
6. Condensed data model.

These diagrams complement the detailed figures in this directory rather than extending its official figure numbering.

## 3. Recommended Reading Order

The documents can be read independently, but the following order provides a logical progression from the overall system to its internal implementation.

### Stage 1 — Understand the System

Start with [System Architecture](STRUCTURE.md#3-system-architecture).

This introduces the main application components, their responsibilities, and the communication between the React frontend, Express backend, and MongoDB database.

### Stage 2 — Understand Authentication and Access

Read [Protected Routes and JWT Verification](ACCESS.md#43-protected-routes-and-jwt-verification).

This explains how users are authenticated, how protected API requests are verified, and how application ownership prevents access to other users' records.

### Stage 3 — Understand the Data

Read [Entity Relationships](DATA.md#3-database-design-and-entity-relationships).

This describes the user and application collections, their relationship, stored attributes, and database constraints.

### Stage 4 — Follow a Complete Workflow

Read [Create an Application](SEQUENCES.md#4-create-an-application).

This follows an application-creation request through the frontend, API, validation, service, and database layers.

### Stage 5 — Explore the Internal Architecture

Finish with:

- [Frontend Components](STRUCTURE.md#4-frontend-architecture)
- [Backend Architecture](STRUCTURE.md#5-backend-architecture)
- [Authentication Module](STRUCTURE.md#53-authentication-module)
- [Applications Module](STRUCTURE.md#54-applications-module)

Together, these sections explain how the application's source code is divided into reusable components and focused backend modules.

## 4. Diagram Categories

The 36 figures are distributed across ten categories.

| No. | Category | Notation | Count | Document |
|---:|---|---|---:|---|
| 1 | System architecture | Component flowchart | 1 | [STRUCTURE.md](STRUCTURE.md#3-system-architecture) |
| 2 | Frontend components | Component flowchart | 5 | [STRUCTURE.md](STRUCTURE.md#4-frontend-architecture) |
| 3 | Backend architecture | Component flowchart | 3 | [STRUCTURE.md](STRUCTURE.md#5-backend-architecture) |
| 4 | Runtime workflows | Sequence diagrams | 12 | [SEQUENCES.md](SEQUENCES.md) |
| 5 | Models and modules | UML class diagrams | 3 | [DATA.md](DATA.md#2-uml-class-diagrams) |
| 6 | Functional use cases | Use-case diagrams | 2 | [ACCESS.md](ACCESS.md#3-use-cases) |
| 7 | Database relationships | Entity relationship diagram | 1 | [DATA.md](DATA.md#3-database-design-and-entity-relationships) |
| 8 | Deployment environments | Deployment flowcharts | 2 | [STRUCTURE.md](STRUCTURE.md#6-deployment-architecture) |
| 9 | Data movement | Data flow diagrams | 3 | [DATA.md](DATA.md#4-data-flow-architecture) |
| 10 | Authentication decisions | Decision flowcharts | 4 | [ACCESS.md](ACCESS.md#4-authentication-flowcharts) |
| | **Total** | | **36** | |

## 5. Complete Diagram Index

Every diagram has a unique figure identifier. The prefix identifies its documentation category:

- `STR` — System structure.
- `SEQ` — Runtime sequences.
- `DAT` — Data models and data flow.
- `ACC` — Access control and authentication.

The index provides direct links to the explanatory section and corresponding PNG export for every figure.

### 5.1 System Structure — STR

**Document:** [STRUCTURE.md](STRUCTURE.md)

| Figure | Diagram title | Section | PNG |
|---|---|---|---|
| STR-1 | Runtime architecture of InternTrack | [System architecture](STRUCTURE.md#3-system-architecture) | [View PNG](png/structure-system-architecture.png) |
| STR-2 | Component hierarchy from the entry point to the routed pages | [Routing and access guards](STRUCTURE.md#42-routing-and-access-guards) | [View PNG](png/structure-routes-and-guards.png) |
| STR-3 | Composition of the frame around every authenticated page | [Layout of authenticated pages](STRUCTURE.md#43-layout-of-authenticated-pages) | [View PNG](png/structure-layout-of-the-signed-in-pages.png) |
| STR-4 | Dependencies of the authentication and dashboard pages | [Sign-in, registration and dashboard pages](STRUCTURE.md#44-authentication-and-dashboard-pages) | [View PNG](png/structure-sign-in-and-dashboard-pages.png) |
| STR-5 | Dependencies of the list, form, and details pages | [Application management pages](STRUCTURE.md#45-application-management-pages) | [View PNG](png/structure-application-pages.png) |
| STR-6 | Consumers of the authentication context and custom hooks | [Context and custom hooks](STRUCTURE.md#46-context-and-custom-hooks) | [View PNG](png/structure-contexts-and-hooks.png) |
| STR-7 | Dependencies between the main server files | [Module overview](STRUCTURE.md#52-module-overview) | [View PNG](png/structure-overview.png) |
| STR-8 | Internal structure of the authentication module | [Authentication module](STRUCTURE.md#53-authentication-module) | [View PNG](png/structure-inside-the-auth-module.png) |
| STR-9 | Internal structure of the applications module | [Applications module](STRUCTURE.md#54-applications-module) | [View PNG](png/structure-inside-the-applications-module.png) |
| STR-10 | Local development environment, in use | [Current environment: local development](STRUCTURE.md#61-current-environment-local-development) | [View PNG](png/structure-today-on-one-computer.png) |
| STR-11 | Proposed hosting topology — planned, not deployed | [Proposed environment](STRUCTURE.md#62-proposed-hosting-environment-not-deployed) | [View PNG](png/structure-proposed-hosting.png) |

### 5.2 Runtime Sequences — SEQ

**Document:** [SEQUENCES.md](SEQUENCES.md)

| Figure | Diagram title | Section | PNG |
|---|---|---|---|
| SEQ-1 | Creating an account and starting a session | [Registration](SEQUENCES.md#1-registration) | [View PNG](png/sequences-1-registration.png) |
| SEQ-2 | Authenticating with an email address and password | [Login](SEQUENCES.md#2-login) | [View PNG](png/sequences-2-login.png) |
| SEQ-3a | Authentication of a protected request by `requireAuth` | [Token verification](SEQUENCES.md#3a-token-verification-on-a-protected-request) | [View PNG](png/sequences-3a-token-check-on-a-protected-request.png) |
| SEQ-3b | Restoring or rejecting a stored session when the application starts | [Session restoration](SEQUENCES.md#3b-session-restoration-after-a-reload) | [View PNG](png/sequences-3b-restoring-the-session-after-a-reload.png) |
| SEQ-4 | Creating an application record | [Create an application](SEQUENCES.md#4-create-an-application) | [View PNG](png/sequences-4-create-an-application.png) |
| SEQ-5 | Retrieving one page of the application list | [List applications](SEQUENCES.md#5-list-applications) | [View PNG](png/sequences-5-list-applications.png) |
| SEQ-6 | Applying search text and a status filter | [Search and filter](SEQUENCES.md#6-search-and-filter) | [View PNG](png/sequences-6-search-and-filter.png) |
| SEQ-7a | Loading and updating a complete application record | [Update through the edit form](SEQUENCES.md#7a-update-through-the-edit-form) | [View PNG](png/sequences-7a-update-with-the-edit-form.png) |
| SEQ-7b | Changing the status from the details page | [Update the status only](SEQUENCES.md#7b-update-the-status-only) | [View PNG](png/sequences-7b-change-only-the-status.png) |
| SEQ-8 | Confirming and deleting an application record | [Delete an application](SEQUENCES.md#8-delete-an-application) | [View PNG](png/sequences-8-delete-an-application.png) |
| SEQ-9 | Computing and displaying the dashboard statistics | [Dashboard statistics](SEQUENCES.md#9-dashboard-statistics) | [View PNG](png/sequences-9-dashboard-statistics.png) |
| SEQ-10 | Ending a session in the browser | [Logout](SEQUENCES.md#10-logout) | [View PNG](png/sequences-10-logout.png) |

### 5.3 Data Models and Data Flow — DAT

**Document:** [DATA.md](DATA.md)

| Figure | Diagram title | Section | PNG |
|---|---|---|---|
| DAT-1 | Mongoose models and application status enumeration | [Domain models](DATA.md#22-domain-models) | [View PNG](png/data-models.png) |
| DAT-2 | Authentication module functions and dependencies | [Authentication module](DATA.md#23-authentication-module) | [View PNG](png/data-auth-module.png) |
| DAT-3 | Application module functions and dependencies | [Applications module](DATA.md#24-applications-module) | [View PNG](png/data-applications-module.png) |
| DAT-4 | MongoDB entities, attributes, and constraints | [Entity relationships](DATA.md#31-entity-relationship-diagram) | [View PNG](png/data-entity-relationships.png) |
| DAT-5 | InternTrack and its external environment | [Context diagram — Level 0](DATA.md#42-context-diagram--level-0) | [View PNG](png/data-overview.png) |
| DAT-6 | Internal processes and their data stores | [Processes and data stores — Level 1](DATA.md#43-processes-and-data-stores--level-1) | [View PNG](png/data-processes-and-stores.png) |
| DAT-7 | Application record transformation from form input to database and back | [Record transformation](DATA.md#44-transformation-of-an-individual-application-record) | [View PNG](png/data-one-record-there-and-back.png) |

### 5.4 Access Control and Authentication — ACC

**Document:** [ACCESS.md](ACCESS.md)

| Figure | Diagram title | Section | PNG |
|---|---|---|---|
| ACC-1 | Actors and the operations available to them | [Actors and primary use cases](ACCESS.md#31-actors-and-primary-use-cases) | [View PNG](png/access-who-can-do-what.png) |
| ACC-2 | Optional and mandatory extensions of application record use cases | [Application record management](ACCESS.md#32-application-record-management) | [View PNG](png/access-what-a-registered-user-can-do-with-the-applications.png) |
| ACC-3 | Decisions during account creation | [Registration decision flow](ACCESS.md#41-registration-decision-flow) | [View PNG](png/access-registration.png) |
| ACC-4 | Decisions during login | [Login decision flow](ACCESS.md#42-login-decision-flow) | [View PNG](png/access-login.png) |
| ACC-5 | Authentication and authorisation of protected data | [Protected routes and JWT verification](ACCESS.md#43-protected-routes-and-jwt-verification) | [View PNG](png/access-protected-routes-and-jwt-verification.png) |
| ACC-6 | The three ways in which a session ends | [Token expiry and logout](ACCESS.md#44-token-expiry-and-logout) | [View PNG](png/access-token-expiry-and-logout.png) |

## 6. Common Terminology

The following terminology is used consistently throughout the architecture documents.

| Term | Definition |
|---|---|
| **Client** | The React single-page application running in the user's browser. |
| **API** | The Express backend server and its endpoints under `/api`. |
| **InternTrack** | The complete internship-tracking application. |
| **Application / application record** | One internship application tracked by a user and stored in the `applications` collection. |
| **User** | An account holder registered with InternTrack. |
| **Owner** | The user whose identifier is stored in an application's `userId` field. |
| **Token** | A signed JSON Web Token (JWT) used to identify an authenticated user. |
| **Protected resource** | A page or API operation that requires valid authentication. |
| **Module** | A file or directory responsible for a particular area of functionality; it does not necessarily represent a JavaScript class. |
| **Controller** | The backend layer responsible for handling HTTP requests and preparing responses. |
| **Service** | The backend layer containing business logic and database operations. |
| **Middleware** | An Express function that processes a request before it reaches the controller. |
| **Mongoose model** | A model compiled from a Mongoose schema and used to interact with a MongoDB collection. |
| **Schema validation** | Validation of incoming or stored data against defined field and structure constraints. |
| **Data store** | A location where application data is maintained, such as a MongoDB collection or browser `sessionStorage`. |

### Diagram Colour Conventions

Colour meanings are documented alongside the individual figures rather than being assigned one universal interpretation.

For example, blue may represent frontend components in one diagram and data in transit in another. The accompanying explanation for each figure defines its specific visual conventions.

## 7. Viewing and Rendering the Diagrams

The collection provides two representations of each diagram: editable Mermaid source and a corresponding PNG image.

### 7.1 Mermaid Source

The diagrams are authored using [Mermaid](https://mermaid.js.org/), a text-based diagramming language.

Each diagram is embedded directly in its corresponding Markdown document using a Mermaid code block.

GitHub supports Mermaid rendering in Markdown files, allowing the diagrams to be viewed directly in the repository without requiring separate diagramming software.

Other Markdown editors may require built-in Mermaid support or an appropriate extension. Without rendering support, the editor may display the Mermaid source as text.

### 7.2 PNG Exports

The [`png/`](png/) directory contains the exported PNG representation of every diagram.

These images support:

- Viewing diagrams in environments without Mermaid rendering.
- Including diagrams in presentations and reports.
- Offline reading.
- Reviewing the figures independently of the Markdown source.

Each figure caption and its corresponding entry in the diagram index link to the relevant PNG file.

### 7.3 Diagram Maintenance

The Mermaid code embedded in the Markdown documents is the authoritative source for each diagram. PNG files are derived exports.

When a diagram changes, its corresponding PNG must be regenerated so that both representations remain consistent.

The figure identifier, explanatory text, and PNG reference should also be checked whenever a diagram is added, modified, or removed.

## 8. Scope, Assumptions, and Verification

### 8.1 Implementation Basis

The diagrams and their explanations describe the InternTrack implementation represented by the project's source code.

They use actual source-code names for relevant components, files, modules, functions, and endpoints wherever those details are included.

The accompanying documentation explains significant design decisions and identifies known limitations where they affect system behaviour.

### 8.2 Diagram Scope and Simplification

Some diagrams omit minor implementation details to preserve readability.

These omissions do not necessarily indicate that the corresponding functionality is absent. The explanatory text identifies important simplifications and clarifies the scope of each figure.

The diagrams should therefore be read together with their captions and explanations rather than as isolated pictures.

### 8.3 Current and Proposed Deployment

The deployment diagrams distinguish between the existing development environment and a proposed hosting arrangement.

- **STR-10 — Current environment:** Describes the local development environment currently used by the project.
- **STR-11 — Proposed environment:** Illustrates a possible hosted architecture that has been planned but not deployed.

InternTrack has not been deployed to the proposed hosted environment. The proposed deployment diagram is architectural documentation, not evidence of a completed deployment or verified production infrastructure.

### 8.4 Testing and Verification

The architecture diagrams describe the implementation and should not be treated as independent proof that every workflow has passed testing.

Testing scope, verification methods, and recorded results are documented separately in:

- [Architecture — What Was Verified and How](../ARCHITECTURE.md#111-verification-scope)
- [Project README — Testing](../../README.md#testing)

Runtime behaviour, database operations, and deployment claims should be distinguished according to the environment in which they were actually tested.

## 9. Related Project Documentation

| Document | Purpose |
|---|---|
| [Project README](../../README.md) | Project overview, features, technologies, installation, execution, and testing. |
| [ARCHITECTURE.md](../ARCHITECTURE.md) | Architectural decisions, request processing, error handling, and verification. |
| [API_DOCUMENTATION.md](../API_DOCUMENTATION.md) | API endpoints, request formats, responses, and validation requirements. |
| [STRUCTURE.md](STRUCTURE.md) | Component organisation and deployment architecture. |
| [SEQUENCES.md](SEQUENCES.md) | Runtime interactions and workflow sequences. |
| [DATA.md](DATA.md) | Models, database design, and data movement. |
| [ACCESS.md](ACCESS.md) | Authentication, authorisation, and functional access rules. |


