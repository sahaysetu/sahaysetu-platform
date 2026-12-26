# Clinic closure and Doctor exception lifecycle audit — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform`  
Branch: `main`  
Scope: Admin edit/removal controls, API authorization, booking protection and schema constraints.

## Recovered and repaired

### Clinic closures
- Added Admin edit and remove controls to the saved clinic closure table.
- Added an Admin/Super Admin-only update route with validation for clinic, future date, optional full-day or valid time range, and note.
- Closure updates are rejected if active in-person appointments exist on the old clinic/date or proposed clinic/date. This is intentionally conservative because closure rows do not carry a per-row active flag and changing a closure could otherwise silently affect bookings.
- Added a remove route. It deletes the closure row and writes an audit event in the same D1 batch. Removing a closure can reopen availability; it does not cancel or change existing appointments.
- Both operations return conflict/not-found responses rather than reporting success when no row changed.

### Doctor schedule exceptions
- Added Admin edit and remove controls to the saved Doctor exception table.
- Update validates the Doctor remains verified and active, validates the exception type/date/time, and rechecks active clinic affiliation for clinic-scoped exceptions.
- Update is rejected if active in-person appointments exist on the original or proposed Doctor/date/scope. This prevents leave/blocked/extra-session edits from silently invalidating bookings.
- Removal deletes the exception and writes an audit event atomically.
- Removing leave/blocked exceptions can reopen availability. Removing an extra-session exception is blocked while pending, accepted or confirmed in-person appointments fall inside that extra session.

## Schema limitation documented

The recovered D1 schema defines neither `is_active` nor an equivalent soft-deactivation field on `clinic_closures` or `doctor_schedule_exceptions`. Therefore, the current remove operations are audited hard deletes, not soft deactivations. No schema migration was introduced during backend reconciliation. Preserving deleted row content would require a deliberate schema/migration decision during the later migration recovery phase.

## Regression coverage

Added source-level tests for:
- Closure update validation, appointment guards, Admin authorization and audit.
- Closure removal and audit.
- Doctor exception update, Doctor/clinic validation and appointment guards.
- Doctor exception removal, extra-session booking protection and audit.
- Admin UI edit/remove control wiring.

The consolidated regression file now contains **40 source-level test cases**. They have not been executed; build/test configuration recovery is the next phase.

## Backend reconciliation status

The requested Admin clinic scheduling lifecycle source audit is complete for:
- OPD session create, edit and deactivation.
- Clinic closure create, edit and removal.
- Doctor exception create, edit and removal.
- Booking-preservation guards and atomic audit paths.

Remaining before runtime verification:
- Recover original build/test configuration and dependencies from available repository/Worker evidence.
- Execute syntax and regression checks once a legitimate test runner is reconstructed.
- Only then seek explicit approval for Preview deployment and signed-in workflow verification.

No Preview deployment, D1 writes, migrations or Production changes were performed.
