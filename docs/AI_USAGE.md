# AI Usage Disclosure – InternTrack

**Project:** InternTrack 
**Assessment:** Frigga Cloud Labs – Software Developer Intern 

## 1. Project Background

InternTrack was developed as my practical project for the Frigga Cloud Labs Software Developer Intern technical assessment.

The assessment required a functional application using the MERN stack, demonstrating full-stack development, application architecture, database integration, validation, error handling, testing and debugging.

InternTrack addresses the problem of organising and tracking internship applications in one place. The application allows users to manage their applications, monitor their progress and access relevant information through a dashboard.

I defined the requirements, chose the technology, approved the architecture before implementation and directed the work in stages. **Most of the source code was written by two AI coding tools, OpenAI Codex and Anthropic Claude Code, following my instructions.** AI tools also helped me understand technical concepts, structure the architecture and workflows, prepare diagrams and resolve development challenges. Code0 was used for explanations only and wrote no code.

I made the decisions about the application's functionality, design and development direction.

## 2. Development Approach and AI Assistance

AI assistance was used across different stages of the project rather than being limited to a single development activity.

| Development stage | How AI assistance was used |
|---|---|
| Project planning | Organising requirements, identifying core functionality and breaking development into manageable stages. |
| Architecture | Structuring the frontend, backend, database and interactions between application components. |
| Workflows | Understanding and organising user journeys, authentication flows and application-management processes. |
| Diagrams | Preparing and refining architecture, sequence, data-flow, database and access-control diagrams. |
| Implementation | Writing the application code to my requirements (Codex and Claude Code), and explaining technical approaches. |
| Testing | Writing the automated tests, investigating test failures and checking application behaviour. |
| Debugging | Investigating errors, identifying possible causes, understanding issues and evaluating fixes. |
| Documentation | Preparing and organising the README, API reference, architecture documentation and technical explanations. |
| Project organisation | Reviewing project structure, organising files and preparing the project for assessment. |

## 3. AI Tools Used

### 3.1 OpenAI Codex

Codex wrote the source code of the first version of InternTrack, in stages that I assigned.

Its contributions included:

- The architecture proposal, which I approved before implementation, and the initial project structure.
- The code for authentication, application management, the dashboard and the first interface.
- The first automated tests.
- Later corrections related to deleted user accounts and application-date handling.
- Guidance during database configuration and connectivity checks.

I specified the features, the technology, the security rules and the design direction for this work.

### 3.2 Anthropic Claude Code

Claude Code wrote most of the changes made after the first version. I set the goals and limits, and asked for the interface redesign.

Its contributions included:

- Reviewing the existing application and identifying areas for improvement.
- Backend improvements and error-handling refinements.
- Additional unit and integration tests.
- Frontend accessibility improvements and interface redesign.
- Project organisation and development configuration.
- Preparation and refinement of technical documentation and diagrams.
- Verification and debugging, including the checks of Code0's explanations.
- The application screenshots and the demonstration video, recorded from the running application.

The redesign and subsequent improvements followed the project requirements and decisions made during development.

### 3.3 Code0 (CodeZero)

Code0 was used as part of the AI development tool requirement specified in the Frigga Cloud Labs assessment.

I used Code0 to explore and understand different parts of the application through questions and discussions. It helped me examine implementation decisions, understand technical concepts and explore potential improvements.

The five documented activities covered:

1. Authentication and user ownership.
2. Validation and API error handling.
3. React forms and asynchronous behaviour.
4. MongoDB queries, pagination and performance.
5. Testing and database changes.

Code0 provided explanations, suggestions and a proposed plan. No application files were changed by Code0, and its suggestions were not automatically treated as implemented functionality.

The individual activities, explanations and original screenshots are documented in `docs/Code0_Evidence/README.md`.

## 4. Testing, Debugging and Verification

Testing and debugging were important parts of the development process.

AI assistance was used to investigate implementation issues, understand error messages, identify possible causes and evaluate potential fixes.

The project was checked through automated tests and additional application-level verification. Claude Code carried out the reported test run and the additional checks.

The reported automated test results from 23 December 2026 were:

| Test suite | Passed |
|---|---:|
| Backend unit tests | 62 |
| Backend integration tests | 75 |
| Frontend tests | 208 |
| **Total** | **345** |

Additional checks covered API behaviour, validation, authentication, user ownership, database operations, application workflows and frontend behaviour.

These test results demonstrate the checks performed on the project; they do not guarantee that the application is completely free of defects.

## 5. Evaluation of AI Suggestions

AI-generated suggestions were not treated as automatically correct.

During development and review, suggestions were considered against the application requirements, existing implementation and observed behaviour.

The process included:

- Reviewing the proposed architecture before implementation started.
- Investigating errors instead of accepting fixes without understanding the issue.
- Checking whether changes were consistent with the existing architecture.
- Using automated tests to identify regressions.
- Checking API and application behaviour.
- Revisiting documentation when it did not accurately describe the implementation.

Some suggestions were retained as possible improvements rather than implemented. This helped keep the final application aligned with its intended functionality and scope.

## 6. Issues Identified During Review

The development and review process identified issues involving accessibility, responsive layouts, validation, database-query behaviour and documentation accuracy.

Examples included:

- Insufficient contrast in some interface elements.
- Form validation messages that needed better accessibility associations.
- Errors in an accessibility-checking script.
- Button layout issues on narrow screens.
- Incorrect explanations of certain MongoDB index and query-performance behaviours.

These issues were investigated and addressed where appropriate. The review process also reinforced the importance of repeating checks after making corrections.

## 7. Limitations of AI Assistance

AI tools were useful throughout the project, but their output required evaluation.

Some limitations include:

- Generated suggestions may not fit the existing application architecture.
- Proposed fixes may not address the underlying cause of an issue.
- Explanations may omit important technical details or edge cases.
- A passing test suite does not prove that an application has no defects.
- Documentation generated with AI may contain inaccurate descriptions unless checked against the implementation.

For these reasons, AI output does not replace technical understanding, testing or engineering decisions.

## 8. Responsibility and Declaration

InternTrack is my response to the Frigga Cloud Labs technical assessment. I defined and directed the project, and AI tools wrote most of the code, as described in Section 3.

I take responsibility for the project and the final application submitted. I understand the importance of reviewing the implementation, validating its behaviour and being able to explain its architecture, functionality, technical decisions and limitations.

The following statements are supported by the project records:

- I directed the development with Codex and Claude Code. Codex wrote the first version, and Claude Code wrote most of the later changes.
- Code0 explained and discussed. It changed no project files.
- The five Code0 activities documented in `docs/Code0_Evidence/README.md` accurately represent my documented interactions.

**Author's name:** Amartya Kunta

**Date:** 23 December 2026

**Declaration:** I confirm that the information in this document accurately represents the AI assistance used during the development of InternTrack and my involvement in the project.
