# Clinic scheduling, closures and Doctor exceptions audit — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform`  
Branch: `main`  
Scope: Clinic OPD session rules, clinic closures, Doctor date exceptions, V2 slot generation and booking-time revalidation. Source review only.

## Findings and repairs

1. **Clinic OPD sessions were loaded but not applied to slot generation.** The shared slot calculator read active clinic sessions but generated slots solely from Doctor availability. It now intersects each Doctor schedule with active clinic sessions. A slot is offered only within both windows. Capacity is the lower of the Doctor and clinic session capacities. The same calculation is used by public availability discovery and booking-time revalidation.
2. **Clinic-wide Doctor exceptions were ignored for clinic bookings.** The calculator previously matched only exceptions with the selected clinic ID, and both in-person slot query paths loaded only that exact clinic scope. The calculator and both queries now include global exceptions (`clinic_id IS NULL`) as well as clinic-specific exceptions.
3. **Clinic-specific exceptions could be created for a clinic with which the Doctor had no active affiliation.** The write route now requires an active Doctor-clinic affiliation and an active clinic for clinic-scoped exceptions. Global exceptions remain supported.
4. **Concurrent OPD session creation could race past the preflight overlap check.** The session INSERT now repeats the overlap test inside the atomic D1 batch. The audit insert is conditional on the preceding INSERT succeeding; a concurrent overlap returns 409 without an audit-only record.

## Existing behaviour retained

- Full-day clinic closures suppress all slots for that clinic/date.
- Partial clinic closures suppress intersecting slots.
- Full-day Doctor leave suppresses all slots in its scope; blocked periods suppress intersecting slots.
- Extra-session exceptions are bounded by the Doctor's configured slot templates, clinic session windows, clinic closures and Doctor blocked/leave exceptions.
- Existing appointment counts are checked against effective slot capacity.
- Booking creation reuses the same shared clinic slot calculator, so discovery and booking-time availability rules remain aligned.

## Regression coverage added

Source-level regression checks cover:
- Doctor/clinic schedule window intersection and minimum capacity.
- Extra sessions constrained by clinic sessions.
- Global Doctor exception loading and matching.
- Clinic-scoped exception affiliation authorization.
- Closure and exception date/time validation.
- Race-safe OPD session overlap enforcement and atomic audit.

These checks are in `tests/admin-security-financial-regression.test.mjs`. They have **not** been executed. The recovered repository still has no established package manifest/test runner configuration. No live Preview workflow was run.

## Remaining

- Signed-in Preview checks for Admin session/closure/exception creation and Doctor/patient slot visibility.
- Confirm whether Admin's clinic-session edit affordance is connected to a real update API; current backend POST handler is create-only.
- Continue remaining backend reconciliation and later recover the original binary public assets.

No Preview deployment, D1 writes, migrations or Production changes were performed.
