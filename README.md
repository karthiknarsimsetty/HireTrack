# HireTrack

Job seekers often track interviews in a calendar, feedback in email and deadlines in a spreadsheet. HireTrack brings these details together in one private workspace per person. It uses MongoDB, Express, React and Node.js.

**Core features** include a searchable list and drag-and-drop board, interview scheduling, application timelines, deadline reminders, charts and CSV export.

![Dashboard with 48 fictional applications](docs/dashboard.png)

[Phone preview](docs/mobile.png) · [Application timeline](docs/timeline.png) · [Postman collection](docs/HireTrack.postman_collection.json)

## Run locally

Use Node.js 22.13 or newer and npm. Open a terminal in this folder.

```sh
npm ci
npm run dev
```

Open [HireTrack](http://127.0.0.1:5173). In Windows PowerShell, use `npm.cmd` if script execution is restricted. If dependencies are already installed, run only the second command. Stop the server with Ctrl+C.

The first launch downloads a real MongoDB 8.0.14 executable through `mongodb-memory-server-core`. The Windows download is about 755 MB. The first run needs internet access unless the binary is cached. Development stores data in `.local/data` with WiredTiger. The local session secret is created in `.local/session.key`. Both are excluded from Git. The local database binds to loopback without authentication. Use a trusted development machine and sample data.

The first visit in development opens 48 fictional applications. The avatar menu offers **Create account** and **Sign in**. A new account starts empty. Sample workspaces expire after 24 hours. Sign out to reach **Try a sample workspace** again. Production has no demo route.

## Walkthrough

1. Add an application. Include the next deadline, a job posting link and notes if available.
2. Open the row menu and select **Schedule interview**. Choose a round and local time. The bell lists overdue deadlines and actions for today and the next six local calendar days, in order.
3. In **Applications**, search by company, role, location or notes. Filter by status and sort by date, company or deadline. **Export CSV** includes all matches across pages.
4. Switch to **Board**. Drag the card to **Selected**, then save. On a phone, use the status field instead. Open the card again and select **Timeline**. The scheduled interview remains in the history and disappears from reminders.
5. Select a dashboard metric to see its applications. In **Analytics**, change the date range or select a status. Try the light and dark themes.
6. Sign out and register a second user to verify that the first account’s records stay private.

**How to read the numbers.** Offers count applications marked Selected. Interviews count records currently marked Interview Scheduled, including past appointments awaiting an outcome. Weekly figures use the application date in the last seven calendar days. The small charts use rolling three-day counts across 14 days. The large chart counts applications per day. Changing a status moves the record between groups without rewriting its application date.

## Two problems this design solves

**Keeping the interview record.** A new status used to erase the last meeting. The API now records status, round and appointment changes in the same MongoDB document as the application. Changing notes leaves the timeline unchanged. A record created before this feature starts with its last known state. Missing history cannot be recovered.

**Preventing lost edits.** Open the same application in two tabs. Save a change in the first, then try saving the old form in the second. The second tab keeps its draft open and offers **Reload latest**. Copy any unsaved notes before reloading. MongoDB checks the owner, document ID and revision in the write itself. Only one write can succeed for the same revision.

![An application timeline after a status change](docs/timeline.png)

## Implementation

| Area | Files and design |
| --- | --- |
| Server | `server/index.js` starts Node, Express and Mongoose. One origin serves the API and either Vite middleware or the production React bundle. |
| Identity | `server/app.js` signs a 24-hour JWT in an HttpOnly, SameSite=Lax cookie. Logout records the token ID until expiry. Login and registration are rate-limited. Passwords are hashed with bcrypt at cost 12. |
| Data | `server/models.js` defines users, applications and expiring revocations. The compound index supports owner-scoped, newest-first queries. |
| Application workflow | `src/useApplications.js` handles loading, saving and deleting. `server/applications.js` checks ownership and revision, validates input and updates the timeline. |
| Validation | `server/validation.js` checks fields with strict Zod schemas. The server always takes the owner from the session. Date-only fields use YYYY-MM-DD. Interview timestamps use UTC and display in the browser’s time zone. |
| UI | React, Vite, Tailwind CSS and custom styles. Axios handles same-origin requests. Lucide supplies controls and Recharts renders the lazy-loaded charts. Shared statuses and interview types live in `shared.js`. |
| Scope | The browser holds one user’s application list for filtering, pagination and statistics. Larger datasets would benefit from server-side pagination and aggregation. Reminders appear inside the app. There is one scheduled interview per application. |

## HTTP API

Write requests take `application/json`. Send `{}` for logout and DELETE. Keep the session cookie between calls. For PUT and DELETE, send the latest individual record's ETag in `If-Match`, including the double quotes. For example, revision 0 uses `If-Match: "0"`. The Postman collection handles this automatically.

| Method | Route | Success |
| --- | --- | --- |
| POST | /api/auth/register | 201 with user profile |
| POST | /api/auth/login | 200 with user profile |
| GET | /api/auth/me | 200 with current profile |
| POST | /api/auth/logout | 204 |
| GET | /api/applications | 200 with an array |
| POST | /api/applications | 201 with saved application |
| GET | /api/applications/:id | 200 with one record |
| PUT | /api/applications/:id | 200 with replacement form values |
| DELETE | /api/applications/:id | 204 |

The API returns a JSON message with 400 for invalid input, 401 for missing or invalid sessions, 404 for unknown or inaccessible records, 409 for duplicate email, 412 for a stale revision, 415 for unsupported request types, 428 for a missing revision and 429 for excess authentication attempts.

## Verification

- `npm test` runs eight Supertest integration tests with isolated MongoDB and two reminder tests. They cover cross-user requests, hashing, validation, logout replay, scheduling, expiring demo data, simultaneous writes, legacy records and calendar boundaries.
- `npm run test:browser` builds the frontend and runs a Playwright workflow in installed Google Chrome with a temporary database. It covers account flows, CRUD, scheduling, search, chart controls, reminders, CSV escaping, board moves, dark mode and layout widths from 320 to 1280 pixels.
- Import the [Postman collection](docs/HireTrack.postman_collection.json) and run all 12 requests in order with cookie handling enabled. It creates a random test user and deletes its sample application. The test account remains in that database. Run it against a development database only.
- `npm run build` builds the frontend into `dist`. `npm audit` reviews the dependencies in the project lockfile.

Local verification passed all ten tests, the browser workflow and thirteen Postman assertions across twelve requests using Newman. The browser workflow also caught an early production bundle startup error. Lazy-loading the dashboard charts removed the circular import. The [GitHub Actions workflow](.github/workflows/checks.yml) runs the tests and builds the frontend for the browser check on pushes and pull requests.

## Use another MongoDB instance or prepare a deployment

Copy `.env.example` to `.env` locally, or configure environment variables on the server. Keep all credentials outside Git.

- Set `MONGODB_URI` to your own MongoDB or Atlas connection string including the database name. Use a separate database for development.
- Set `JWT_SECRET` to a fresh high-entropy secret. Generate one with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
- For production, set `SECURE_COOKIE=true`, serve over HTTPS, allow the host to set `PORT`, and run `npm ci`, `npm run build`, then `npm start`. Deploy the combined Express and React service. Configure proxy trust for your hosting environment before relying on IP-based rate limiting behind a proxy.

## AI development experience

Codex assisted with implementation, refactoring and automated tests. Code0 is installed. Its development sessions and independent review notes are pending. The [Code0 worksheet](docs/CODE0.md) lists proposed tasks and the evidence to record for each one. The screenshots above show fictional application data.

Inter is bundled under the [SIL Open Font License](public/Inter-LICENSE.txt). Selected company icon paths in `src/icons.json` come from [Simple Icons](https://simpleicons.org/) v16.41.0. Company marks identify sample employers and belong to their respective owners.
