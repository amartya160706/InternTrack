# Demo script

[![Watch the demo video](demo/poster.png)](demo/InternTrack_Demo.mp4)

## About the video

| | |
| --- | --- |
| **File** | [`demo/InternTrack_Demo.mp4`](demo/InternTrack_Demo.mp4) |
| **Length** | 3 minutes 15 seconds |
| **Format** | H.264, 1440 × 810, 3.6 MB |
| **Sound** | None. Captions on the screen explain each step. |
| **Data** | Everything in it is made up: the people, the companies and the passwords. |

**How it was made.** A script opened the real application in Chromium and used it like a person would: moving the pointer, typing and clicking. The app was connected to its real API and a real MongoDB server with a separate demo database. The captions, the visible pointer and the title cards were drawn on top while recording. No screen was mocked, and nothing was cut. The recording was shortened only at the start, by less than half a second, to remove blank frames.

## Chapters and narration

The narration is written for an optional voice-over. Each part fits its chapter when read at a calm pace, with time to breathe.

| Time | What you see | Narration |
| --- | --- | --- |
| 0:00 | Title card | "This is InternTrack, a web app for keeping track of internship applications." |
| 0:06 | Sign-in page, then registration. A short password is refused. | "If you are not signed in, you start here. I'll create a new account. When I try a password that is too short, the form says so straight away, before anything is sent. The server checks the same rules again, because a browser can't be trusted. With a longer password the account is created, and only a hash of it is stored." |
| 0:40 | An empty dashboard. Adding the first application. The dashboard again, now with a chart. | "A new account is empty: every count is zero, and there is no chart yet. So I'll add my first application. Only the company and the role are required. I'll add the link, a description and a note to follow up. After saving, it opens on its own page. Back on the dashboard it is counted, and the chart appears." |
| 1:15 | Logging out, then opening `/applications` directly | "When I log out and open a protected page, the app sends me back to sign-in." |
| 1:24 | Signing in as a user with 13 applications | "Now I'll sign in as someone who has been applying for a few months. I land on the page I had asked for. The dashboard shows thirteen applications, how far each one has got, and the most recent ones." |
| 1:44 | The list: next page, search, status filter, sorting, clear | "The list shows ten applications per page, and the API does the paging. Searching for 'engineer' finds five. With a status filter, two are left. I can sort by date, company or last update, in either direction, and clear everything with one click." |
| 2:13 | Details page, changing the status to Interview | "Here is one application, with everything stored about it. The company has replied, so I change the status to Interview in one step." |
| 2:27 | Editing the notes | "Editing uses the same form, filled in with the saved values. I'll add what to prepare for the interview, and save." |
| 2:40 | Deleting: cancel first, then confirm. An empty search result, then clear. | "Deleting always asks first, and Cancel keeps the application. When I confirm, it is gone for good and the list updates at once. My search now finds nothing, so I clear it, and twelve applications are left." |
| 3:05 | Logging out | "Finally I log out, and the token is removed from the browser." |
| 3:10 | End card | "Thanks for watching. The code and the documentation are in the repository." |

## Adding a voice-over (optional)

1. Play the video without sound and read the narration aloud while recording yourself with any recorder: a phone, Audacity or your system's sound recorder. Save it as `voiceover.m4a` next to the video. An `.mp3` or `.wav` file works as well.
2. Combine the two with [ffmpeg](https://ffmpeg.org/). The picture is copied without losing quality:

   ```bash
   cd docs/demo
   ffmpeg -i InternTrack_Demo.mp4 -i voiceover.m4a \
          -map 0:v -map 1:a -c:v copy -c:a aac -movflags +faststart \
          InternTrack_Demo_voiceover.mp4
   ```

3. Watch the result from start to finish before sharing it.

If the narration is shorter than the video, the rest of the video simply stays silent.

## Presenting live instead

The chapters and narration above also work as a script for a live demo. Before you start:

- Run `npm run dev`, and open the app at http://localhost:5173 on the sign-in page.
- Create a second account with about ten made-up applications beforehand, so that search, filters and paging have something to show. Never use real recruiters' names or your own applications.
- Close other tabs and turn off notifications.
- Keep this video open in another window. If the network or the database lets you down, show the video and carry on.
