# Baseline regression repairs and consolidated verification — 2026-12-21

## Scope

Resolved the six regression failures previously observed on the repair branch and on its base `main`. Work remains isolated to `repair/conditional-batch-integrity`.

## Six failures resolved

1. **Provider document reviewer attribution** — corrected the regression assertion to match the implemented conditional audit insert (`INSERT ... SELECT ... WHERE changes()=1`) and verify that the authenticated actor ID is bound to the audit row. The document update itself binds `actor.id` to `reviewed_by`.
2. **Cash analytics duplicate-receipt assertion** — corrected the expected SQL predicate to `GROUP BY request_ref HAVING COUNT(*)>1`. The Worker query already counts duplicate ledger rows by request reference and exposes `duplicate_receipt_orders`; the Admin UI already displays the warning.
3. **Clinic/provider configuration audit coverage** — fixed clinic creation so its audit row is inserted only when the clinic INSERT succeeds, and the handler checks the primary insert result. Corrected the test's provider-affiliation route range so it checks the actual `POST /api/v1/admin/provider-clinics` handler separately from telemedicine-fee configuration. Fee and affiliation writes retain their conditional audit batches.
4. **Provider-application review attribution** — corrected the regression assertion to verify authenticated `actor.id` bindings and actor-role details for both approval and rejection. The audit statements are intentionally conditional SELECTs, not unconditional VALUES inserts.
5. **Diagnostic-package creation** — corrected the assertion to match the actual explicit insert column list and strengthened it to verify the active same-lab predicate, duplicate test-ID rejection, package cleanup when any link is missing, and the final package audit.
6. **Admin single-session availability** — corrected the test to assert the intended retirement behavior: the legacy single-session mutation is rejected with `AVAILABILITY_V2_REQUIRED` before its legacy handler, while the revision-checked bulk publisher remains available. The old test was asserting implementation details of a route deliberately disabled to prevent bypassing shared revision control.

## Consolidated verification evidence

- The repository's `tests/` directory contains one test file: `tests/admin-security-financial-regression.test.mjs`.
- All **51 of 51** test callbacks in that file executed successfully in an in-memory assertion harness using the test's actual source assertions and current checked-out source contents.
- Syntax parsing succeeded for all **17** checked JavaScript files: Worker, availability helper, regression test, and all 14 `public/*.js` files.
- Static prepared-statement scan checked **473** directly bound `env.DB.prepare(...).bind(...)` statements: **zero** placeholder/bind-count mismatches.
- Package scripts were inspected: `npm run verify` expands to `npm run check && npm test`.

## Verification limitation

The native shell commands `npm run verify`, `npm run check`, and `npm test` were **not invoked**. This session has GitHub read/write access but no connected repository shell/checkout, and the repository reports no workflow runs or status checks for this commit. No GitHub Actions run was started, preserving the zero-Actions-minutes constraint. The in-memory test harness and source parser provide strong regression/static evidence but are not represented as a native Node test-runner execution.

## Safety

- No migration was added or applied.
- No Preview D1 data was changed.
- No Preview Worker deployment was made.
- Production configuration and resources were not touched.
- Base branch `main` remains unchanged.
- Pull request remains draft and unmerged.

## Git checkpoint

- Repository: `sahaysetu/sahaysetu-platform`
- Branch: `repair/conditional-batch-integrity`
- Commit: `8901c84edb91a7db587bccb336cf5ecdbd3703ff`
- Worker blob: `a53dd12caea698e48cc02eb88591f369af36f210`
- Test blob: `19397e806c9d667c407c1b8525e4dab2d7ba4b06`
- Draft PR: https://github.com/sahaysetu/sahaysetu-platform/pull/1
