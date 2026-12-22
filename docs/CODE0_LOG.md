# Code0 activity log

> ## Status: no Code0 activity has been performed yet
>
> Every entry below is marked **NOT YET PERFORMED**. This file is a prepared template. It contains the task, an exact prompt to paste, and the checks to make for each activity. It deliberately contains **no invented output**.
>
> Fill an entry in only after you have really done it in Code0, and paste what really happened, including answers that were wrong or unhelpful. An honest "Code0 got this part wrong, and here is how I noticed" is worth more than a polished fake.

Code0 is the CodeZero AI IDE extension for VS Code (publisher `frigga`, version 2.3.7 on the machine this project was prepared on). The activities below use features described in its own README: **Chat**, the specialist agents (**Security Reviewer**, **Test Writer**, **Bug Hunter**, **PR Reviewer**), **Functions** (tracing) and the **Git Tree**.

## How to set Code0 up

1. Open the `InternTrack` folder in VS Code, and open the **CodeZero** icon in the Activity Bar.
2. **Sign in.** Either run the command **CodeZero: Sign In** and use your Frigga account, or run **CodeZero: Connect OpenRouter** to chat on free models. If you can, choose the Frigga sign-in, because that is the tool the assessment is about.
3. **Add the repository.** In the CodeZero **Files** view choose **+** (the command is *Code Zero: Add a Repository to Your Team's Graph*), and pick the `InternTrack` folder. Run **Code Zero: Show Indexing Status** and wait until it reports the repository as indexed.
   - Tip: if Code0 complains that the repository has no remote, push the project to GitHub first (see the README) and add it again.
4. Open **CodeZero: Chat**. Check the provider shown in the chat header and note it down. You will need it for the log.
5. Choose a mode. Use **Normal** for the questions and reviews below, because every edit and command is shown to you before it runs. Use **Planned** if you want Code0 to write a plan first. Do not use Coffee mode for these activities.

Privacy: indexing happens on your machine, but a chat turn sends the code Code0 includes in its prompt to whichever model provider you chose. This repository contains no secrets, and `.env` files are ignored by Git. **Never paste the contents of a `.env` file into any prompt.**

## How to record evidence

For each activity you perform, keep three things:

1. A **screenshot** of the Code0 panel that shows your prompt and the answer. Save it as `docs/code0-evidence/NN-short-name.png`.
2. The answer **as text**, copied without editing, saved as `docs/code0-evidence/NN-short-name.md`.
3. The entry below, completed in your own words.

The screenshot of CodeZero's **Session Usage** view at the end of your session is useful extra proof that real turns took place.

Then commit it:

```bash
git add docs/CODE0_LOG.md docs/code0-evidence
git commit -m "Document Code0 activities"
```

If an activity fails (sign-in problems, an empty answer, a refused request), write that down as it happened. Do not replace it with an invented success.

---

## Activity 1: Understand the code base (Chat)

| Field | Entry |
| --- | --- |
| **Status** | NOT YET PERFORMED |
| **Date** | |
| **Task** | Ask Code0 to explain how an application is created, from the React form to MongoDB, as if onboarding a new developer. |
| **Feature, agent and mode** | Chat, Code-Zero lead, Normal mode. Provider: ______ |
| **Prompt to paste** | See below. |
| **Prompt used** | _(paste exactly what you sent, if different)_ |
| **Code0 output / contribution** | _(summarise, and link the evidence file)_ |
| **What I independently verified** | _(see checklist)_ |
| **Final outcome** | _(what you learned or changed)_ |
| **Evidence** | `docs/code0-evidence/01-explain-create-flow.png` and `.md` |

Prompt to paste:

```text
I am new to this repository (InternTrack, a MERN internship tracker). Explain how creating an internship application works, from the React form to the MongoDB document. List the files involved in order and say in one sentence what each one does. Mention every place where the data is validated or the user is checked. Tell me which parts of your answer come from the committed index and which from my working tree.
```

Verify yourself:

- [ ] Open each file Code0 names. Does it exist, and does it do what Code0 says?
- [ ] Compare with "One request, end to end" in [ARCHITECTURE.md](ARCHITECTURE.md). What did Code0 miss, or add that is wrong?
- [ ] Did it find all validation points (client form, API Zod schema, Mongoose schema)?

## Activity 2: Security review (Security Reviewer agent)

| Field | Entry |
| --- | --- |
| **Status** | NOT YET PERFORMED |
| **Date** | |
| **Task** | Have the Security Reviewer agent review the authentication code and rate its findings. |
| **Feature, agent and mode** | Chat, Security Reviewer, Normal mode. Provider: ______ |
| **Prompt used** | |
| **Code0 output / contribution** | |
| **What I independently verified** | |
| **Final outcome** | |
| **Evidence** | `docs/code0-evidence/02-security-review.png` and `.md` |

Prompt to paste:

```text
Use the Security Reviewer. Review the authentication code for real security problems: server/src/middleware/requireAuth.js, server/src/modules/auth/auth.service.js, server/src/app.js and client/src/lib/api.js. For each finding give a severity, the file and line, why it matters, and the smallest fix. Separate real problems from optional hardening ideas. If there is no serious problem, say so instead of inventing one.
```

Verify yourself:

- [ ] For every finding, open the cited line. Is the problem real?
- [ ] Sort each finding as **true problem**, **false alarm** or **already known**. Compare with "Threats considered" in [AUTHENTICATION_FLOW.md](AUTHENTICATION_FLOW.md) and with [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).
- [ ] If a fix is worth making, make it yourself, run the tests, and say so here.

## Activity 3: Generate tests (Test Writer agent)

| Field | Entry |
| --- | --- |
| **Status** | NOT YET PERFORMED |
| **Date** | |
| **Task** | Have the Test Writer agent add edge-case tests for the request validation schemas. |
| **Feature, agent and mode** | Chat, Test Writer, Normal mode (approve each edit). Provider: ______ |
| **Prompt used** | |
| **Code0 output / contribution** | |
| **What I independently verified** | |
| **Final outcome** | |
| **Evidence** | `docs/code0-evidence/03-test-writer.png` and `.md`, plus the new test file if you keep it |

Prompt to paste:

```text
Use the Test Writer. Write extra Jest tests for server/src/modules/applications/application.schemas.js in a new file, server/tests/unit/application.schemas.test.js, following the style of server/tests/unit/applications.test.js. Cover: applicationDate (date only, full ISO timestamp with an offset, null, a number, an impossible date such as 2026-02-31); jobUrl (https, http, javascript:, empty string); and the strict schema rejecting unknown fields such as userId. Do not change any production code.
```

Verify yourself:

- [ ] Run `npm run test:unit --workspace server`. Record how many tests were added and whether they pass.
- [ ] Read every new test. Does each one test something meaningful, or does it just repeat the code?
- [ ] If a test fails, decide whether the test or the code is wrong. Do not delete a failing test just to make the run green.
- [ ] Keep the good tests and commit them. Say here what you removed or changed.

## Activity 4: Find bugs (Bug Hunter agent)

| Field | Entry |
| --- | --- |
| **Status** | NOT YET PERFORMED |
| **Date** | |
| **Task** | Ask the Bug Hunter agent to look for real defects in search, filtering and paging. |
| **Feature, agent and mode** | Chat, Bug Hunter, Normal mode. Provider: ______ |
| **Prompt used** | |
| **Code0 output / contribution** | |
| **What I independently verified** | |
| **Final outcome** | |
| **Evidence** | `docs/code0-evidence/04-bug-hunter.png` and `.md` |

Prompt to paste:

```text
Use the Bug Hunter. Look for real bugs or edge cases in how the application list handles search, status filter, sorting and paging: server/src/modules/applications/application.service.js and client/src/pages/ApplicationsPage.jsx. For every suspected bug, give a concrete input that triggers it and the wrong result it would produce. Do not report style issues. If you find nothing that you can show with an input, say so.
```

Verify yourself:

- [ ] Reproduce each claim with the input Code0 gave (in the running app, with `curl`, or in a test). Record **reproduced** or **not reproduced** for each.
- [ ] A claim you cannot reproduce is a false positive. Say so.
- [ ] If a bug is real, fix it with a test that fails first, and note the commit.

## Activity 5: Review a change set (PR Reviewer agent)

| Field | Entry |
| --- | --- |
| **Status** | NOT YET PERFORMED |
| **Date** | |
| **Task** | Have the PR Reviewer agent review the hardening work as if it were one pull request. |
| **Feature, agent and mode** | Chat, PR Reviewer, Normal mode. Provider: ______ |
| **Prompt used** | |
| **Code0 output / contribution** | |
| **What I independently verified** | |
| **Final outcome** | |
| **Evidence** | `docs/code0-evidence/05-pr-review.png` and `.md` |

Prompt to paste:

```text
Use the PR Reviewer. Review the changes between commit 3ec0bb2 (the first commit) and the current HEAD of main as if they were one pull request. Tell me whether it is ready to merge, what the biggest risks are, and which changed behaviour has no test. Name specific files and lines.
```

Verify yourself:

- [ ] Check each risk it names against the code.
- [ ] For each "no test" claim, look in `server/tests/` and `client/src/` for a test that covers it. Is the claim right?
- [ ] Note one suggestion you accept and one you reject, with a reason for each.

## Optional Activity 6: Trace a function (Functions view)

| Field | Entry |
| --- | --- |
| **Status** | NOT YET PERFORMED |
| **Date** | |
| **Task** | Use the **Functions** view to follow the login request from the Sign in button to the database. |
| **Prompt / steps used** | |
| **Code0 output / contribution** | |
| **What I independently verified** | |
| **Final outcome** | |
| **Evidence** | `docs/code0-evidence/06-functions-trace.png` |

Suggested steps: open **CodeZero: Functions**, search for `loginUser`, and follow the call chain upwards (route, controller) and downwards (`User.findOne`, `bcrypt.compare`, `jwt.sign`). Compare it with the login diagram in [AUTHENTICATION_FLOW.md](AUTHENTICATION_FLOW.md).

---

## Summary (fill in when you have finished)

| # | Activity | Performed? | Useful? | Anything Code0 got wrong? |
| - | --- | --- | --- | --- |
| 1 | Understand the code base | No | | |
| 2 | Security review | No | | |
| 3 | Generate tests | No | | |
| 4 | Find bugs | No | | |
| 5 | Review a change set | No | | |
| 6 | Trace a function (optional) | No | | |

Overall reflection (3 to 5 sentences, in your own words): what Code0 is good at, where it needed checking, and how it fits with the other tools used on this project (see [AI_USAGE.md](AI_USAGE.md)).

_(not written yet)_
