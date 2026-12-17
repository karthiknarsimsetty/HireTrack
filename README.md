# HireTrack

HireTrack helps a job seeker manage applications, upcoming interviews, deadlines and feedback. Each signed-in user has a private workspace.

![Dashboard with 48 fictional applications](docs/dashboard.png)

[Phone preview](docs/mobile.png) · [Code0 review worksheet](docs/CODE0.md) · [Postman collection](docs/HireTrack.postman_collection.json)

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
2. Open the row menu and select **Schedule interview**. Choose a round and local time. Open the bell to check reminders over the next seven days.
3. In **Applications**, search by company, role, location or notes. Filter by status and sort by date, company or deadline. **Export CSV** includes all matches across pages.
4. Switch to **Board**. Drag a card to a status or open it and choose a status in the editor. Moving into or out of interview scheduling opens the form. Saving another status clears the appointment. Store any historical feedback in notes first.
5. Select a dashboard metric to see its applications. In **Analytics**, change the date range or select a status. Try the light and dark themes.
6. Sign out and register a second user to verify that the first account’s records stay private.

**How to read the numbers.** Offers count applications marked Selected. Interviews count records currently marked Interview Scheduled, including past appointments awaiting an outcome. Weekly figures use the application date in the last seven calendar days. The small charts use rolling three-day counts across 14 days. The large chart counts applications per day. Changing a status moves the record between groups without rewriting its application date.

## Implementation

| Area | Files and design |
| --- | --- |
| Server | `server/index.js` starts Node, Express and Mongoose. One origin serves the API and either Vite middleware or the production React bundle. |
| Identity | `server/app.js` signs a 24-hour JWT in an HttpOnly, SameSite=Lax cookie. Logout records the token ID until expiry. Login and registration are rate-limited. Passwords are hashed with bcrypt at cost 12. |
| Data | `server/models.js` defines users, applications and expiring revocations. The compound index supports owner-scoped, newest-first queries. |
| Validation | `server/validation.js` checks fields with strict Zod schemas. The server always takes the owner from the session. Date-only fields use YYYY-MM-DD. Interview timestamps use UTC and display in the browser’s time zone. |
| UI | React, Vite, Tailwind CSS and custom styles. Axios handles same-origin requests. Lucide supplies controls and Recharts renders the lazy-loaded charts. Shared statuses and interview types live in `shared.js`. |
| Scope | The browser holds one user’s application list for filtering, pagination and statistics. Larger datasets would benefit from server-side pagination and aggregation. Reminders appear inside the app. There is one scheduled interview per application. |

## HTTP API

Write requests take `application/json`. Send `{}` for logout and DELETE. Keep the session cookie between calls. Use the Postman collection runner to see example payloads.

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

The API returns a JSON message with 400 for invalid input, 401 for missing or invalid sessions, 404 for unknown or inaccessible records, 409 for duplicate email, 415 for unsupported request types and 429 for excess authentication attempts.

## Verification

- `npm test` runs five Node and Supertest integration tests in an isolated MongoDB instance. Tests include cross-user reads, updates and deletion, bcrypt checks, invalid inputs, logout token replay, scheduling and expiring demo data.
- `npm run test:browser` builds the frontend and runs a Playwright workflow in installed Google Chrome with a temporary database. It covers account flows, CRUD, scheduling, search, chart controls, reminders, CSV escaping, board moves, dark mode and layout widths from 320 to 1280 pixels.
- Import the [Postman collection](docs/HireTrack.postman_collection.json) and run all 12 requests in order with cookie handling enabled. It creates a random test user and deletes its sample application. The test account remains in that database. Run it against a development database only.
- `npm run build` builds the frontend into `dist`. `npm audit` reviews the dependencies in the project lockfile.

During local verification all five integration tests, the browser workflow and all twelve Postman assertions passed. The collection was run with Newman. The browser workflow also caught an early production bundle startup error. Lazy-loading the dashboard charts removed the circular import and the built bundle passed the same workflow.

## Use another MongoDB instance or prepare a deployment

Copy `.env.example` to `.env` locally, or configure environment variables on the server. Keep all credentials outside Git.

- Set `MONGODB_URI` to your own MongoDB or Atlas connection string including the database name. Use a separate database for development.
- Set `JWT_SECRET` to a fresh high-entropy secret. Generate one with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
- For production, set `SECURE_COOKIE=true`, serve over HTTPS, allow the host to set `PORT`, and run `npm ci`, `npm run build`, then `npm start`. Deploy the combined Express and React service. Configure proxy trust for your hosting environment before relying on IP-based rate limiting behind a proxy.

## Before submission

Complete the [Code0 worksheet](docs/CODE0.md) with genuine interactions and review the Git history and screenshots for private information. The application previews show fictional records. Only publish after reviewing the files.

Inter is bundled under the [SIL Open Font License](public/Inter-LICENSE.txt). Selected company icon paths in `src/icons.json` come from [Simple Icons](https://simpleicons.org/) v16.41.0. Company marks identify sample employers and belong to their respective owners.
