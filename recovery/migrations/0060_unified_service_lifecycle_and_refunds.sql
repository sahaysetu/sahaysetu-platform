-- 0060: Unified service journey events and Admin-managed refunds.
-- Additive only: existing booking, tracking, payment and receipt history is retained.
CREATE TABLE IF NOT EXISTS service_lifecycle_events (
  id TEXT PRIMARY KEY,
  request_ref TEXT NOT NULL REFERENCES service_requests(reference) ON DELETE RESTRICT,
  event_key TEXT NOT NULL,
  journey_label TEXT NOT NULL,
  actor_id TEXT,
  actor_role TEXT NOT NULL,
  note TEXT,
  event_data_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(event_data_json)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(request_ref, event_key)
);
CREATE INDEX IF NOT EXISTS idx_service_lifecycle_events_request_time
  ON service_lifecycle_events(request_ref, created_at, id);
CREATE INDEX IF NOT EXISTS idx_service_lifecycle_events_actor_time
  ON service_lifecycle_events(actor_role, actor_id, created_at);

CREATE TABLE IF NOT EXISTS service_refunds (
  id TEXT PRIMARY KEY,
  request_ref TEXT NOT NULL REFERENCES service_requests(reference) ON DELETE RESTRICT,
  receipt_number TEXT,
  refund_amount_paise INTEGER NOT NULL CHECK(refund_amount_paise > 0),
  reason TEXT NOT NULL CHECK(length(trim(reason)) > 0),
  status TEXT NOT NULL CHECK(status IN ('initiated','completed')),
  initiated_by TEXT NOT NULL,
  initiated_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_by TEXT,
  completed_at TEXT,
  refund_reference TEXT,
  completion_note TEXT,
  CHECK(
    (status='initiated' AND completed_by IS NULL AND completed_at IS NULL)
    OR
    (status='completed' AND completed_by IS NOT NULL AND completed_at IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS idx_service_refunds_request_time
  ON service_refunds(request_ref, initiated_at, id);
CREATE INDEX IF NOT EXISTS idx_service_refunds_status_time
  ON service_refunds(status, initiated_at);
