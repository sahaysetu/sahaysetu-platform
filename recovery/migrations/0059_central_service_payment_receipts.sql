-- 0059: Central Admin-confirmed service receipts.
-- One immutable receipt per booking reference, shared by doctor and diagnostic services.
-- No PDF or image is stored; the receipt is rendered from this compact snapshot on demand.
CREATE TABLE IF NOT EXISTS service_payment_receipts (
 request_ref TEXT PRIMARY KEY REFERENCES service_requests(reference) ON DELETE RESTRICT,
 receipt_number TEXT NOT NULL UNIQUE,
 received_at TEXT NOT NULL,
 received_by TEXT NOT NULL,
 payment_amount_paise INTEGER NOT NULL CHECK(payment_amount_paise > 0),
 snapshot_json TEXT NOT NULL CHECK(json_valid(snapshot_json)),
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_service_payment_receipts_received_at
 ON service_payment_receipts(received_at);
