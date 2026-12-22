# Admin clinic lifecycle route-to-UI semantic review — 2026-12-22

## Scope

Reviewed the candidate Worker and Admin frontend contracts for:
- OPD clinic-session edit and deactivation.
- Clinic-closure edit and removal.
- Doctor-exception edit and removal.
- Retired direct provider configuration route.

Sources reviewed:
- `src/worker.js`
- `public/admin-centre.js`
- `tests/admin-clinic-agent-lifecycle-regression.test.mjs`
- Existing D1 schema snapshot and earlier lifecycle/SQL reconciliation reports.

This was a read-only source review plus a regression-test source update. No test runner, live API request, D1 write, deployment or migration was executed.

## Findings

### 1. Clinic OPD sessions

- PATCH and deactivation require the Admin role.
- PATCH validates the session id, clinic, weekday, time range, name and capacity.
- PATCH rejects overlapping active sessions in the destination clinic/weekday.
- PATCH checks for pending, accepted or confirmed in-person bookings in the existing session window before changing schedule-defining fields.
- Deactivation checks for pending, accepted or confirmed in-person bookings in the session window.
- Both mutations batch the primary change with an audit insert conditioned on the preceding mutation's `changes()=1`.
- The Admin UI sends the existing clinic id, numeric weekday/capacity, session name and start/end times using the Worker contract.

**Conservative behaviour:** the update/deactivation conflict checks can block an operation when a booking exists anywhere in the old session window, even if a proposed narrower window would still contain that booking. This is safe against silently invalidating appointments but can require manual coordination for changes that might otherwise be safe. Do not relax this without comparing complete appointment slot duration and current booking semantics.

### 2. Clinic closures

- Update and removal require Super Admin authorization (`requireAdmin(true)`).
- Update validates a future date and optional paired time boundaries, verifies the destination clinic is active, and checks both the old and new clinic/date for pending, accepted or confirmed in-person bookings.
- Update and removal batch the change with an audit record conditioned on a successful mutation.
- Removal is a hard delete, consistent with the current schema (the closure record has no active-state field).
- The UI exposes edit/remove controls only to Super Admin and sends the expected update fields.

**Conservative behaviour:** update blocks if there is any active in-person booking on either affected clinic/date, even if a partial closure time would not overlap the booking. This avoids changing the meaning of an existing appointment but may be stricter than necessary.

### 3. Doctor schedule exceptions

- Update and removal require Super Admin authorization.
- Update validates the active verified Doctor, optional active clinic affiliation, date, exception type and time boundaries.
- Update checks active in-person bookings against both the old and destination Doctor/date scope before changing the exception.
- Removal blocks deletion of an extra-session exception if active bookings fall in that extra-session window. Removing leave/blocked exceptions does not delete or alter existing bookings.
- Both operations batch their mutation with an audit record conditioned on a successful change.
- UI payload names match the Worker contract.

**Conservative behaviour:** exception update checks active bookings at the old and destination Doctor/date scope without narrowing the check to the proposed time range. This is safe but can require coordination for partial-time edits.

### 4. Direct provider configuration

The candidate's `POST /api/v1/account/provider/config` route is a retirement guard returning HTTP 410 and `AVAILABILITY_V2_REQUIRED`. It is not a writable new endpoint. This preserves the rule that fee and availability changes must go through revision-checked shared availability publication.

## Regression coverage update

Added a ninth test to `tests/admin-clinic-agent-lifecycle-regression.test.mjs`:
- Confirms Admin session, closure and Doctor-exception UI payload fields match the Worker route's expected request fields.

The test is committed, but **has not been executed by Node's test runner**. Existing source-contract tests also remain source-level coverage until native execution is available.

## Remaining acceptance gaps

1. The current edit controls use browser `prompt()` dialogs. They are functional source paths but not a polished, accessible form-based editing experience; runtime/tablet usability remains unverified.
2. Native test execution is still pending.
3. No authenticated Super Admin / Staff Admin / Doctor / Patient Preview runtime exercise has been performed for these mutations.
4. Conservative conflict checks should remain in place until runtime fixtures and appointment-duration semantics demonstrate a safe narrower condition.
5. Worker semantic review remains open for the other 31 shared route segments that differ from deployed v112, especially authentication/recovery, diagnostic booking, cash/receipt and privacy flows.

## Safety

No GitHub Actions run, Preview Worker deployment, Production change, D1 write, migration, or secret access occurred.
