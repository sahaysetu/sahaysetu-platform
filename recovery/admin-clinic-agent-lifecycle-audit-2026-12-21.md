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


## Remaining Worker route-family reconciliation against deployed v112

Compared `src/worker.js` with the preserved `recovery/deployed-worker-v112/worker.js` using explicit route/method conditions.

- Deployed v112 baseline: **113 distinct explicit route/method conditions**.
- Candidate Worker: **120 distinct explicit route/method conditions**.
- All 113 baseline conditions remain represented in the candidate; no explicit v112 route/method condition was dropped.
- Seven candidate-only conditions are accounted for by the versioned fee guard and the added clinic-session, clinic-closure and Doctor-exception update/deactivation lifecycle endpoints.
- The route inventory and expected additions are now guarded by `tests/worker-v112-route-reconciliation.test.mjs`.

### Confirmed route deltas and regression mapping

| Route family | Confirmed candidate difference | Regression evidence |
|---|---|---|
| Admin appointment clinic reassignment | Conditional previous-clinic update and audit in one D1 batch; rejects stale reassignment | `appointment clinic reassignment is conditional on the previous clinic and atomically audited` |
| Clinic master and verification | Conditional update/verification results and audit only when the clinic row changes | `clinic update checks the conditional write and only audits a changed clinic`; `clinic verification and audit are atomic and only record a new verification` |
| Provider documents | Stores the authenticated reviewer ID and batches the pending-only decision with actor audit | `provider document decision and audit are atomic and conditional on pending status` |
| Staff accounts | Creation and audit are batched; deactivation conditionally changes active state, audits, and revokes sessions in one batch | `staff account creation and audit are atomic`; `staff deactivation, session revocation and audit are one conditional batch`; `staff deactivation audit is recorded even when there are no active sessions` |
| Provider applications | Review is conditional on pending status, links the provider/documents as part of the approval transaction and records the authenticated reviewer | `provider application approval and rejection are atomic, conditional and actor-attributed`; `provider application review safely links pre-created laboratory drafts and documents only after approval` |
| Collection Agent applications | Approval/rejection is conditional on pending status; account/profile creation and actor audit are committed together; Super Admin gate is enforced | `collection-agent approval and rejection are conditional on the pending application transition` |
| Privacy requests | List and review are Super Admin-only; patient anonymisation, request completion, retention event and audit are committed atomically | `privacy request list and review require Super Admin at the API boundary`; `patient anonymisation, request completion and audit are committed in one D1 batch` |
| Diagnostic test offers | Catalogue and offer creation are committed with conditional audit; duplicate/normalized catalogue linking is handled in the transaction | `diagnostic test offer creation inserts catalogue, offer and actor audit in one D1 batch`; `lab offer update audit is conditional on the offer row changing` |
| Diagnostic packages | Rejects duplicate IDs, requires active same-lab offers, inserts package/test links and audit in one batch; update audit is conditional | `diagnostic package creation validates distinct active same-lab tests and commits all links with audit`; `diagnostic package update and audit are conditional in one batch` |
| Shared availability and fee routes | Retires legacy single-session and direct fee writers; Doctor/Admin fees use the version-checked weekly availability batch | `legacy Admin single-session availability mutations are retired in favour of the revision-checked V2 publisher`; fee-route reconciliation tests listed above |
| Clinic sessions, closures and Doctor exceptions | Adds update/deactivation routes, appointment-conflict guards, audit batching and Super Admin-only UI controls where required | `tests/admin-clinic-agent-lifecycle-regression.test.mjs` and the named lifecycle assertions in `tests/admin-security-financial-regression.test.mjs` |

### Static reconciliation check

A source-to-source check against the fetched branch files confirmed:
- 113/113 baseline route/method conditions retained.
- Exactly the seven documented candidate-only conditions.
- All 28 named regression-test titles referenced by the route-reconciliation test are present in the existing test files.
- The new route inventory test contains checks for baseline retention, exact candidate-only routes, and route-family regression mapping.

These are source assertions only. The native Node test runner and `npm run verify` remain unexecuted in this workflow. No GitHub Actions run/minutes, Preview deployment, D1 write/migration, or Production change was made.



## Remaining Doctor availability, consultation completion and laboratory cancellation deltas

