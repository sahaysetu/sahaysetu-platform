# High-risk Worker reconciliation — diagnostic finance, booking, auth, privacy and prescriptions
Date: 2026-12-22
Repository: `sahaysetu/sahaysetu-platform`, branch `main`

## Scope

Read-only review of current Worker route implementations and existing regression tests, followed by two targeted source changes and corresponding regression tests.

Reviewed:
- Diagnostic cash confirmation, ledger, analytics and laboratory status transitions.
- Admin booking status transitions and home-collection cancellation.
- Patient registration/login, manual password recovery, reset-token consumption and session invalidation.
- Patient self-service deletion and Super Admin privacy-request deletion.
- Prescription version issuance, secure-link rotation, access and revocation.

No live Preview requests, D1 writes, migrations, deployments, Production operations or GitHub Actions runs were performed. Native Node tests have not been executed.

## Findings and disposition

### A. Diagnostic cash and receipt integrity — no new confirmed defect in reviewed paths

The reviewed cash-confirmation route:
- Restricts home-collection cash confirmation to the assigned Collection Agent after assignment acceptance and arrival/collection milestones.
- Restricts centre-visit cash confirmation to the owning verified active laboratory.
- Uses the stored final payable amount, not a client-supplied amount.
- Changes payment only from `unpaid` to `paid` and only when the saved amount still matches.
- Inserts the receipt ledger row only when the payment update changed one row.
- Uses `diagnostic_cash_ledger.request_ref` as the primary key, preventing a second receipt for the same order.
- Adds status history and audit rows conditionally after the ledger insert.

The cash analytics route reconciles paid orders against ledger rows and reports missing receipts, amount/actor mismatches, orphan receipts and duplicate receipt anomalies. The Admin payment history query is bounded to 300 orders and fetches status history in batches of 100 references.

Laboratory status changes use a conditional update from the expected current tracking status and batch status history/audit rows with the transition.

**Disposition:** preserve the existing controls. Native test execution and live role-based verification remain outstanding.

### B. Booking and cancellation transactions — reviewed paths retain conditional atomicity

Admin status changes:
- Require Admin authentication.
- Require patient and doctor contact outcomes plus availability verification before confirming non-diagnostic appointments.
- Prevent reactivation of rejected/cancelled bookings and backward transitions from completed.
- Prevent cancellation after home collection has entered protected operational milestones.
- Batch the booking status update, audit and applicable collection cancellation/tracking/history changes.
- Use the previous status in the conditional update so stale concurrent updates return conflict.

The booking creation path inserts the service request and its coordination/diagnostic side effects in one D1 batch. It returns success only when the primary service-request insert changes a row. The telemedicine fee snapshot is revalidated in the insert predicate, and consent is inserted as part of the same batch for video/audio bookings.

**Disposition:** no additional source change made in this pass. Runtime concurrency, idempotency and cancellation checks remain required.

### C. Authentication and account recovery — reviewed controls

- Patient registration is restricted to patient role and creates the account, optional address and session in one batch.
- Login uses per-email failed-attempt throttling and stores only a hash of the bearer token in the session table.
- Password recovery requires explicit manual identity-verification consent and rate-limits requests per email.
- Super Admin recovery issuance is limited to active matching accounts, creates a single-use 30-minute reset token, and records the review.
- Reset consumes the token, changes the password, invalidates other outstanding reset tokens and revokes active sessions in one batch.
- Password reset success is returned only when the password update changed a row.

**Residual:** the inspected login/recovery throttles are per email. No IP/device-level throttling was established from these routes. This is a defence-in-depth review item, not a claim that the existing per-email controls are absent.

### D. Privacy and prescription lifecycle — defect found and fixed

**Confirmed defect:** both patient deletion pathways anonymised/unlinked patient booking records without revoking previously issued secure prescription-link tokens. Since secure-link access checks the token hash and `revoked_at`, an old external prescription link could remain usable after patient account deletion.

**Fixes committed:**
1. Patient self-service deletion now revokes every prescription version associated with the patient's bookings before unlinking/anonymising those bookings.
2. Super Admin completion of a patient deletion privacy request now performs the same revocation before account anonymisation.
3. Doctor secure-link regeneration now requires the booking still to have a linked patient account, preventing regeneration for an anonymised/deleted patient booking.
4. Updated the self-service deletion batch result index after adding the revocation statement, preserving the success check against the actual user-disable statement.
5. Updated the Super Admin privacy-deletion result index after adding the revocation statement, preserving the completion check against the privacy-request update.

The prescription versioning path already revokes prior versions when a new corrected version is issued. This change closes the deletion-path gap without deleting retained clinical records or changing their contents.

## Commits

- `5e8fffcf` — revoke prescription links during patient deletion.
- `5d678647` — add self-service deletion/link-regeneration regression coverage.
- `51147101` — revoke prescription links on reviewed privacy deletion.
- `a056272c` — add Super Admin privacy-deletion regression coverage.

## Verification status

- Source inspection: completed for the paths listed above.
- Regression tests: added/updated in `tests/admin-security-financial-regression.test.mjs`.
- Native Node test runner: **not executed**.
- Preview runtime verification: **not executed**.
- Preview deployment / D1 migration / D1 write: **not performed**.
- Production: untouched.

## Next acceptance gates

1. Execute the full native verification suite only after explicit permission for another run.
2. Verify cash confirmation and duplicate receipt rejection with both Collection Agent and owning Laboratory roles in Preview using safe test records.
3. Verify Admin cancellation before and after collection milestones, including concurrent/stale status changes.
4. Verify patient and staff reset links are single-use and session revocation is effective.
5. Verify both deletion paths revoke existing prescription links, preserve the intended clinical retention record, and prevent a Doctor from regenerating a link after anonymisation.
6. Continue SQL compilation/bind validation and authenticated Preview runtime checks before any deployment consideration.
