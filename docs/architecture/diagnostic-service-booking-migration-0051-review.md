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
- Generic order context references the existing order header through `(request_ref, provider_id) → (diagnostic_orders.request_ref, diagnostic_orders.lab_id)`.
- Each generic order item must match both its booking context centre and its centre-service offer centre.
- Branch references must belong to the selected centre.
- Order items preserve service identity, offer revision, price, discount, final amount and optional preparation-requirement snapshots.
- Price snapshots are constrained so discount cannot exceed price and final price must equal price less discount.
- No fake `lab_test_id` is introduced; no legacy order-item constraint is altered.

## Deliberate boundary

This migration is only the generic cart/order-item persistence foundation. It does **not** make generic services bookable. The next source phase must implement and test:
1. service-specific schedule publication and date/time availability;
2. patient catalogue search and one-centre cart operations;
3. server-side price, branch, fulfilment and preparation validation;
4. idempotent request/order creation and Admin/centre/agent read paths;
5. patient tracking and history snapshots.

Do not publish generic offers or expose them to patient checkout until those paths are complete. Existing pathology booking continues through its current routes and tables.

## Verification performed

An executable Node `node:sqlite` regression test has been added to apply the captured pre-0050 Preview schema snapshot followed by migrations 0050–0053 and exercise centre ownership, idempotency, order snapshots, schedule capacity and cancellation release. The repository execution container does not currently have a checkout and cannot reach GitHub directly, so this new test has **not yet been run**. The previous focused SQL check predates the latest 0051 edit and is not treated as validation of the current file.

Migration 0051 has **not** been applied to Preview D1.


## Idempotency integrity

The captured Preview baseline and current live Preview D1 both already contain `idx_service_requests_global_idempotency`, a partial unique index over non-NULL `service_requests.idempotency_key` values. Migration 0051 deliberately does not add a second index. The generic booking endpoint checks for an existing request before availability checks, then relies on the existing unique index as the final concurrency guard.
