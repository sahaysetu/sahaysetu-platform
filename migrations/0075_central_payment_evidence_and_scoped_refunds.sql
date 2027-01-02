-- 0075: Central payment evidence and scoped, partial refund controls.
-- Additive only. Existing immutable receipts and refund history are retained.
ALTER TABLE service_payment_receipts
  ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'legacy_unknown'
  CHECK(payment_method IN ('cash','upi','bank_transfer','card','other','legacy_unknown'));
ALTER TABLE service_payment_receipts ADD COLUMN payment_reference TEXT;
ALTER TABLE service_payment_receipts ADD COLUMN payment_evidence_note TEXT;

ALTER TABLE service_refunds
  ADD COLUMN scope_type TEXT NOT NULL DEFAULT 'booking'
  CHECK(scope_type IN ('booking','group','appointment'));
ALTER TABLE service_refunds ADD COLUMN scope_ref TEXT;
ALTER TABLE service_refunds ADD COLUMN refund_method TEXT;
ALTER TABLE service_refunds ADD COLUMN completion_evidence TEXT;
ALTER TABLE service_refunds ADD COLUMN idempotency_key TEXT;

CREATE UNIQUE INDEX idx_service_refunds_idempotency
  ON service_refunds(idempotency_key)
  WHERE idempotency_key IS NOT NULL;
CREATE INDEX idx_service_refunds_scope_status
  ON service_refunds(request_ref,scope_type,scope_ref,status);
