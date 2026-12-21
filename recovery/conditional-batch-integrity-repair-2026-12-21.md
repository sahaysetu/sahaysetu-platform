# Conditional batch integrity repair — 2026-12-21

## Scope and safety boundary

Implemented the conditional-write repairs identified in the Worker SQL/batch audit. Work is isolated on `repair/conditional-batch-integrity`, based on audited `main` commit `a82f5076828356f56adb9c94facb9da90d8c818d`.

No D1 data was written. No migration was added or applied. No Preview or Production deployment/settings were changed. No GitHub Actions runner was used.

## Repairs

1. **Account recovery issuance**
   - New reset-token insertion now immediately follows the pending-to-issued recovery-request update and is guarded by `changes()=1`. First issuance no longer depends on an old unused token existing.
   - For patient accounts, `reset_token_id` is set only after the patient reset-token row exists, preserving its foreign key. Staff reset tokens remain in the staff token table and are not written into the patient-token foreign key.
   - Old unused tokens are invalidated only after the new token exists and exclude the newly inserted token.
   - Audit rows are conditioned on the exact new token row existing.

2. **Telemedicine record version integrity**
   - Older versions are revoked only if the new version row exists for the same request, version and Doctor.
   - A stale encounter update therefore cannot revoke the previously valid prescription link.

3. **Provider and Admin home-collection cancellation**
   - Diagnostic tracking cancellation no longer depends on the optional collection-job UPDATE having changed a row.
   - If the job row is absent, or already cancelled, the service request and diagnostic order can still be reconciled; an active non-cancelled job prevents the diagnostic transition.
   - Cancellation audit insertion is tied to the service-request transition, not to whether a diagnostic-history row happened to be inserted.

4. **Admin collection-plan updates**
   - The collection-job write is conditional on its linked service request still existing in accepted/confirmed state, preventing an orphaned job update when the service request is missing or no longer active.
   - Both primary batch results are checked.

5. **Collection-agent onboarding**
   - Staff-account creation is conditional on the application still being pending.
   - Profile creation is conditional on the staff account having been created.
   - Approval checks the application transition result before returning success.
   - Rejection audit insertion is conditional on a successful pending-to-rejected transition.

6. **Related audit integrity gaps**
   - Lab-test offer and clinic update audits are conditional on a successful row update.
   - Clinic update checks the affected-row result.
   - Telemedicine fee set/unpublish audits are conditional on an actual mutation.
   - Staff deactivation audit is inserted immediately after the account deactivation transition, before session deletion, so zero active sessions cannot suppress the audit.

7. **Collection-agent milestone concurrency review**
   - No source rewrite was necessary: the first job transition already checks the expected diagnostic tracking state; the second diagnostic transition checks the expected job state and requires the first statement to have changed a row; the handler checks both results.
   - Added a dedicated regression assertion to preserve this two-sided guard.

## Regression evidence

Added 11 focused cases in `tests/admin-security-financial-regression.test.mjs` covering:
- first account-recovery issuance and token foreign-key-safe ordering;
- stale telemedicine version rejection;
- provider cancellation with a missing collection job;
- Admin cancellation with a missing collection job;
- collection-plan update with a missing/inactive linked request;
- agent approval/rejection concurrency;
- collection-agent milestone stale-state guards;
- conditional lab-offer, clinic, telemedicine-fee and staff-deactivation audit behavior.

All 11 new regression cases passed in a lightweight assertion harness.

The complete regression file was also exercised in that harness: 51 cases, 45 passed. The six failures are unchanged from the same test file on base `main` (provider-document reviewer attribution, cash-analytics duplicate-receipt assertion, clinic/provider configuration audit assertion, provider-application audit assertion, diagnostic-package creation assertion, and Admin single-session availability assertion). They are recorded as pre-existing baseline failures, not attributed to this repair.

A source scan checked 473 directly bound `env.DB.prepare(...).bind(...)` statements: zero placeholder/bind-count mismatches. Worker and test source parsed successfully.

**Not run:** `npm test`, `npm run check`, or the consolidated package verification. The lightweight harness is regression evidence, not a substitute for the repository's Node test runner. Run the consolidated checks after the outstanding baseline test mismatches are resolved or explicitly accepted.

## Git checkpoint

- Repository: `sahaysetu/sahaysetu-platform`
- Branch: `repair/conditional-batch-integrity`
- Latest branch commit: `9d8bbbe69fdbc763121f33db218e874673e40b3f`
- Worker blob: `a319aac4062582daf811d02ab8847dab3474fdbd`
- Regression-test blob: `fe92983cd9ffb3267210adeaa0024419a76e9a39`
- Draft PR: https://github.com/sahaysetu/sahaysetu-platform/pull/1
- Base branch `main` remains unchanged.
