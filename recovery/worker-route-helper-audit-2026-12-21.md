# Worker route and shared-helper audit — 2026-12-21

## Scope and safety

Read-only semantic review of the 31 shared route handlers previously identified as changed between deployed Worker v112 and the repair branch `repair/conditional-batch-integrity`, plus the shared authentication/session helpers.

No source implementation was changed in this audit. No tests were executed. No Worker deployment, D1 write/migration, Production operation, merge, or GitHub Actions run was performed.

## Baseline

- Repository: `sahaysetu/sahaysetu-platform`
- Branch: `repair/conditional-batch-integrity`
- Candidate Worker: `src/worker.js`
- Deployed reference: `recovery/deployed-worker-v112/worker.js`
- Deployed Worker version: 112

## Shared helper finding: session expiry comparison

The shared `userFrom` and `adminActor` helpers differ in the expiry predicate:

- Deployed: `expires_at > datetime('now')`
- Candidate: `julianday(expires_at) > julianday('now')`

Session timestamps are written by the candidate auth flow using ISO timestamps (for example, `Date.toISOString()`, which uses a `T` separator and `Z` suffix). Comparing these as text against SQLite's `datetime('now')` output (space separator) can produce incorrect same-day ordering. Parsing both values with `julianday()` is the safer chronological comparison.

**Required regression:** create user and staff sessions with ISO timestamps in the past and future on the same calendar date; assert expired sessions are rejected and unexpired sessions accepted. Include boundary and malformed timestamp cases.

The candidate also retires direct Admin/provider availability configuration writes and routes Doctor/Admin schedule publication through the revision-checked shared availability flow. This is an intentional API compatibility change and requires frontend/API contract verification.

## Confirmed route-level improvements requiring tests

### Authentication, account recovery and privacy

- `POST /api/v1/admin/staff`: candidate batches staff insertion and conditional audit insertion; deployed version performs separate writes.
- `POST /api/v1/admin/staff/deactivate`: candidate updates only an active account, conditionally audits the successful change and revokes sessions in the batch; deployed version does not condition the update or audit on a changed row.
- `POST /api/v1/admin/account-recovery-requests/issue`: candidate claims only pending requests and guards token creation, replacement/invalidation and audit side effects; deployed version uses a separate claim followed by issuance batches.
- `POST /api/v1/admin/agent-applications/review`: candidate conditions account/profile creation on the application still being pending and checks the review update; deployed version inserts accounts and profiles without those conditional predicates.
- `GET /api/v1/admin/privacy-requests` and `POST /api/v1/admin/privacy-requests/review`: candidate explicitly requires Super Admin. Review uses conditional pending-state completion and a single D1 batch for patient anonymisation, session revocation, retention event, request status and audit. Deployed version lacks the explicit role check and uses sequential operations for request completion/audit around the anonymisation batch.

### Booking, consultation and collection lifecycle

- `POST /api/v1/requests` and `GET /api/v1/doctors/availability`: candidate includes provider-wide (NULL clinic) Doctor exceptions in addition to clinic-specific exceptions; deployed source filters exceptions to the selected clinic. Candidate queries also feed clinic-aware slot calculation.
- `POST /api/v1/account/provider/consultation/complete`: candidate revokes older record-version access tokens only when a new record version was successfully inserted for the same Doctor/request. Deployed version revokes older versions without that existence guard.
- `POST /api/v1/account/provider/request-status` and `POST /api/v1/admin/requests/status`: candidate conditions diagnostic cancellation and audit side effects on the resulting booking state and checks for remaining active collection jobs. Deployed logic relies more heavily on the previous statement's `changes()` and uses fixed Admin actor labels in some history/audit writes.
- `POST /api/v1/admin/collection-jobs/update`: candidate adds an expected previous assignment owner/state predicate and records the authenticated actor role in diagnostic history. Deployed update lacks the same request-state existence guard.

### Provider, clinic and availability administration

