# Code0 development log

On 20 December 2026, Codex operated the Frigga Code0 extension (`frigga.code0`, displayed as CodeZero) in VS Code with Copilot as the chat provider. Each prompt described one behavior and asked for a test design. The screenshots contain the full prompts and responses. Codex separately reviewed the code and ran the checks below. These are automated checks. Personal review by the applicant is still pending.

## 1. Can an edit and a delete both succeed?

[Code0 exchange](evidence/race.jpg) · [Express routes](../server/applications.js) · [Integration tests](../test/api.test.js)

Code0 distinguished an early revision check from the conditional database write. Both requests can read the same version, so the MongoDB filter must still match the revision when the write executes.

The suggested 404 or 409 for a losing write did not match the route. A stale revision returns 412. Only an initial lookup of an already deleted record returns 404. The test sends PUT and DELETE with the same ETag concurrently and reads MongoDB directly.

- If PUT succeeds with 200, DELETE must return 412 and the edited notes must survive at revision 1.
- If DELETE succeeds with 204, PUT must return 404 or 412 and the document must be absent.

The test passed. The scheduler chooses the winner, so one run exercises one ordering.

## 2. When does a follow-up become due?

[Code0 exchange](evidence/follow-ups.jpg) · [Analytics](../src/analytics.js) · [Date tests](../test/analytics.test.js)

Code0 proposed December 26 as the reset date. One fixture records a contact that day. Another records a return from Online Assessment to Applied at 23:45 local time, after an older contact. The test supplies the local date directly to `insights`. Neither fixture appears on January 1. Each appears with seven days elapsed on January 2.

All three analytics tests passed in both time zones. To reproduce in PowerShell, run these commands in a new terminal at the project root.

```powershell
$env:TZ = 'Asia/Kolkata'
node --test test/analytics.test.js
$env:TZ = 'America/New_York'
node --test test/analytics.test.js
```

## 3. Does logout affect a second login?

[Code0 exchange](evidence/sessions.jpg) · [Session handling](../server/app.js) · [Integration tests](../test/api.test.js)

Code0 proposed two independent agents and replaying the original cookie. The test verifies the two signed tokens have different IDs and both sessions initially work. After logout, replaying the first cookie gives 401 while the second session still gets 200. The database contains only the first ID of the pair in the revocation collection. All assertions passed.

## Reproduce the checks

After [setup](../README.md), run `npm test` from the project root. All 17 tests passed locally, including the three additions. The integration tests use a temporary MongoDB database. No application behavior needed to change.
