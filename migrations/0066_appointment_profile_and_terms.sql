-- Appointment booking profile measurements and versioned consultation terms/consents.
-- Additive only: existing appointments and consent records remain unchanged.
ALTER TABLE service_requests ADD COLUMN patient_height_cm REAL CHECK(patient_height_cm IS NULL OR patient_height_cm BETWEEN 30 AND 250);
ALTER TABLE service_requests ADD COLUMN patient_weight_kg REAL CHECK(patient_weight_kg IS NULL OR patient_weight_kg BETWEEN 1 AND 500);

CREATE TABLE IF NOT EXISTS appointment_terms (
  terms_key TEXT PRIMARY KEY CHECK (terms_key IN ('teleconsultation','clinic_consultation')),
  version TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS appointment_consents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_ref TEXT NOT NULL REFERENCES service_requests(reference) ON DELETE CASCADE,
  consent_type TEXT NOT NULL CHECK (consent_type IN ('teleconsultation_terms','video_call_consent','clinic_consultation_terms')),
  terms_version TEXT NOT NULL,
  terms_text_snapshot TEXT NOT NULL,
  consented INTEGER NOT NULL CHECK (consented IN (0,1)),
  consented_at TEXT NOT NULL DEFAULT (datetime('now')),
  source TEXT NOT NULL DEFAULT 'web',
  UNIQUE(request_ref, consent_type)
);
CREATE INDEX IF NOT EXISTS idx_appointment_consents_request ON appointment_consents(request_ref, consent_type);