- `POST /api/v1/admin/providers/status`: candidate batches conditional provider-state update with audit insertion and returns a conflict if the row changed concurrently.
- `POST /api/v1/admin/provider-documents/review`: candidate batches pending-state update and conditional audit; returns conflict/not-found if already reviewed and handles batch failure.
- `PATCH /api/v1/admin/appointment-operations/clinic`: candidate restricts assignment to eligible appointment states, uses the previous clinic value as a compare-and-set condition and checks the affected row. Deployed update is unconditional by reference.
- `POST /api/v1/admin/clinic-sessions`: candidate rejects overlapping active clinic sessions and batches audit with successful insert.
- `POST /api/v1/admin/clinic-closures`: candidate rejects a closure that would conflict with pending, accepted or confirmed in-person appointments.
- `POST /api/v1/admin/doctor-exceptions`: candidate requires active Doctor-clinic affiliation for clinic-specific exceptions and blocks exceptions that would affect existing in-person appointments.
- `POST /api/v1/admin/clinics`, `PATCH /api/v1/admin/clinics`, `POST /api/v1/admin/clinics/verify`: candidate batches audit with the conditional primary mutation and detects stale/not-found state.
- `POST /api/v1/admin/provider-clinics`: candidate validates actual calendar dates, batches audit and affiliation upsert, and reports batch failure.
- `POST /api/v1/admin/availability`: candidate scopes schedule conflicts and update/deactivation to the selected Doctor/clinic affiliation and active schedule row. Deployed route permits broader schedule matching and updates by ID without the same ownership/scope guards.
- Legacy direct availability/config writes are retired in favour of revision-checked shared publication. Confirm all Admin and Doctor frontend callers use the new API and send the expected revision.

### Diagnostic catalogue and financial reporting

- `GET /api/v1/admin/diagnostic-cash-analytics`: candidate validates real calendar dates and includes duplicate-receipt reconciliation; deployed version uses a date-shape check and does not include the duplicate receipt count.
- `POST /api/v1/admin/lab-tests/update`, `POST /api/v1/admin/lab-packages/update`, `POST /api/v1/admin/lab-tests`: candidate uses conditional audit insertion and batches primary writes with audit. Lab test creation uses normalized catalogue identity and guarded insertion.
- `POST /api/v1/admin/lab-packages`: candidate rejects duplicate/empty test IDs, requires every test to be active and owned by the selected lab, creates package/test links conditionally, and removes incomplete packages if the exact expected composition is not achieved. Deployed route truncates the test list, accepts weaker eligibility checks and performs sequential writes.

### Remaining shared route changes

The other changed route signatures are:
- `GET /api/v1/telemedicine/fee`
- `POST /api/v1/account/provider/request-status`
- `POST /api/v1/admin/applications/review`
- `POST /api/v1/admin/lab-tests/update`
- `POST /api/v1/admin/lab-packages/update`
- `POST /api/v1/admin/provider-telemedicine-fee`

These require a separate focused review of their complete validation, state transitions, audit actor attribution, and caller contracts. In particular, confirm the fee endpoint exposes only the effective published fee and that legacy fee mutations cannot bypass shared availability publication.

## Risk-based regression priorities

1. Expired ISO user/staff sessions and exact expiry boundary.
2. Concurrent staff deactivation and recovery-request issuance; ensure exactly one request wins and no orphan token/audit row remains.
3. Patient deletion/anonymisation rollback: force a mid-batch constraint failure and verify no partial anonymisation or completed request.
4. Concurrent appointment status change and clinic assignment; stale writes must return conflict and must not create unrelated history.
5. Clinic closure/Doctor exception with existing bookings; reject only when affected bookings exist, including provider-wide exceptions.
6. Clinic session overlap and Doctor/clinic schedule intersection, including capacity, effective dates, closures and exceptions.
7. Lab package creation with duplicate IDs, inactive tests, cross-lab tests and a forced link insert failure.
8. Diagnostic cash analytics date validation and duplicate/orphan/missing/mismatched receipt reconciliation.
9. Frontend contract audit for retired availability and fee routes; verify both Admin and Doctor clients use revision-aware publication.

## Audit status

This is a source-level semantic review, not proof of runtime correctness. The static route inventory still contains 31 changed shared route segments and 7 candidate-only route signatures. The route comparisons are not a complete AST/control-flow proof; shared helper changes can affect multiple routes.

No code changes should be made solely to force the candidate to match deployed version 112. Preserve candidate protections unless tests or acceptance evidence demonstrate a defect. Add focused regression coverage before native test execution.

## Next actions

1. Finish complete source review of the remaining fee/application/catalogue routes and shared availability helper.
2. Map each confirmed behaviour to an existing or new native Node regression test.
3. Audit the live frontend callers of retired/new availability and fee endpoints.
4. Continue live HTML/CSS/JavaScript content comparison when Browser Rendering can be used within included no-cost limits.
5. Do not deploy until native checks and Preview acceptance pass and explicit approval is obtained.
