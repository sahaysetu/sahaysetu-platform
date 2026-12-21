# Admin clinic lifecycle and Collection Agent access audit — 2026-12-21

## Scope

Compared the current candidate frontend and Worker source with the preserved live Preview reference. Reviewed:
- `public/app.js` and its archived live-reference copy.
- `public/admin-centre.js` and its archived live-reference copy.
- `public/index.html` and `public/styles.css` against the archived homepage and stylesheet.
- The matching Admin API routes in `src/worker.js`.

The archived reference files were not modified.

## Findings and decisions

### Authentication and Collection Agent access

- Patient registration, sign-in, forgot-password and reset-password forms are present in the homepage; `public/app.js` binds each form to its corresponding Worker route. A dedicated regression now protects all four links.
- The candidate removes the obsolete legacy Admin availability form writer; the V2 Admin Control Centre remains the schedule writer.
- The candidate's Collection Agent login handler now revokes a just-issued staff token if the returned role is not `collection_agent`, avoiding an orphaned wrong-role session.
- The homepage contains a separate Collection Agent application form and sign-in form. The application posts to `POST /api/v1/agent/apply`; the backend stores a pending `collection_agent_applications` row. Staff login authenticates only active `staff_accounts`, and the Admin approval workflow is separate. This is intentionally approval-gated, not instant activation.
- Candidate-only homepage differences include a clearer Collection Agent sign-in panel and the removal of the obsolete single-session Admin availability form. The homepage idempotency key is also freshly generated.

### Clinic sessions, closures and Doctor exceptions

- The candidate Admin workspace fetches clinic sessions, clinic closures and Doctor exceptions.
- Clinic sessions have edit and deactivate controls. The Worker exposes PATCH and deactivate routes; both check appointment conflicts and write audit records atomically.
- Clinic closures have edit and remove controls. The Worker protects these mutations with Super Admin authorization, checks appointment conflicts, and batches the mutation with its audit record.
- Doctor exceptions have edit and remove controls. The Worker protects these mutations with Super Admin authorization, checks affected appointments, and batches the mutation with its audit record.
- A role mismatch was found: Staff Admin could see closure and Doctor-exception mutation buttons even though the API rejects those operations for Staff Admin. The candidate UI now displays those actions only to Super Admin.
- Creating a clinic closure or Doctor exception previously left the saved-record list stale until a separate refresh. Both create handlers now reload the Admin data after a successful save.

### Preserved candidate improvements

The candidate Admin Control Centre is intentionally richer than the archived live-reference copy: it adds closure and Doctor-exception edit/remove flows and the associated UI handlers. These improvements were retained rather than overwritten by the older live files.

## Regression coverage added

New test file: `tests/admin-clinic-agent-lifecycle-regression.test.mjs`

Coverage includes:
1. Admin clinic lifecycle lists and action controls.
2. Staff Admin visibility boundary for Super Admin-only closure/exception mutations.
3. Clinic OPD session update/deactivation conflict checks and audit batching.
4. Clinic closure update/removal authorization, conflict checks and audit batching.
5. Doctor exception update/removal authorization, conflict checks and audit batching.
6. Refresh of saved closure/exception lists after creation.
7. Patient create-account, sign-in, forgot-password and reset-password wiring from HTML through frontend handlers to Worker routes.\n8. Collection Agent application, pending state and approval-gated staff login.

Additional UI correction: `public/admin-centre.js` hides the Super Admin-only closure/exception buttons from Staff Admin and refreshes closure/exception lists after creation.

## Verification status

- Eight targeted source-to-source regression areas were checked against the current fetched branch files; all eight passed in a static in-memory assertion check. This is not execution of the Node test runner.
- This was a static in-memory source assertion check, **not** execution of the Node test runner.
- Native `npm test`, `npm run check` and `npm run verify` remain pending because there is no connected repository shell/checkout in this workflow.
- No GitHub Actions workflow was run and no Actions minutes were consumed.
- No Preview deployment, D1 write, migration, or Production change was made.

## Current checkpoint

- Repository: `sahaysetu/sahaysetu-platform`
- Branch: `repair/conditional-batch-integrity`
- Pull request: [#1 — draft and unmerged](https://github.com/sahaysetu/sahaysetu-platform/pull/1)
- Scope remains source recovery and regression preparation only. Preview and Production remain untouched.
