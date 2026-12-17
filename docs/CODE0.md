# Code0 review and evidence log

**Status** — The VS Code extension `frigga.code0` v2.3.4 was installed. The current implementation was built with Codex. Code0 sign-in, prompts, responses and interaction screenshots remain pending. The prompts below are proposed review tasks. No Code0 contribution has been recorded yet.

## Collect evidence

1. Open this project folder in VS Code. Open the [Code0 extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0), sign in to Frigga and select a chat provider. Review the organisation and sharing settings before indexing any repository. Keep secrets, database files and private records out of prompts.
2. Run each review below against the indicated source files. Ask a follow-up if the proposed change is unclear. Save screenshots of the real exchanges with sensitive information removed.
3. Inspect the resulting diff, make a decision and reproduce the relevant test. Record what you accepted, adapted or rejected and why. A review can result in no code change.
4. For public evidence use only reviewed, redacted files. Store originals in the ignored `docs/evidence/private/` folder. Check each screenshot before adding a relative link to the log.

## Suggested prompts

Choose three to five actual activities. A useful starting set is the REST API, React and testing rows below. After doing the work, summarize each activity in the README under **AI development experience**. For each one, include the specific suggestion, your independent check and its outcome. Replace the pending message only after the sessions have happened.

| Topic | Prompt to try | Independent check |
| --- | --- | --- |
| Authentication | Review server/app.js and validation.js. Trace registration, cookie issuance and revocation. Suggest a regression test for a failure that is still uncovered. | Run npm test. Check duplicate registration, a wrong password and replay of a logged-out cookie. |
| MongoDB | Review server/models.js and server/demo.js. Explain the owner index and TTL fields. Identify one inconsistent state the database might accept and propose a test. | Compare the schema with the Zod rules and verify a proposed change against a temporary database. |
| REST API | Trace PUT and DELETE in server/applications.js. Explain why If-Match alone is insufficient for simultaneous writes. Propose a regression test involving a delete and an edit arriving together. | Check that the losing request cannot overwrite or recreate the record. Run npm test and inspect the stored result. |
| React | Review src/Forms.jsx and src/useApplications.js. What happens when I edit notes in two tabs and save the older version? Suggest a small way to retain the draft during conflict recovery. | Use two tabs, save different notes and confirm the newer server record survives. Run npm run test:browser after changes. |
| Testing and debugging | Review src/reminders.js and test/reminders.test.js. Propose a missing test involving a local midnight or a daylight saving time change. Explain how to run it in two time zones. | Run the check in both zones, inspect its result and document any fix or reason for keeping the current implementation. |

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