A focused route-block comparison of the remaining patient/Doctor/Provider/diagnostic route families against the preserved v112 Worker found **three non-identical handlers** among the selected route blocks. The other selected route blocks matched byte-for-byte; this is a source comparison, not a runtime equivalence proof.

1. **Doctor availability** (GET /api/v1/doctors/availability): clinic-specific slot lookup now also loads Doctor exceptions whose clinic_id is null, so clinic-wide leave/blocked/extra-session exceptions affect every affiliated clinic. The shared slot calculator already treats null/empty clinic IDs as clinic-wide. Existing regression: "clinic-wide Doctor exceptions apply to every affiliated clinic and are loaded by both slot paths".
2. **Telemedicine completion** (POST /api/v1/account/provider/consultation/complete): revocation of earlier prescription-link versions is now conditional on the new version row existing for the same request, version and Doctor. This prevents a failed/stale version insert from invalidating the previously issued patient link. Existing regression: "telemedicine stale version rejection cannot revoke the previously valid prescription link".
3. **Laboratory home-collection cancellation** (POST /api/v1/account/provider/request-status): diagnostic tracking cancellation is guarded by the service-request terminal state and absence of any non-cancelled collection job, rather than relying only on the immediately preceding SQL statement changes() value. The audit is also tied to the request's resulting status. Existing regression: "provider home-collection cancellation reconciles the diagnostic order even without a collection-job row". The parallel Admin cancellation path has matching coverage: "Admin home-collection cancellation reconciles diagnostic tracking when the optional job row is missing".

Added a route-reconciliation test requiring these semantic differences to remain tied to their dedicated regression titles and source guards. The regression files are present in the branch; native Node test-runner execution remains outstanding. The route-block comparison does not establish that all unmodified routes are correct, and the next audit should continue into caller/API contract and role-isolation behavior.



## Caller-to-Worker API contract audit — patient, Doctor, laboratory and Collection Agent

Compared the public caller scripts and role workspaces with the active Worker handlers. This was source-level contract inspection; no authenticated runtime requests or D1 writes were made.

### Confirmed issues and repairs

1. **Collection Agent assignment decision was unreachable from the UI.** The Worker already exposed `POST /api/v1/agent/job/respond`, which requires the authenticated Collection Agent to be the assigned agent and the job to remain assigned/pending. The dashboard showed a misleading "Awaiting admin approval" state and exposed only progress controls that the Worker correctly rejects until the agent accepts. Added explicit Accept and Reject controls, a required rejection reason, the matching API call, refresh after decision, and corrected the pending label to "Awaiting your response". Progress remains available only after acceptance.
2. **Doctor legacy schedule controls targeted nonexistent endpoints.** The homepage still contained a single-session schedule form posting to `/api/v1/account/provider/schedule` and a remove control posting to `/api/v1/account/provider/schedule/remove`; neither route exists in the current Worker. Removed those obsolete controls and their listeners. The Doctor availability panel is now hydrated by the existing V2 workspace, which reads the Doctor configuration/revision and publishes through `/api/v1/account/provider/availability/publish`. Fee and schedule changes remain version-checked together.

### Contract checks completed

- Patient saved addresses: GET/POST and PATCH/DELETE callers align with patient-only Worker authorization and per-user ownership predicates.
- Patient diagnostic cart: backend requires a patient session, caps the cart at 20 unique tests, and validates all selected tests against one verified active laboratory. Booking clears the saved cart after successful submission.
- Patient booking: public booking submission remains separate from patient account authentication; optional signed-in patient association is handled by the Worker. Diagnostic and doctor booking validation is enforced server-side.
- Doctor consultation: acknowledgement, start, resume/read and completion callers match the Doctor-specific Worker routes. Booking decisions remain Admin-owned.
- Laboratory diagnostic lifecycle: the UI's home-collection and laboratory-visit next-step controls correspond to the Worker transition rules; only verified Laboratory accounts can advance the diagnostic tracking route.
- Collection Agent dashboard/profile: response shapes used by the frontend match the Worker dashboard/profile payloads; profile and progress endpoints enforce Collection Agent identity. The assignment response API was the missing UI link repaired above.

### Regression coverage

Added `tests/caller-worker-contract-regression.test.mjs` to guard:
- Removal of stale Doctor single-session callers and continued V2 publication.
- Collection Agent accept/reject controls, authorization, pending-state transition and audit.
- Collection Agent progress gating and status sequence.
- Patient address ownership and role isolation.
- Patient single-laboratory cart constraints.
- Doctor consultation and Laboratory diagnostic status contracts.

