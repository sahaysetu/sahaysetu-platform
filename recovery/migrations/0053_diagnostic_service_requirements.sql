-- 0053: Versioned Diagnostic Centre service preparation and screening guidance.
-- Additive only. Requirement text is authored by Admin and snapshotted into
-- generic diagnostic order items at booking time.
-- This file is not authorization to apply the migration to any D1 database.

CREATE TABLE IF NOT EXISTS diagnostic_service_requirements (
 id TEXT PRIMARY KEY,
 provider_id TEXT NOT NULL,
 centre_service_id TEXT NOT NULL,
 revision INTEGER NOT NULL CHECK(revision>=1),
 preparation_instructions TEXT NOT NULL DEFAULT '',
 screening_information TEXT NOT NULL DEFAULT '',
 acknowledgement_text TEXT NOT NULL DEFAULT 'I have read and understood the preparation and screening information for this service.',
 is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
 created_by TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 UNIQUE(provider_id,centre_service_id,revision),
 UNIQUE(id,provider_id,centre_service_id),
 FOREIGN KEY(centre_service_id,provider_id)
  REFERENCES diagnostic_centre_services(id,provider_id) ON DELETE CASCADE,
 CHECK(length(preparation_instructions)<=4000),
 CHECK(length(screening_information)<=4000),
 CHECK(length(acknowledgement_text) BETWEEN 10 AND 500),
 CHECK(length(preparation_instructions)>0 OR length(screening_information)>0)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostic_service_requirements_one_active
 ON diagnostic_service_requirements(provider_id,centre_service_id)
 WHERE is_active=1;
CREATE INDEX IF NOT EXISTS idx_diagnostic_service_requirements_offer
 ON diagnostic_service_requirements(centre_service_id,provider_id,is_active,revision);
