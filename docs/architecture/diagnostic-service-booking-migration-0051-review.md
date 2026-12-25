# SAHAYSETU — Generic Diagnostic Booking Core (Migration 0051)

**Status:** Source-only migration draft committed to `main`; not applied to D1.  
**Migration:** `recovery/migrations/0051_generic_diagnostic_cart_order_items.sql`  
**Provenance:** Newly authored from the read-only Preview D1 table definitions and the existing Diagnostic Centre schema proposal.  
**Safety:** No D1 writes, migration execution, Worker deployment, Preview/Production configuration changes, GitHub Actions, branches or PRs were performed.

## Why this is additive

The existing pathology cart stores `lab_test_id` in `diagnostic_cart_items`. The existing `diagnostic_order_items.lab_test_id` is NOT NULL and references `lab_tests`. Imaging, cardiac, pulmonary, urology and other generic services must not be represented by fake pathology test IDs.

Migration 0051 therefore adds a separate generic cart-item table, booking-context table and generic order-item table. Existing pathology tables and records remain unchanged.

## Integrity rules

- The captured Preview baseline already contains a global partial unique index on non-NULL `service_requests.idempotency_key`; migration 0051 does not create a duplicate index.

- Generic cart items reference the existing cart header through the composite key `(user_id, provider_id) → (diagnostic_carts.user_id, diagnostic_carts.lab_id)`.
- Generic cart items persist the selected branch as well as the centre. The Worker validates that every item belongs to one verified branch and restores that branch after account-cart sync, so branch-specific schedules are not lost.
- Generic order context references the existing order header through `(request_ref, provider_id) → (diagnostic_orders.request_ref, diagnostic_orders.lab_id)`.
- Each generic order item must match both its booking context centre and its centre-service offer centre.
- Branch references must belong to the selected centre.
- Order items preserve service identity, offer revision, price, discount, final amount and optional preparation-requirement snapshots.
- Price snapshots are constrained so discount cannot exceed price and final price must equal price less discount.
- No fake `lab_test_id` is introduced; no legacy order-item constraint is altered.

## Deliberate boundary

This migration remains the generic cart/order-item persistence foundation. The current `main` Worker source includes generic service search, method-specific availability, branch-aware account carts, preparation acknowledgement, server-side price confirmation, idempotent booking, and generic order snapshots. Existing pathology booking continues through its current routes and tables. These paths remain source-only until the missing migrations are safely applied and the existing Preview runtime can be validated; do not treat source tests as proof of deployed behaviour.

## Verification performed

An executable Node `node:sqlite` regression test applies the captured pre-0050 Preview schema snapshot followed by migrations 0049–0053 and exercises centre ownership, branch ownership, idempotency, order snapshots, schedule capacity and cancellation release. The latest Cloudflare Workers Build verification run `55f30791-5a2b-4512-9dd3-71aade4dee5e` executed `npm run verify`: **252 tests passed, 0 failed, 0 skipped**. Regression coverage includes branch preservation, published fulfilment support, Centre Visit address optionality, and explicit confirmation of the current payable amount. The deploy command was temporarily replaced with a no-op for that run and restored afterward.

Migration 0051 has **not** been applied to Preview D1.

## Application and Worker compatibility gate

The migration files are stored under `recovery/migrations/`. The current `wrangler.jsonc` does not declare a `migrations_dir`, and `package.json` does not define a migration command. Do not assume a normal Wrangler deploy will apply these files. Any future application plan must explicitly execute 0051, 0052 and 0053 in order, after confirming the exact Preview baseline and the approved D1 execution method.

The current Worker source already references the tables introduced by 0051–0053. In particular, legacy patient cart, request history, Admin request/payment and Collection Agent request reads include queries against `diagnostic_cart_service_items` or `diagnostic_order_service_items`. Until the missing tables exist, deploying that Worker against the current Preview schema is not backward-compatible. This is a hard release gate; no deployment or D1 migration is authorized by this review.


## Idempotency integrity

The captured Preview baseline and current live Preview D1 both already contain `idx_service_requests_global_idempotency`, a partial unique index over non-NULL `service_requests.idempotency_key` values. Migration 0051 deliberately does not add a second index. The generic booking endpoint checks for an existing request before availability checks, then relies on the existing unique index as the final concurrency guard.
