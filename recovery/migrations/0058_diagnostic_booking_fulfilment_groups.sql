-- 0058: Independent fulfilment and scheduling groups for one-centre bookings.
-- One patient order may contain a Centre Visit group and a Home Collection
-- group. Each group owns its branch, date, time and (when required) address.
-- Additive only: existing orders and shared booking context are preserved.
-- This migration is source-only until separately approved for a D1 database.

CREATE TABLE IF NOT EXISTS diagnostic_service_booking_groups (
 id TEXT PRIMARY KEY,
 request_ref TEXT NOT NULL,
 provider_id TEXT NOT NULL,
 branch_id TEXT NOT NULL,
 fulfilment_method TEXT NOT NULL CHECK(fulfilment_method IN ('visit','home')),
 preferred_date TEXT NOT NULL,
 preferred_time TEXT NOT NULL,
 collection_address TEXT,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 UNIQUE(id,request_ref,provider_id),
 UNIQUE(request_ref,fulfilment_method),
 CHECK(
  (fulfilment_method='visit' AND (collection_address IS NULL OR length(trim(collection_address))=0))
  OR
  (fulfilment_method='home' AND length(trim(COALESCE(collection_address,'')))>=8)
 ),
 FOREIGN KEY(request_ref,provider_id)
  REFERENCES diagnostic_service_booking_context(request_ref,provider_id) ON DELETE CASCADE,
 FOREIGN KEY(branch_id,provider_id)
  REFERENCES diagnostic_centre_branches(id,provider_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_diagnostic_booking_groups_centre_schedule
 ON diagnostic_service_booking_groups(provider_id,branch_id,fulfilment_method,preferred_date,preferred_time);

-- Existing rows remain NULL and continue to use their original shared context.
-- New bookings attach each immutable service item to exactly one group.
ALTER TABLE diagnostic_order_service_items
 ADD COLUMN booking_group_id TEXT
 REFERENCES diagnostic_service_booking_groups(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_diagnostic_order_service_items_booking_group
 ON diagnostic_order_service_items(booking_group_id,request_ref,provider_id);
