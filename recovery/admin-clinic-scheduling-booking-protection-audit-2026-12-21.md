# Admin clinic scheduling lifecycle and booked-appointment protection — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform`  
Branch: `main`  
Scope: OPD session editing/deactivation, clinic closures, Doctor leave/blocked exceptions, and existing appointment preservation. Source-only audit.

## Recovered and repaired

1. **OPD session deactivation**
   - Added `POST /api/v1/admin/clinic-sessions/deactivate`.
   - Deactivation is an audited soft deactivation (`is_active=0`); the session row and historical references are retained.
   - The database update is conditional on there being no pending, accepted or confirmed in-person appointment at that clinic whose date weekday and time fall within the session.
   - If an appointment remains, the route returns 409 and leaves the session active. It does not cancel, delete or rewrite appointments.
   - Added an Admin Deactivate action with a confirmation prompt.

2. **OPD session edits**
   - Existing appointments are protected when clinic, weekday, start/end time or capacity would change.
   - A name-only change remains allowed.
   - Scheduling changes are rejected when active in-person appointments fall within the existing session window. The update and audit remain conditional in one D1 batch.

3. **Clinic closures**
   - Closure creation now refuses to add a closure on a clinic/date that already has pending, accepted or confirmed in-person appointments.
   - This deliberately conservative guard applies to partial-day closures too, avoiding a time-boundary mismatch that could silently strand an appointment.
   - Closure insertion and audit are atomic; no closure or audit-only row is created when the guard fails.

4. **Doctor leave and blocked exceptions**
   - Full-day leave is refused when active in-person appointments exist for the affected Doctor/date and scope.
   - A blocked-time exception is refused when an active in-person appointment starts inside the blocked interval.
   - Global exceptions apply across clinics; clinic-scoped exceptions apply to that clinic.
   - Extra-session exceptions do not invalidate existing appointments and are not blocked by this guard.
   - Exception insertion and audit are atomic.

## Regression coverage

Added source-level tests for:
- Session deactivation and its appointment guard.
- Session edit protection when scheduling attributes change.
- Closure rejection when appointments exist.
- Doctor leave/blocked exception rejection when appointments exist.
- Audit writes conditional on successful mutation.
- Admin UI deactivation wiring.

The regression file now contains **38 source-level test cases**. They have **not** been executed because the recovered repository still lacks its established package/test runner configuration.

## Remaining before Preview verification

- Restore/identify the original build and test configuration so regression tests can be executed.
- Then, with explicit deployment approval, verify the Admin session lifecycle and patient slot behaviour in Preview.
- The current guards preserve appointments by rejecting conflicting schedule changes; they do not provide an appointment rescheduling workflow. Admin must coordinate/reschedule affected appointments through the existing appointment operations before retrying.

No Preview deployment, D1 writes, migrations or Production changes were performed.
