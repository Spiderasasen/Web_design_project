# Codefolio — simple Chronos class project

The frontend uses the original account routes at `chronos.cs.elon.edu/ddiaz11/api`:

- Login: GET `/accounts`, find the entered username, and compare its `accountPassword` in the browser.
- Registration: check the list for duplicate usernames, then POST `/account` with `accountUsername`, `accountPassword`, `accountRepositories: []`, and `accountLanguages: {}`.
- Success: remember the account ID and profile data for the tab, and open the homepage.
- Dashboard refresh: GET `/account/:accountId`.
- Logout: clear the tab’s saved profile data.

This keeps the username/password login and create-account screens without a `/login` route, token, or server session. It is a classroom demo with client-side credential checking, not secure authentication. Passwords are not kept in session storage.

Upload the updated HTML and scripts folders to Chronos. The server must expose the original GET `/accounts` route with the accountUsername and accountPassword fields, public GET `/account/:accountId`, and POST `/account` with the field names above. A version of the backend that hides passwords or requires tokens will not support this demo flow.

New profiles start empty and appear in the backend’s accounts list. If the backend uses its original in-memory array, restarting it removes newly created accounts. The sample heatmap remains unchanged.

The API address is configured in scripts/api-config.js. The scheme follows the page. When the frontend is hosted separately, the backend must allow its origin.

The files in integration/ and the separate locally edited backend are from the earlier token-based implementation. Their previous tests do not verify this simplified Chronos mode. The frontend now targets your original deployed account routes.
