# Known limitations

This is an honest list of what InternTrack does not do, or does only partly. Each item says why it is that way and what the next step would be. Nothing here is a hidden bug. These are scope choices and trade-offs, and a reviewer should hear about them from the author first.

## Security and accounts

| # | Limitation | Why it is this way | Next step |
| - | --- | --- | --- |
| 1 | The login token lives in `sessionStorage`, which JavaScript can read. A cross-site scripting (XSS) bug would expose it. | The front end and API are on different domains. A header token avoids cross-site cookie settings and removes CSRF risk. React escapes output, no `dangerouslySetInnerHTML` is used, and the API sends security headers, but the exposure is still real. | Move to an `httpOnly`, `Secure`, `SameSite` cookie, ideally with both apps under one parent domain, and add CSRF protection. |
| 2 | Signing in is **per browser tab**. Opening the app in a new tab asks for a login again, and closing the tab ends the session. | `sessionStorage` is private to a tab. This was chosen over `localStorage` to shorten how long a token sits in the browser. | Use the cookie approach above, or `localStorage` with a shorter token lifetime plus refresh tokens. |
| 3 | There are no refresh tokens and no server-side logout. "Log out" deletes the token in the browser only. A copied token keeps working until it expires (1 day) unless the account is deleted. | Keeps the API stateless and small. | Short-lived access tokens plus rotating refresh tokens stored server-side, so a session can be revoked. |
| 4 | Registration tells a visitor that an email already has an account (`409`). | Telling someone why registration failed is far friendlier than a silent failure, and this app holds no sensitive public profile. Login is protected against enumeration; registration is not. | Send a "you already have an account" email instead, which needs email delivery. |
| 5 | No email verification, no password reset, no password change, no account deletion, no two-factor login. | Outside the assessment scope and each one needs an email service or more screens. | Email service (for verification and reset links), then a settings page for password change and account deletion. |
| 6 | The password rule is a minimum length (10) only. There is no check against lists of leaked passwords. | Length is the most useful single rule, and a breach-list check needs an external service. | Add a breached-password check. |
| 7 | Rate limits are kept in the server's memory and are per IP address. They reset on restart and are not shared if the API ever runs on more than one instance. People behind one shared IP (a campus network) share one quota. | Simple and dependency-free. | A shared store such as Redis, plus per-account limits on login. |
| 8 | The static front end sends `X-Content-Type-Options`, `X-Frame-Options` and `Referrer-Policy`, but **no Content-Security-Policy**. | A strict policy has to be tested against the deployed app, and there is none yet. The front end loads nothing from other sites, so the policy can be short. The API does send Helmet's default policy. | Add a tested CSP header in `client/vercel.json`. |

## Product features that are not built

- **No history.** An application has one status. There is no timeline of when it changed.
- **No reminders or calendar.** Interview dates live in the free-text notes.
- **No attachments.** Resumes and cover letters are not stored.
- **No import or export.** Data cannot be exported to CSV or imported from a spreadsheet.
- **No undo for delete.** Deletion is permanent after the confirmation dialog.
- **No duplicate detection.** The same company and role can be added twice.
- **Search covers company and role only.** It does not search notes or job descriptions, and it is a substring match with no typo tolerance.
- **No bulk actions** such as changing the status of several rows at once.
- **No question before leaving a form.** Going to another page discards what was typed and not saved.
- **One theme.** The interface is light and does not follow a dark setting of the device.
- **English only.** Dates follow the browser locale, text does not.

## Technical limitations

| Area | Limitation |
| --- | --- |
| Search at scale | Search uses a regular expression that cannot use an index. It only scans one user's rows, so it is fine for hundreds of applications but not for millions. |
| Paging at scale | Offset paging (`skip`/`limit`) gets slower on very deep pages of very large collections. |
| Testing | There are **no browser end-to-end tests in the repository**. The API is covered by integration tests against a real MongoDB server, and the React app by component and flow tests in jsdom. The screenshots and the demo video were produced by scripted browser sessions against the real app, which is evidence that the flows work but is not an automated regression suite. |
| Accessibility | Every screen passes an automated scan on desktop and phone (axe-core, WCAG 2.2 AA rules), and keyboard use, focus and form errors are covered by tests. It has **not** been tested with a real screen reader or by people who rely on one. |
| Monitoring | Logs go to standard output. There are no metrics, tracing or alerts. |
| Backups | Atlas's free tier (M0) has no automated backups. Anything that matters should be exported by hand or the cluster upgraded. |
| API URL | `VITE_API_URL` is compiled into the front end. Pointing the app at a different API means rebuilding it. |
| Browser history | After an edit is saved, Back shows the same application once more before it returns to the list. |
| Dates | An application date is a calendar day (stored as midnight UTC). There is no time of day, and no check that a date is plausible. |
| Continuous integration | A GitHub Actions workflow is included, but it can only be confirmed working after the first push to GitHub. |

## Hosting limitations

- **Cold starts.** The free Render tier stops the API after about 15 minutes without traffic. The next request waits roughly a minute while it starts. The front end shows a loading state during that time, but the first sign-in after a pause will feel slow.
- **Atlas network access.** Render's free tier has no fixed outgoing IP address, so the Atlas access list has to allow `0.0.0.0/0`. The database is still protected by its username and password, but this is wider than ideal. A paid Render plan with a static IP, or Atlas private networking, would allow a tight allow-list.
- **Slow hashing on a small CPU.** Password hashing (bcrypt cost 12, pure JavaScript) took about 0.65 seconds on the development machine. A free-tier server has a fraction of a CPU, so registration and sign-in will take noticeably longer there. This was not measured on the host. If it is too slow, lower the cost to 10 or use native bcrypt.
- **Free-tier capacity.** Atlas M0 is limited to 512 MB of storage and shared resources. Plenty for this project, not for production use.

## What this list is for

A project is easier to trust when its author knows where its edges are. If a question comes up in a review, the answer to "does it handle X?" should be either a test that proves it or an item on this list.
