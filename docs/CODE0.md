# Code0 review and evidence log

**Status** — The VS Code extension `frigga.code0` v2.3.4 was installed. The current implementation was built with Codex. Code0 sign-in, prompts, responses and interaction screenshots remain pending. The prompts below are proposed review tasks. No Code0 contribution has been recorded yet.

## Collect evidence

1. Open this project folder in VS Code. Open the [Code0 extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0), sign in to Frigga and select a chat provider. Review the organisation and sharing settings before indexing any repository. Keep secrets, database files and private records out of prompts.
2. Run each review below against the indicated source files. Ask a follow-up if the proposed change is unclear. Save screenshots of the real exchanges with sensitive information removed.
3. Inspect the resulting diff, make a decision and reproduce the relevant test. Record what you accepted, adapted or rejected and why. A review can result in no code change.
4. For public evidence use only reviewed, redacted files. Store originals in the ignored `docs/evidence/private/` folder. Check each screenshot before adding a relative link to the log.

## Suggested prompts

| Topic | Prompt to try | Independent check |
| --- | --- | --- |
| Authentication | Review server/app.js and validation.js. Trace registration, cookie issuance and revocation. Suggest a regression test for a failure that is still uncovered. | Run npm test. Check duplicate registration, a wrong password and replay of a logged-out cookie. |
| MongoDB | Review server/models.js and server/demo.js. Explain the owner index and TTL fields. Identify one inconsistent state the database might accept and propose a test. | Compare the schema with the Zod rules and verify a proposed change against a temporary database. |
| REST API | Follow a PUT request through server/app.js. Could another user modify the record or inject an owner field? Propose a minimal improvement with expected HTTP codes. | Check 400 and 404 cases in test/api.test.js and run the Postman collection. |
| React | Review src/Forms.jsx and src/main.jsx. Identify one improvement to error recovery or keyboard navigation. Explain how to demonstrate it on mobile. | Try invalid fields, the Escape key and a failed save. Recheck the browser workflow after changes. |
| Testing and debugging | Review test/browser.mjs. Find a missing edge case involving interview time zones, a board move or CSV escaping. Suggest a small failing test before changing the implementation. | Run the new check, inspect the failure, then run npm test and npm run test:browser after any fix. |

## Record actual work

| Date and topic | Code0 suggestion | What I checked | Decision, file or commit | Result and screenshot |
| --- | --- | --- | --- | --- |
| Authentication | Pending | | | |
| MongoDB | Pending | | | |
| REST API | Pending | | | |
| React | Pending | | | |
| Testing | Pending | | | |

## Interview preparation

Be ready to demonstrate how an account is authenticated, how the database query limits each write to its owner, why interview times are converted to UTC, and how you ruled out a frontend-only authorization check. Pick one real Code0 suggestion and explain the test that informed your decision.
