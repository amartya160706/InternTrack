# AI usage disclosure

AI tools were used on this project. This page says which ones, what they did, and how their output was checked. It is written to be accurate rather than flattering: where something was not done, or where only the author can say what happened, that is stated plainly.

## Summary

| Work stream | Tool | When | What it did | Status |
| --- | --- | --- | --- | --- |
| Original application (first version) | **To be completed by the author** | Before 2026-12-22 | Unknown to the person who wrote this page. See [section 1](#1-the-original-application). | Author must complete |
| Targeted fixes and tests | OpenAI **Codex** (VS Code extension) | Evening of 2026-12-22 | Fixed deleted-user token access, made application dates timezone-safe, added some tests. | Done, reviewed, committed |
| Audit, hardening, testing, polish, redesign of the interface, documentation, screenshots, demo video, deployment configuration | Anthropic **Claude Code** (CLI agent, run inside VS Code) | 2026-12-22 and 2026-12-23 | See [section 3](#3-claude-code). | Done and verified by running the code |
| Assessment tooling activities | **Code0** (CodeZero AI IDE, Frigga Cloud Labs extension) | Not yet | Planned activities are written up in [CODE0_LOG.md](CODE0_LOG.md). | **Not performed yet** |

## 1. The original application

> **Author: please complete this section yourself.** Only you know how the first version of InternTrack was written, and an honest answer is part of the assessment. Delete this note when you are done.
>
> Say, in your own words:
>
> 1. Which parts you wrote yourself, and which parts an AI tool suggested or generated.
> 2. Which tools you used (for example ChatGPT, Copilot, Claude, Cursor, Codex) and roughly for what.
> 3. What you changed or rewrote after receiving AI output.
> 4. What you learned from building it, and which parts you can already explain without notes.

## 2. Codex session (2026-12-22)

An OpenAI Codex session made edits to the working copy while this project was being audited. Its changes were **reviewed line by line and committed as a separate, labelled commit** (`0e398b5`, "Reject tokens of deleted users and make application dates timezone-safe") before any other work continued. In summary:

- `requireAuth` now confirms that the user in the token still exists, so a token of a deleted account stops working at once.
- On the client, application dates are formatted and defaulted as calendar days, so a date no longer shifts by a day in some time zones.
- Tests were added for both changes.

Codex and Claude Code were briefly editing the same folder at the same time. The author chose to stop Codex, and from then on one tool changed the files at a time.

## 3. Claude Code

Claude Code was asked to take the project from "works on the author's machine" to "ready to submit". It worked in the repository, ran commands, and reported results. The work, in order:

1. **Read-only audit and verification.** Compared the project with the assessment brief, ran the existing tests and the running app, and listed gaps. Nothing was changed in this phase.
2. **Backup and recovery commit.** A timestamped copy of the project outside the repository (checksums verified), then an initial Git commit so every later change is visible and reversible.
3. **Backend hardening.** Environment validation with clear errors; separate, stricter rate limits for login and registration; correct proxy handling for Render; a central error handler with one JSON error shape; duplicate-key errors from simultaneous registrations mapped to a clear 409 and covered by a concurrency test; strict ISO validation of application dates; a health endpoint that reports database state; case-insensitive sorting; a deprecation warning removed.
4. **A real-database test suite.** Integration tests that run the API against a real MongoDB server started in memory, in addition to the existing unit tests. See [TESTING_REPORT.md](TESTING_REPORT.md).
5. **Frontend polish.** Readable font sizes, keep-rows-visible loading during searches, a status quick-change control, an error boundary, a not-found page, document titles, and layout fixes found by looking at real screenshots.
6. **Accessibility.** Skip link, dialog focus management and a hidden mobile drawer first. Then an automated scan (axe-core) of every screen, and fixes for everything it found: text contrast, the status chart, the sort button and a landmark. Form errors were also linked to their fields, which a scan cannot check.
7. **Deployment configuration.** `render.yaml`, `client/vercel.json`, `.nvmrc`, root scripts and a CI workflow, checked by simulating a fresh clone and a production start.
8. **Evidence.** Screenshots and a demo video recorded from the running application, the documentation set in this folder, and a private study guide for the author.
9. **Redesign of the interface.** At the author's request, after the first round: a visual identity and design tokens, new pages built from shared components, breadcrumbs and ways back, log-out from every page, a self-hosted font, and the removal of the chart library. The look, including the logo and the colours, was designed by Claude Code. The API did not change. The screenshots and the video were made again.

### How the output was checked

AI output is a draft, not a result. Each step above was verified in a way that can fail:

- **Tests were run, and the numbers in [TESTING_REPORT.md](TESTING_REPORT.md) are copied from real runs.**
- **New regression tests were checked by breaking the code on purpose.** For the accessibility fixes, each fix was removed for a moment to confirm that its test fails without it.
- **The app was run for real**: against a real MongoDB server for the integration tests, and as a separate demo stack (own database, own ports) for the screenshots and video.
- **A fresh clone was built the way Render and Vercel build it**, to catch things that only work on the author's machine.
- **Screenshots were looked at**, not just generated. Several layout problems were found that way and fixed.
- **The user's own `.env` files, database and running servers were never modified.** Destructive tests ran only against throwaway databases.

### How much of the test suite came from AI

Counted from the Git history: of the 215 test declarations in the repository, 36 were in the first version, 10 arrived with the Codex commit, and 169 with the Claude Code work.

### Mistakes made along the way (and caught)

Listing these is part of being honest about the process.

| What went wrong | How it was caught | Fix |
| --- | --- | --- |
| A new integration test exposed that the update call still used a deprecated Mongoose option (`new: true`). | Warning in the test output. | Switched to `returnDocument: 'after'`. |
| An old health-check test asserted the previous exact response body and failed after the endpoint was improved. | The test run. | Rewrote the test for both the connected and disconnected cases. |
| A test that should fail fast took ten seconds because a connect option overrode the timeout. | The reported test duration. | Made the timeout a parameter. |
| Playwright selectors were ambiguous (a "Password" label also matched the "Show password" button; two "Clear" buttons on one page). | The script failed with a strict-mode error. | Used exact matching. |
| Full-page screenshots cut the sticky sidebar at the first screen height. | Looking at the images. | Captured with a viewport sized to the page. |
| The mobile status control overflowed its card, and a success banner touched the link below it. | Looking at the screenshots and video frames. | CSS fixes, committed separately. |
| A shell `printf` call wrote half a CSS rule into the stylesheet. | Reading the diff. | Removed the fragment and re-checked the diff. |
| A first video recording timed out because the app returns users to the page they asked for after login, not to the dashboard. | The recording log. | Fixed the script and recorded again. The first attempts were discarded, not shipped. |
| An early round of polish made text bigger but left much of it too light to read comfortably. | An axe scan of every screen. | Darker text colours that meet the WCAG AA contrast ratio, and new screenshots and a new video. |
| The scan script waited for an error message the form does not use, and hid the resulting timeout, so its result for that screen was not trustworthy. | Re-reading the script while checking the results. | Corrected and repeated. The repeat showed that form errors were not linked to their fields, which was then fixed and tested. |
| A new test used a check that treats every empty required field as invalid, so it failed on correct code. | The first run of the test. | Asserted the attribute that screen readers actually use. |
| In the redesign, the dashboard buttons stuck out on the narrowest phones and the filter bar at one window width. | A script that checked every screen at 15 widths. | Both rows wrap now. |
| The account button's accessible name did not contain the name shown on it. | The axe scan. | The name now comes from the button's own text. |
| Going back from an application lost the scroll position in the list. | A scripted browser check. | The position is remembered for each step in the history. |
| Form borders were slightly too faint for the contrast rule (2.9 to 1, where 3 to 1 is needed). | A new test of the design tokens. | A darker border colour. |

## 4. Code0

[Code0](CODE0_LOG.md) is the tool the assessment asks candidates to use. **No Code0 activity has been performed yet, and none is claimed.** The log contains the planned activities, the exact prompts, and the fields to fill in (date, prompt, what Code0 produced, what the author verified, outcome). It must only ever contain things that really happened.

## 5. What is not AI-generated or is not claimed

- Screenshots in [`screenshots/`](screenshots/) are captures of the running application. No image was drawn or edited. Names and companies in them are fictional.
- The demo video in [`demo/`](demo/) was recorded by driving the real application in a scripted browser. It has on-screen captions and **no voice-over**. See [DEMO_SCRIPT.md](DEMO_SCRIPT.md).
- Test results are pasted from real runs, not estimated.
- No deployment, GitHub repository or Code0 activity is claimed unless its link or evidence is present.

## 6. Risks of AI assistance, and how they were handled here

| Risk | What was done |
| --- | --- |
| Code that looks right but is wrong | Behaviour was pinned by tests, including tests against a real database, before and after each change. |
| Quietly weakened security | Security-relevant changes (auth, CORS, rate limits, error handling) were made with their own tests, and the authentication document lists what is **not** protected. |
| Over-claiming | Limitations are listed in [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md). |
| The author cannot explain their own project | A private study guide, not included in this repository, explains each part in plain language with likely questions. It only helps if the author reads the code alongside it. |
| Secrets leaking | `.env` files are ignored by Git, only `.env.example` files with placeholders are committed, and the final tree was scanned for secrets before publishing. |

## 7. Author's declaration (to be completed by the author)

Tick only what is true:

- [ ] I have read the code in this repository and can explain how it works.
- [ ] I ran the application and the tests myself.
- [ ] I completed section 1 truthfully.
- [ ] Every Code0 activity in [CODE0_LOG.md](CODE0_LOG.md) was really performed by me.

Name: ____________________  Date: ____________________
