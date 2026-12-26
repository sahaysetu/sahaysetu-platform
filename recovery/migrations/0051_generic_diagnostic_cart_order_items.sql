-- 0051: Generic Diagnostic Centre cart and immutable order-item foundation.
-- Provenance: newly authored from the read-only Preview D1 schema inspection
-- and docs/architecture/diagnostic-centre-schema-proposal-v1.md.
-- Additive only: legacy pathology cart/order tables and rows are untouched.
-- This file is not authorization to apply the migration to any D1 database.

-- Composite parent keys make the one-centre rule enforceable by SQLite foreign keys.
CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostic_carts_user_centre
 ON diagnostic_carts(user_id,lab_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostic_orders_request_centre
 ON diagnostic_orders(request_ref,lab_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostic_centre_services_id_provider
 ON diagnostic_centre_services(id,provider_id);

-- The applied baseline already has a global partial unique index on
-- service_requests(idempotency_key); do not create a duplicate index here.

-- Generic services share the existing patient cart header, but not its
-- legacy lab_test_id-only item table. The composite FK prevents a cart item
-- from belonging to a different centre than diagnostic_carts.lab_id.
CREATE TABLE IF NOT EXISTS diagnostic_cart_service_items (
 user_id TEXT NOT NULL,
 provider_id TEXT NOT NULL,
 centre_service_id TEXT NOT NULL,
 branch_id TEXT,
 added_at TEXT NOT NULL DEFAULT (datetime('now')),
 PRIMARY KEY(user_id,centre_service_id),
 FOREIGN KEY(user_id,provider_id)
  REFERENCES diagnostic_carts(user_id,lab_id) ON DELETE CASCADE,
 FOREIGN KEY(centre_service_id,provider_id)
  REFERENCES diagnostic_centre_services(id,provider_id) ON DELETE CASCADE,
 FOREIGN KEY(branch_id,provider_id)
  REFERENCES diagnostic_centre_branches(id,provider_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_diagnostic_cart_service_items_centre
 ON diagnostic_cart_service_items(provider_id,centre_service_id);
CREATE INDEX IF NOT EXISTS idx_diagnostic_cart_service_items_branch
 ON diagnostic_cart_service_items(provider_id,branch_id);

-- Shared booking context is the authoritative centre/branch/fulfilment
-- selection for all generic items in one request. It is tied to the existing
-- diagnostic order header using both request_ref and lab_id.
CREATE TABLE IF NOT EXISTS diagnostic_service_booking_context (
 request_ref TEXT PRIMARY KEY,
 provider_id TEXT NOT NULL,
 branch_id TEXT,
 collection_method TEXT NOT NULL
  CHECK(collection_method IN ('visit','home')),
 preferred_date TEXT NOT NULL,
 preferred_time TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 UNIQUE(request_ref,provider_id),
 FOREIGN KEY(request_ref,provider_id)
  REFERENCES diagnostic_orders(request_ref,lab_id) ON DELETE CASCADE,
 FOREIGN KEY(branch_id,provider_id)
  REFERENCES diagnostic_centre_branches(id,provider_id)
);

CREATE INDEX IF NOT EXISTS idx_diagnostic_service_booking_context_centre_date
 ON diagnostic_service_booking_context(provider_id,preferred_date,preferred_time);

-- Non-pathology items live here. No fake lab_test_id is created and the
-- legacy diagnostic_order_items NOT NULL constraint remains unchanged.
-- Centre ownership is enforced by matching both the booking context and offer.
CREATE TABLE IF NOT EXISTS diagnostic_order_service_items (
 id TEXT PRIMARY KEY,
 request_ref TEXT NOT NULL,
 provider_id TEXT NOT NULL,
 centre_service_id TEXT NOT NULL,
 service_code_snapshot TEXT NOT NULL,
 service_name_snapshot TEXT NOT NULL,
 department_name_snapshot TEXT NOT NULL,
 modality_snapshot TEXT,
 offer_revision_snapshot INTEGER NOT NULL CHECK(offer_revision_snapshot>=1),
 price_paise_snapshot INTEGER NOT NULL CHECK(price_paise_snapshot>=0),
 discount_percent_snapshot INTEGER NOT NULL
  CHECK(discount_percent_snapshot BETWEEN 0 AND 80),
 discount_paise_snapshot INTEGER NOT NULL CHECK(discount_paise_snapshot>=0),
 final_price_paise_snapshot INTEGER NOT NULL CHECK(final_price_paise_snapshot>=0),
 requirement_revision_snapshot INTEGER,
 requirement_snapshot_json TEXT
  CHECK(requirement_snapshot_json IS NULL OR json_valid(requirement_snapshot_json)),
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 UNIQUE(request_ref,centre_service_id),
 CHECK(discount_paise_snapshot<=price_paise_snapshot),
 CHECK(final_price_paise_snapshot=price_paise_snapshot-discount_paise_snapshot),
 FOREIGN KEY(request_ref,provider_id)
  REFERENCES diagnostic_service_booking_context(request_ref,provider_id) ON DELETE CASCADE,
 FOREIGN KEY(centre_service_id,provider_id)
  REFERENCES diagnostic_centre_services(id,provider_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_diagnostic_order_service_items_request
 ON diagnostic_order_service_items(request_ref,provider_id);
CREATE INDEX IF NOT EXISTS idx_diagnostic_order_service_items_offer
 ON diagnostic_order_service_items(centre_service_id,provider_id);
