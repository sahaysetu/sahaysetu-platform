# SAHAYSETU — Generic Diagnostic Booking Core (Migration 0051)

**Status:** Source-only migration draft committed to `main`; not applied to D1.  
**Migration:** `recovery/migrations/0051_generic_diagnostic_cart_order_items.sql`  
**Provenance:** Newly authored from the read-only Preview D1 table definitions and the existing Diagnostic Centre schema proposal.  
**Safety:** No D1 writes, migration execution, Worker deployment, Preview/Production configuration changes, GitHub Actions, branches or PRs were performed.

## Why this is additive

The existing pathology cart stores `lab_test_id` in `diagnostic_cart_items`. The existing `diagnostic_order_items.lab_test_id` is NOT NULL and references `lab_tests`. Imaging, cardiac, pulmonary, urology and other generic services must not be represented by fake pathology test IDs.

Migration 0051 therefore adds a separate generic cart-item table, booking-context table and generic order-item table. Existing pathology tables and records remain unchanged.

## Integrity rules

- A partial unique index protects non-NULL booking idempotency keys across legacy and generic request submission paths.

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

The SQL was executed against a disposable in-memory SQLite schema constructed from the exact parent table definitions returned by the read-only Preview D1 schema inspection. The check confirmed:
- migration SQL executes successfully;
- `PRAGMA foreign_key_check` returns no violations;
- a cart item with a different provider is rejected;
- a booking context with a different provider than its diagnostic order is rejected;
- the legacy pathology order-item `lab_test_id` remains NOT NULL;
- a valid generic order item can be inserted with price snapshots.

This is a focused SQLite compatibility check, not a full migration-suite or Worker integration test. Migration 0051 has **not** been applied to Preview D1.


## Idempotency integrity

Migration 0051 adds a partial unique index over non-NULL `service_requests.idempotency_key` values. The generic booking endpoint checks for an existing request before availability checks, then relies on the unique index as the final concurrency guard.
