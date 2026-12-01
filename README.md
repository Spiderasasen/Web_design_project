# Codefolio — Chronos class project

## Accounts

The frontend keeps the simple username/password login and create-profile screens:

- GET `/accounts` to find an account and compare its password in the browser.
- POST `/account` to create a profile.
- GET `/account/:accountId` to refresh the signed-in profile.
- Logout clears this tab’s saved profile information.

This is the classroom demo system requested, without tokens or a separate `/login` endpoint. Passwords are not stored in browser session storage. The API address remains `chronos.cs.elon.edu/ddiaz11/api`, configured in `scripts/api-config.js`.

## Repositories and languages

Log in and open **Repositories**. Add a name, optional description, and comma-separated languages, for example:

```text
Weather dashboard
A weather app for class.
JavaScript, HTML, CSS
```

The repository list shows its language tags. **Edit languages / details** updates an existing project. Search checks repository names, descriptions, and language names; the language dropdown filters projects by a linked language.

The Languages page shows each language with the projects using it. The homepage counts and most-used language update from the saved account.

Language percentages are based on language links, not measured source-code bytes: if one project uses Python and SQL and another uses Python, there are three links. Python has two (66.7%) and SQL has one (33.3%). Repeating a language within one project counts once, and language names are matched without case differences.

Older repositories saved only as names are preserved with no linked languages. Use Edit to tag them. Existing imported account percentages remain until the first project-language save; after that, the breakdown is calculated from known repository links, so languages on untagged old projects cannot be counted yet.

## Compatibility with older Chronos backends

If the new repository POST/PUT route returns 404, the frontend first verifies that GET `/account/:accountId` works, then saves the repository objects and calculated language percentages using the original PUT `/account/:accountId` route. Other failures do not trigger this fallback. The existing username and password fields are preserved for the original update controller.

For this compatibility fix, upload `scripts/api.js` and `scripts/dashboard.js`. A missing account or missing account-update route is reported separately. The older backend must accept repository objects in its existing account update body, as the original supplied service did. This fallback has local logic checks; live Chronos has not been verified.

## New backend routes

| Method | Path | Result |
| --- | --- | --- |
| POST | `/account/:accountId/repositories` | Add a repository; return the updated account, status 201 |
| PUT | `/account/:accountId/repositories/:repositoryId` | Edit repository name, description, and languages; return updated account |
| GET | `/account/:accountId/repositories` | Repository objects including their language arrays |
| GET | `/account/:accountId/languages` | Calculated language percentages |

The write body is `{ "name": "Weather dashboard", "description": "A weather app", "languages": ["JavaScript", "HTML", "CSS"] }`.

Repository objects contain `repositoryId`, `name`, `description`, and `languages`. The account also contains `accountLanguages` (percentages) and `accountLanguageCounts` (number of projects using each language). Duplicate project names within an account are rejected. Blank names, empty language lists, and invalid values receive an error message.

The existing account GET, POST, PUT, and DELETE routes remain available. The simple local backend now matches the public Chronos account flow instead of the older token-based implementation.

## Upload to Chronos

Upload these updated backend files to the matching backend folders, then restart the Node process:

- `app.js`
- `models/Account.js`
- `services/accountServices.js`
- `controller/accountController.js`

Updated frontend files are `repositories.html`, `languages.html`, `scripts/dashboard.js`, and `styles/repos.css`. Keep the rest of the working frontend files, including the account API scripts.

Express accepts both `/account/...` and `/ddiaz11/api/account/...`, allowing a Chronos proxy that removes or retains the prefix. No live server upload is performed by editing the local files.

## Saving data

The backend writes `data/accounts.json` inside the backend folder. It creates the directory automatically and must have permission to write there. Do not replace that file when deploying later code updates. It contains the classroom account records and must not be served as a public static file.

Use the `ACCOUNT_FILE` environment variable to choose another location. Accounts, repositories, and language links survive restarts. The demo bob account is seeded when there are no saved accounts.

The frontend’s old `data/accounts.json` is unused. The heatmap remains sample activity because the backend does not provide contribution history.

## Local checks

`node integration/check-repositories.mjs` starts a temporary test backend and runs real HTTP and Chrome checks, with a separate temporary account file. By default it checks the applied files in your backend folder. Set `BACKEND_TEST_DIR` to check another backend folder.

It checks adding/editing projects, duplicates and bad input, counting language links, reload and restart persistence, both API prefixes, login/registration, filtering, and mobile layout. It stops the test server and deletes only its temporary account file afterward. This script uses this computer’s bundled Playwright and Chrome paths.

The older `check-api.mjs` and `check-frontend.mjs` belong to the earlier token-based integration and are not checks for this version.

For manual local use, `start-local.ps1` serves both projects at localhost:9004. Temporarily set `window.CODEFOLIO_API_URL = "";` in `scripts/api-config.js` for that local setup; keep the Chronos address when uploading the frontend.

## Interactive heatmap

The Activity page now has a year selector (this year and the previous two), personal/example views, selectable day details, and Log activity today / Undo today buttons. Totals, active days, longest streak, best day, and daily average are calculated from the selected year. Color intensity follows the activity count. Future dates remain empty; leap years and weekday alignment are handled automatically.

Personal activity is manually recorded in localStorage, namespaced by API address and account ID; guest activity has its own key. It survives refreshes and logging out on the same browser. It is not synced to the backend or GitHub, and clearing browser site data removes it. The example view is separate and never changes personal records. Logging while viewing an example switches to personal activity for today.

To deploy this heatmap update, upload `heatmap.html`, `scripts/app.js`, `styles/heatmap.css`, and `scripts/dashboard.js`. No backend update is needed. `node integration/check-heatmap.mjs` runs the browser checks with a temporary backend data file.