### Verification boundary

The source changes and regression test file are committed. Assertions have been checked against fetched source text, but the native Node test runner has not been executed in this workflow. No GitHub Actions run, Preview deployment, D1 write/migration or Production change was made.


## Deeper patient booking, laboratory order and Collection Agent lifecycle audit

### Patient booking idempotency and authentication

- The booking caller creates a stable retry key from the request payload and guest/patient scope, retaining it after timeout or request failure and clearing it only after a successful response.
- The Worker previously looked up that key only after provider checks, slot calculation, current diagnostic pricing and saved-address ownership checks. A retry after the original insert could therefore fail on a now-full slot, changed offer price or deleted saved address instead of returning the already-created reference.
- Moved patient-session role checks and the idempotency lookup immediately after request parsing and identity-scope resolution, before required-field/date/time checks, provider verification, slot calculation, catalogue pricing or saved-address ownership checks. The profile name/mobile match is applied only to a new booking, not to an already accepted retry. The lookup still compares the original booking's patient_user_id with the current patient identity (including guest/null scope); a key belonging to another identity remains a conflict. The unique-key race fallback remains in place.
- Password reset previously claimed the one-time token in a standalone write and only then updated the password and revoked sessions in a later batch. A failure between those operations could consume the token without completing the reset. Patient and staff reset now claim the token, conditionally update the password, consume other reset tokens and revoke active sessions in one conditional D1 batch. Concurrent replay cannot pass the conditional claim.

### Laboratory order ownership and cancellation

- Laboratory tracking updates remain restricted to authenticated Laboratory roles, a verified active Laboratory profile, and an order whose diagnostic_orders.lab_id matches that profile.
- Found a role/profile boundary gap in POST /api/v1/account/provider/request-status: after rejecting Doctor users, the provider lookup did not constrain provider_type. A Laboratory-role session linked to an inconsistent Doctor provider row could have targeted that Doctor provider's requests. The lookup now explicitly requires provider_type='laboratory' and a verified active profile before any order is read or changed.
- Order status updates continue to require service_requests.provider_id ownership. Home-collection cancellation/rejection checks that collection has not started, conditionally updates the request, cancels any eligible job, records the collection-job history transition when a job row exists, reconciles diagnostic tracking even when the optional collection-job row is absent, and writes the audit/history in the same D1 batch.

### Collection Agent assignment, rejection and reassignment

- Agent accept/reject remains restricted to the currently assigned Collection Agent, pending assignment response and a confirmed booking. Stale agents cannot decide after reassignment; progress updates remain blocked until acceptance and must follow the assigned → en-route → arrived → collected sequence.
- Agent rejection already cleared the assigned agent and returned the job to unassigned, but it did not add a patient-facing diagnostic history event. Added agent_assignment_rejected to the diagnostic event ledger and mapped it to the Agent-assignment stage with the explicit “Agent declined assignment — awaiting reassignment” detail.
- Admin assignment acceptance/rejection previously wrote the job, history and audit as separate operations. Converted this to one conditional D1 batch; Admin rejection also records the patient-facing rejection event. A stale or duplicate decision now fails the conditional update rather than partially changing the lifecycle.
- Reassignment continues to require an active, available, trained Collection Agent with a valid registered mobile. Changing the assigned Agent resets the response to pending and uses the old job status and old Agent ID as compare-and-set conditions.

### Regression consolidation and verification boundary

Updated tests/caller-worker-contract-regression.test.mjs to **11 test cases**. The five added cases cover:
1. Idempotent patient retry ordering and identity ownership.
2. Conditional patient/staff password reset and session revocation.
3. Laboratory provider-type isolation, order ownership and home-collection cancellation reconciliation.
4. Agent/Admin rejection history and atomic Admin decisions.
5. Eligible Agent reassignment and pending-response reset.

A fresh static source-to-source check passed **15/15 targeted assertions** across the current Worker, Patient/Agent UI callers, Doctor V2 availability caller, saved-address/cart contracts, Lab status route and JourneyTrack. This is a static in-memory check only. The Node test runner and the complete consolidated suite have **not** been executed in this workflow; do not treat these checks as runtime verification.

No GitHub Actions workflow was run. No Preview deployment, D1 write, migration or Production change was made.
