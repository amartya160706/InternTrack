# Project overview

A two-page summary of InternTrack for someone who has a few minutes. The [README](../README.md) covers how to run it, and the other documents in this folder go deeper.

| | |
| --- | --- |
| **Name** | InternTrack |
| **What it is** | A web app for tracking internship applications |
| **Built for** | The Frigga Cloud Labs Software Developer Intern assessment |
| **Stack** | MongoDB, Express, React and Node.js (MERN), with Vite |
| **State** | Feature-complete for its scope, tested, and ready to deploy. See [current status](#current-status) for what is still open. |

## The problem

Someone looking for an internship usually applies to many companies within a few weeks. Each application then moves at its own speed: one company sends an online assessment the same day, another replies after a month, a third never replies.

Most people track this in a spreadsheet, a notes app or their inbox. That works for five applications. At thirty, the questions that matter get hard to answer:

- Did I already apply there, and for which role?
- Which applications are waiting for me to do something?
- What did the job description say, now that the posting has been taken down?
- Out of everything I sent, how many got as far as an interview?

## The solution

InternTrack gives each application one record with the company, role, status, date applied, job link, job description and notes. On top of those records it answers the questions above: a dashboard with totals per status, a list that can be searched, filtered and sorted, and a details page that keeps the job description after the original posting is gone.

Each person has their own account and can only see their own applications.

## Who it is for

**Main user:** a student or recent graduate applying to several internships at once, on a laptop most of the time and on a phone when a recruiter calls.

It is deliberately **not** a recruiter tool, a job board or a team product. There is no sharing, and nobody else can see an account's data.

## What it does

| Area | Included |
| --- | --- |
| Accounts | Register, sign in, stay signed in for up to a day in the same tab, log out |
| Applications | Add, view, edit, change status in one step, delete with confirmation |
| Finding things | Search by company or role, filter by status, sort by date, company or last update, 10 per page |
| Overview | Key figures, how many applications are in each status, the five most recent ones |
| Safety | Every record belongs to one user, and every request is checked against that user |
| Comfort | Works on desktop, tablet and phone, keyboard-friendly, breadcrumbs and a way back everywhere, clear empty, loading and error states |

An application moves through five statuses: **Applied, Assessment, Interview, Offered, Rejected**. They can be set in any order, because real processes skip steps.

What was left out on purpose (reminders, attachments, password reset, exports and more) is in [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md), with the reason for each.

## How it is built

```mermaid
flowchart LR
    U["Browser<br/>React app"] -- "HTTPS + JSON<br/>Bearer token" --> A["Express API<br/>validation, auth, rules"]
    A -- "Mongoose" --> D[("MongoDB<br/>users, applications")]
```

| Decision | Reason |
| --- | --- |
| **MERN stack** | One language on both sides, and a document shape that fits "one application, many optional fields" |
| **Separate front end and API** | Each can be hosted where it fits best (static hosting and a Node server), and the API can be tested on its own |
| **JWT in a header, stored per tab** | Works across two domains without cookie configuration, and avoids CSRF. The trade-offs are written down in [AUTHENTICATION_FLOW.md](AUTHENTICATION_FLOW.md). |
| **Same validation idea on both sides (Zod)** | Instant feedback in the form, while the server stays the only authority |
| **MongoDB does the counting** | Dashboard totals come from one aggregation query, not from loading every record |
| **npm workspaces** | One repository, one lockfile, one install, one command to run both apps |

More in [ARCHITECTURE.md](ARCHITECTURE.md) and [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).

## Quality at a glance

| Check | Result |
| --- | --- |
| Server tests | 137 passed, including 75 against a real MongoDB server |
| Client tests | 208 passed |
| Accessibility scan (axe-core) | 37 views on desktop and phone, no violations |
| Real cloud database | 16 of 16 checks passed against MongoDB Atlas in a throwaway database |

The full numbers, the method, and what was **not** tested are in [TESTING_REPORT.md](TESTING_REPORT.md).

## Current status

| Item | Status |
| --- | --- |
| Application features listed above | Done |
| Automated tests and production build | Done, passing |
| Screenshots and demo video | Done ([screenshots](screenshots/), [video](demo/InternTrack_Demo.mp4)) |
| Deployment configuration (Render, Vercel, Atlas) | Prepared and tested by simulation. **Not deployed yet.** |
| Code0 activities | **Not performed yet.** Planned in [CODE0_LOG.md](CODE0_LOG.md). |

## How the project got here

1. **First version.** Accounts, application CRUD, dashboard, search, filters and pagination, with an initial set of tests.
2. **Audit.** A read-only review of the code and the running app against the assessment brief, producing a list of gaps.
3. **Correctness fixes.** Tokens of deleted users are rejected, and application dates no longer shift between time zones.
4. **Backend hardening.** Strict validation, environment checks, separate rate limits, proxy support, consistent errors, and a test suite that runs against a real database.
5. **Frontend polish.** Accessibility, readable text sizes and contrast, better loading and error states, and mobile layout fixes.
6. **Packaging.** Deployment files, CI workflow, documentation, screenshots and a demo video.
7. **Redesign.** A visual identity and design system of its own, better navigation, and log-out from every page. The behaviour of the API did not change.

Steps 3 to 7 are visible in the Git history. AI tools did most of the work in steps 2 to 7, and [AI_USAGE.md](AI_USAGE.md) says exactly what.

## Where to look next

| If you want to | Read |
| --- | --- |
| Run it | [SETUP_GUIDE.md](SETUP_GUIDE.md) |
| See it without running it | [Demo video](demo/InternTrack_Demo.mp4) and [USER_GUIDE.md](USER_GUIDE.md) |
| Judge the code | [ARCHITECTURE.md](ARCHITECTURE.md), then `server/src/modules/applications/` |
| Judge the security | [AUTHENTICATION_FLOW.md](AUTHENTICATION_FLOW.md) and [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) |
| Judge the testing | [TESTING_REPORT.md](TESTING_REPORT.md) |
| Call the API | [API_DOCUMENTATION.md](API_DOCUMENTATION.md) |
