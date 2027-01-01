# Running the site

The site is plain HTML, CSS, and JavaScript, so there is nothing to build. Every save to `main` is checked, then published in a minute or two.

## Where to change what

You can change most things on the admin page (https://jessicaqren.github.io/admin/) or by editing the file on GitHub. Each file in `content` starts with a note on how to write in it.

### Often

| What | Admin page | File |
|---|---|---|
| Now | Now | `content/now.js` |
| Guestbook entries (hide, show again, delete) | Guestbook | Kept in Firebase, not here |
| Media consumed | Media consumed | `content/media.js`, `content/covers.js`, pictures in `covers` |

### Somewhat often

| What | Admin page | File |
|---|---|---|
| Thoughts | Thoughts | `content/thoughts.js` |
| Résumé | Résumé | `content/resume.js` |

### Occasionally

| What | Admin page | File |
|---|---|---|
| Art | Art | `content/art.js`, pictures in `art` |
| Research list | Research | `content/projects.js` |
| Project list | Projects | `content/projects.js` |
| Contact links | Résumé | `content/settings.js` |
| Front page sentence, Guestbook form, menus | | `index.html` |
| A year, hour by hour | | Words in `index.html`, numbers in `projects/hours/hours-data.js` |
| Mostly movies | | `projects/movies/movies.html` and `movies-data.js` |
| Puzzles | | `code/puzzles.js` |
| Colors and fonts | | `code/site.css` |
| How it looks on phones | | `code/phone.css`, and the end of `projects/movies/movies.css` |
| Page titles and descriptions in search and link previews | | `content/pages.js` |
| Tab icon, link preview picture | | `favicon.ico` and `apple-touch-icon.png`, `preview.png` |

## How it works

- `code/site.js` fills the pages from `content` and shows the one named in the address, such as `/art`. While publishing, `scripts/pages.mjs` makes a copy of `index.html` for each address, with its own title and description from `content/pages.js`.
- In `code`, a page's script and look share a name: `guestbook.js` and `guestbook.css`. `code/visits.js` counts visits.
- `admin` is the admin page. `site-file.js` reads and changes `content`, `tracker.js` reads the tracker, and `github.js` saves.
- `scripts/update.mjs` is the daily update, and `scripts/check.mjs` is the check before publishing. `.github/workflows` runs them.
- `updates.json` says which updates are on, and what they have already added.
- `firestore.rules` says who can read and write in Firebase.

To see the site on your computer before saving, run `python3 -m http.server` in the main folder (the one above this) and open http://localhost:8000.

## Setting it up

Steps 1 to 4 put the site live, and were done on December 29, 2026. Steps 5 to 7 are automatic updates, which can wait. Each one is separate.

### 1. Put the site on GitHub
1. Install GitHub Desktop from https://desktop.github.com and sign in.
2. Choose **File > Add Local Repository** and pick the main folder. It isn't a repository yet, so choose **create a repository** in the message that appears. Keep the name `JessicaQRen.github.io`, and leave **Git ignore** and **License** at None.
3. Choose **Publish repository**. Untick **Keep this code private**.
4. On GitHub, open the repository's **Settings > Pages**. Under **Source**, choose **GitHub Actions**.
5. The first **Publish** under **Actions** may have failed, because step 4 hadn't been done yet. Open **Publish** and choose **Run workflow**. The site is at https://jessicaqren.github.io.

### 2. Make a key for the admin page
1. Open https://github.com/settings/personal-access-tokens/new.
2. Under **Repository access**, choose **Only select repositories**, then `JessicaQRen.github.io`.
3. Under **Permissions**, add **Contents** and **Actions**, and set both to **Read and write**. Add nothing else.
4. Choose an expiration date, generate the key, and copy it. GitHub shows it once.

### 3. Open the admin page
Go to https://jessicaqren.github.io/admin/. Paste the key and choose a password. The key is stored encrypted on that device only, so repeat this step on your phone. If you lose a device, delete the key on GitHub.

### 4. Guestbook and visitors
Do this before you share the site. Until then, the Guestbook says that its entries didn't load.
1. At https://console.firebase.google.com, create a project on the free Spark plan.
2. Under **Databases & Storage > Firestore**, create a database in production mode.
3. Under **Security > Authentication > Sign-in method**, turn on **Email/Password**. Under **Users**, add yourself, then copy your **User UID**.
4. Copy `firestore.rules` into the **Rules** tab in Firestore, replace `YOUR-USER-ID` with that UID, and publish.
5. In **Project settings**, add a web app. Copy its `projectId` and `apiKey` into **Guestbook** on the admin page. Both are meant to be public. If GitHub emails you about a Google API key, close the alert.
6. Sign the Guestbook with an image, reload, then delete the entry from the admin page.
7. Open the site in a private window, look at a few pages, then check **Visitors** on the admin page.

To see when a link you sent is opened, add a name to it: `https://jessicaqren.github.io/research?from=cornell-lab`.

### 5. Listening on Now, from Spotify
Puts your last three songs under Listening on Now, and leaves the podcast. Needs Spotify Premium. On the admin page, open **Updates** and follow **Connect Spotify**. Then turn it on and choose **Run now**. Spotify ends the sign-in after six months, so repeat this twice a year.

### 6. The tracker
Media consumed can take its titles from your time tracker in two ways.

**Paste it (Excel, Numbers, or Google Sheets).** On the admin page, open **Media consumed**, copy the rows with their headings, and paste them under **Add from the tracker**. It lists only what is new, and you can correct titles before saving. This way also reads dark gray cells as recommended.

**Every day, by itself (Google Sheets only).**
1. Keep media on a tab of its own, with nothing private on it.
2. In Google Sheets, open **File > Share > Publish to web**. Choose that one tab, not the entire document, and **Comma-separated values (.csv)**. Copy the link.
3. In this repository, open **Settings > Secrets and variables > Actions** and add a secret named `TRACKER_LINK` with that link.
4. On the admin page, open **Updates**, turn on the tracker, and choose **Run now**.

A CSV file has no colors, so mark recommendations in a column of their own.

Either of these layouts works. Extra columns are ignored.

| Date | Kind | Title | Note | Recommend |
|---|---|---|---|---|
| 1/3/2027 | Book | Barons | # | yes |

| Date | Books | Films | TV |
|---|---|---|---|
| 1/3/2027 | Barons # | | Shameless S3 ! |

- The date can also be a month, such as January 2027. An empty date means the same as the row above.
- The marks are the ones in your 2026 key: `#` reconsumed, `*` did not finish, `!` still consuming. Leave a space before `!`.
- A title you rename or remove on the site stays that way. The tracker never removes anything.
- New titles say "Missing poster" until you add one.

### 7. Media consumed, from Letterboxd
On the admin page, open **Updates**, turn on Letterboxd, and choose **Run now**. If the tracker is on too, a film that is in both for the same month is added once.

## Good to know
- The repository is public, and so is its history. Anything you remove from the site can still be found there.
- Every save is checked first. If a check fails, the site stays as it was.
- GitHub pauses the daily update after 60 days without a change to the repository. **Updates** shows a button to turn it back on.
- For your own address, use **Settings > Pages > Custom domain**. The admin page moves with it: set it up on each device again, and add the new address as a redirect URI in Spotify.
- The log in `projects/hours/hours-data.js` is complete: 8,760 hours, January 1 to December 31, 2026. If you correct an hour, `NOTE_LENGTHS`, `LINKS`, `WORDS`, and `COMMON` there and the figures written into the hour project in `index.html` may change too.
