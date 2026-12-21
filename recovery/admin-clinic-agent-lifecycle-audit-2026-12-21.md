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


## Fee, application and diagnostic route reconciliation

Compared candidate `src/worker.js` with the preserved deployed Worker v112 source at `recovery/deployed-worker-v112/worker.js`.

### Confirmed fee-route differences and follow-up

- Public `GET /api/v1/telemedicine/fee` was unchanged. It still requires a verified, active Doctor and returns effective-date fields used by booking validation.
- Candidate retires direct Doctor `POST /api/v1/account/provider/config` and direct Admin `POST /api/v1/admin/provider-telemedicine-fee` with `AVAILABILITY_V2_REQUIRED`.
- Doctor fee publication is routed through the version-checked Doctor availability publication handler. Telemedicine and clinic fee mutations are attached as conditional statements using the same revision token as the schedule write, with corresponding audit entries.
- Admin fee publication is routed through `POST /api/v1/admin/availability/bulk`. Telemedicine and clinic fee mutations are attached to the shared version-checked schedule batch and audited.
- A remaining legacy Admin affiliation form in `public/index.html` still posted consultation fees directly to `POST /api/v1/admin/provider-clinics`. This was a genuine bypass not covered by the earlier fee-guard test. The form now only creates/updates the Doctor-clinic link; the Worker rejects direct fee/follow-up/effective-date values with `AVAILABILITY_V2_REQUIRED`. Existing fee values are not overwritten by an affiliation upsert. The legacy form no longer renders or submits a fee field.

Regression coverage:
- New `tests/fee-application-diagnostic-route-reconciliation.test.mjs`: Doctor fee publication is revision-checked and batched with schedule/audit; Admin telemedicine and clinic fee publication uses the shared revision-checked batch; legacy direct fee endpoints are retired; legacy affiliation UI cannot submit fees.
- Updated `tests/admin-security-financial-regression.test.mjs`: legacy affiliation writes preserve existing fee fields and cannot update fees outside V2.
- Existing `legacy availability mutation routes cannot bypass shared V2 revision control` and `legacy Admin telemedicine fee writes are retired in favour of versioned availability publication` tests remain applicable.

### Provider and Collection Agent applications

- Public provider application creation and Collection Agent application submission were unchanged from v112.
- Candidate provider application review now conditionally links or creates the provider, marks the pending application reviewed, links uploaded documents, and records the authenticated actor in a single D1 batch. It rejects stale/already-reviewed decisions.
- Candidate Collection Agent approval/rejection now conditions account/profile creation or rejection on the application still being pending, and checks the application transition result before returning success.
- Existing regression coverage: `provider application approval and rejection are atomic, conditional and actor-attributed`; `provider application review safely links pre-created laboratory drafts and documents only after approval`; `collection-agent approval and rejection are conditional on the pending application transition`.

### Diagnostic routes

- Laboratory discovery, diagnostic test search, lab package reads, diagnostic cash confirmation, and the Admin cash-payment ledger route were unchanged in the compared route sections.
- Candidate cash analytics adds distinct-order and duplicate-receipt anomaly reporting. Existing regression: `cash analytics validates dates, counts distinct orders and exposes duplicate receipt anomalies`.
- Candidate lab-test offer update and lab-package update add conditional write/audit behavior. Existing regressions: `lab offer update audit is conditional on the offer row changing`; `diagnostic package update and audit are conditional in one batch`.
- Diagnostic test-offer and package creation retain same-lab/active-test checks and batched audit/link writes. Existing regressions: `diagnostic test offer creation inserts catalogue, offer and actor audit in one D1 batch`; `diagnostic package creation validates distinct active same-lab tests and commits all links with audit`.
- Diagnostic cash milestone synchronization and cancellation reconciliation remain covered by the existing collection-agent milestone and Admin/provider cancellation regression tests.

### Verification boundary

The new/updated tests are committed as source, but the Node test runner has not been executed in this workflow. No Preview deployment, D1 write, migration, or Production change was made. Static source inspection is not runtime verification.


## Latest fee-route repair checkpoint

- The legacy `public/index.html` Admin affiliation form no longer contains a consultation-fee input, and `public/app.js` no longer serializes fee values for that form.
- `POST /api/v1/admin/provider-clinics` now only creates/updates the Doctor-clinic affiliation. Attempts to submit consultation fee, follow-up fee, or effective dates are rejected with `AVAILABILITY_V2_REQUIRED`; an affiliation upsert does not overwrite existing fee columns.
- Doctor and Admin fee writes remain available through their version-checked weekly availability publishers, where fee SQL and audit statements are attached to the same revision-token batch.
- Direct SQL review found the remaining legacy Doctor/Admin fee-write handlers only after their earlier 410 guards; the reachable request path is blocked before those handlers.
- Static source assertions for the new Doctor/Admin fee publication, legacy endpoint retirement, UI wiring, and affiliation boundary: 8/8 passed. This remains static verification, not Node test execution.
- Latest commits in this repair sequence: `10b4d6a5` (retire legacy direct clinic fee writes), `9794ad3e` (remove legacy form fee input), `30b0fef1` (remove legacy fee payload), `5eca481e` (fee-boundary regression), `ca85f6ae` (Doctor/Admin fee route regression suite), `0a00c2a4` (correct regression route extraction), `b276729b` (this report update).
- Latest PR #1 head: `b276729bab6ec5d3a98ffbe7923ce22a2b656c88`; PR remains open, draft, unmerged, and reported `mergeable: false`.
- No native test runner, GitHub Actions workflow, Preview deployment, D1 write/migration, or Production change was performed.
