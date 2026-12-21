# Worker difference-to-regression test matrix — 2026-12-21

## Test evidence boundary

The current branch has 54 test definitions in `tests/admin-security-financial-regression.test.mjs`. Existing tests cover many confirmed Worker v112-to-candidate differences. New focused coverage includes public telemedicine fee lookup/validity, pre-created laboratory draft linking during provider application approval, direct Admin fee-write retirement, and parsed user/staff session expiry. The cash analytics regression was strengthened to require distinct order counts and duplicate-receipt reconciliation.

**None of these new or existing test definitions has been run through the native Node test runner at this checkpoint.** Earlier evidence of 51/51 callbacks passing came from an in-memory assertion harness and is not native test-runner evidence. Source pattern checks after the latest Worker commit passed; they are not runtime tests.

## Confirmed difference mapping

| Difference area | Candidate behaviour / reason to preserve | Regression coverage |
|---|---|---|
| User/staff session expiry | Parses ISO timestamps with SQLite `julianday()` rather than text-comparing against `datetime('now')` | New: parsed user and staff session expiry source regression |
| Staff creation/deactivation | Conditional D1 batches, actor audit, active-state compare and session revocation | Existing: staff account creation and audit atomic; staff deactivation conditional batch |
| Recovery issuance | Pending-state claim, single-use token rotation, audit and token creation guarded together | Existing: recovery request claim/token/audit atomic; fresh token only after pending transition |
| Patient privacy deletion | Super Admin boundary; anonymisation, session revocation, retention event, request completion and audit batched | Existing: privacy API role boundary; anonymisation and completion one D1 batch |
| Provider application review | Pending-state conditional approval/rejection; provider creation or pre-created lab linking; documents linked only after approved state; actor audit | Existing: application audit and atomic approval/rejection; New: pre-created laboratory draft linking |
| Provider documents | Pending-state conditional update and authenticated reviewer/audit | Existing: reviewer actor retained; document decision and audit atomic |
| Telemedicine fee lookup | Only verified active Doctors exposed; fee dates returned; availability/booking check effective period | New: public fee lookup and validity guard |
| Direct Admin telemedicine fee mutation | Legacy standalone write removed; V2 bulk publication remains authority for fee + schedule publication | New: direct fee route retirement guard and V2 publication presence |
| Consultation completion | Old record access versions revoked only after new record version insert succeeds | Existing: stale version rejection cannot revoke prior valid prescription link |
| Booking and cancellation | Status-dependent diagnostic/collection updates, authenticated actor attribution, stale-state protection | Existing: booking status cancellation, collection reconciliation and actor-role regressions |
| Clinic assignment | Compare-and-set against prior clinic and eligible appointment state, atomic audit | Existing: appointment clinic reassignment conditional and audited |
| Clinic sessions | Overlap prevention inside atomic insert; edits/deactivation protect existing appointments | Existing: create overlap, edit/deactivate and appointment-safety tests |
| Clinic closures / Doctor exceptions | Active affiliation checks, affected-booking checks, update/deactivation guards | Existing: closure and Doctor exception appointment-safety/update/deactivation tests |
| Doctor/Admin availability | Revision-checked shared publication; legacy direct session writes retired | Existing: legacy availability guard, V2 publisher and active UI route tests |
| Diagnostic offer update | Conditional audit only when offer row changes | Existing: lab offer update audit conditional |
| Diagnostic package update | Conditional package update + audit in one D1 batch; Staff Admin allowed under global Admin guard | Existing: package maintenance role and atomic update tests |
| Diagnostic offer creation | Normalized catalogue identity; catalogue, offer and audit batched | Existing: diagnostic test offer creation atomic |
| Diagnostic package creation | Distinct active tests from same lab; conditional links; incomplete package cleanup; audit only for complete package | Existing: package distinct/active/same-lab and atomic links test |
| Cash analytics | Real date validation; distinct order counts; duplicate/missing/mismatch/orphan receipt reconciliation | Strengthened: cash analytics distinct counts and duplicate receipt anomaly test |

## Review findings not to lose

1. Public telemedicine fee lookup returns configured effective dates. Availability and booking paths reject dates outside that effective period; the read endpoint itself still returns fee metadata without a date-specific eligibility decision. Slot/booking response is authoritative.
2. The separate Admin fee-write route did not require a V2 revision token. It has been retired with `AVAILABILITY_V2_REQUIRED`; the Admin Control Centre already publishes fees through the bulk V2 endpoint.
3. Cash analytics previously counted joined ledger rows as paid orders. Duplicate receipt rows could inflate the paid-order count. Daily, collector and overall order counts now use distinct request references, while receipt amount sums and anomaly flags remain visible.
4. The root `app.js` still contains an older Admin availability form posting to the retired single-session endpoint. The active Admin Control Centre and Doctor availability workspace use V2 publication endpoints. The old root-page Admin form remains a frontend compatibility issue; it must not be treated as Preview-verified.
5. Live Admin and prescription entry pages use `admin-centre.js` and `prescription.js`; their bodies are in the outstanding live frontend archive comparison.

## Verification still required

- Run `npm run verify` with the repository checked out in a real Node environment.
- Run SQLite/D1 transaction scenarios, not only source-pattern assertions.
- Confirm the retired fee endpoint returns HTTP 410 in Preview and the V2 endpoint successfully publishes fees and availability.
- Confirm Admin and Doctor UI callers submit the current expected revision and refresh after a version conflict.
- Confirm cash analytics against fixtures with duplicate receipts, missing receipts, orphan receipts, mismatched amounts and actor mismatches.

No GitHub Actions run, D1 write, migration, Preview deployment or Production change was performed.
