-- 0052: Service- and branch-scoped Diagnostic Centre availability.
-- Provenance: newly authored from the read-only Preview D1 schema and the
-- approved product constraint that patient-facing scheduling remains days,
-- dates and timing (no separate slot-generation UI).
-- Additive only. Legacy diagnostic_schedule_* tables remain unchanged.
-- This file is not authorization to apply the migration to any D1 database.

CREATE TABLE IF NOT EXISTS diagnostic_service_schedule_publications (
 id TEXT PRIMARY KEY,
 provider_id TEXT NOT NULL,
 centre_service_id TEXT NOT NULL,
 branch_id TEXT,
 fulfilment_method TEXT NOT NULL CHECK(fulfilment_method IN ('visit','home')),
 effective_from TEXT NOT NULL,
 effective_to TEXT,
 timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
 revision INTEGER NOT NULL CHECK(revision>=1),
 status TEXT NOT NULL DEFAULT 'published'
  CHECK(status IN ('published','superseded','withdrawn')),
 created_by TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 CHECK(effective_to IS NULL OR effective_to>=effective_from),
 UNIQUE(id,provider_id,centre_service_id),
 FOREIGN KEY(centre_service_id,provider_id)
  REFERENCES diagnostic_centre_services(id,provider_id) ON DELETE CASCADE,
 FOREIGN KEY(branch_id,provider_id)
  REFERENCES diagnostic_centre_branches(id,provider_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostic_service_schedule_revision
 ON diagnostic_service_schedule_publications(
  centre_service_id,COALESCE(branch_id,''),fulfilment_method,revision
 );
CREATE INDEX IF NOT EXISTS idx_diagnostic_service_schedule_current
 ON diagnostic_service_schedule_publications(
  provider_id,centre_service_id,branch_id,fulfilment_method,status,effective_from,effective_to
 );
CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostic_service_schedule_one_published
 ON diagnostic_service_schedule_publications(
  centre_service_id,COALESCE(branch_id,''),fulfilment_method
 ) WHERE status='published';

-- Weekly opening windows, not generated patient-facing slots. A patient
-- chooses a date and time within a published window.
CREATE TABLE IF NOT EXISTS diagnostic_service_schedule_windows (
 id TEXT PRIMARY KEY,
 publication_id TEXT NOT NULL,
 provider_id TEXT NOT NULL,
 centre_service_id TEXT NOT NULL,
 weekday INTEGER NOT NULL CHECK(weekday BETWEEN 0 AND 6),
 start_time TEXT NOT NULL,
 end_time TEXT NOT NULL,
 capacity INTEGER NOT NULL DEFAULT 1 CHECK(capacity BETWEEN 1 AND 500),
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 CHECK(start_time<end_time),
 UNIQUE(publication_id,weekday,start_time,end_time),
 FOREIGN KEY(publication_id,provider_id,centre_service_id)
  REFERENCES diagnostic_service_schedule_publications(id,provider_id,centre_service_id)
  ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_diagnostic_service_schedule_windows_lookup
 ON diagnostic_service_schedule_windows(publication_id,weekday,start_time,end_time);

-- Date-specific closures or replacement opening windows. A closed date has
-- no start/end; an override must provide a valid time range.
CREATE TABLE IF NOT EXISTS diagnostic_service_schedule_exceptions (
 id TEXT PRIMARY KEY,
 publication_id TEXT NOT NULL,
 provider_id TEXT NOT NULL,
 centre_service_id TEXT NOT NULL,
 exception_date TEXT NOT NULL,
 exception_type TEXT NOT NULL CHECK(exception_type IN ('closed','override')),
 start_time TEXT,
 end_time TEXT,
 capacity INTEGER CHECK(capacity IS NULL OR capacity BETWEEN 1 AND 500),
 note TEXT,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 CHECK(
  (exception_type='closed' AND start_time IS NULL AND end_time IS NULL)
  OR
  (exception_type='override' AND start_time IS NOT NULL AND end_time IS NOT NULL AND start_time<end_time)
 ),
 FOREIGN KEY(publication_id,provider_id,centre_service_id)
  REFERENCES diagnostic_service_schedule_publications(id,provider_id,centre_service_id)
  ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_diagnostic_service_schedule_exceptions_date
 ON diagnostic_service_schedule_exceptions(publication_id,exception_date);
CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostic_service_schedule_closed_date
 ON diagnostic_service_schedule_exceptions(publication_id,exception_date)
 WHERE exception_type='closed';
CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostic_service_schedule_override_window
 ON diagnostic_service_schedule_exceptions(publication_id,exception_date,start_time,end_time)
 WHERE exception_type='override';

-- Tie a generic booking to the exact published schedule revision/window used
-- at submission. Existing rows remain NULL and legacy pathology is untouched.
ALTER TABLE diagnostic_service_booking_context
 ADD COLUMN schedule_publication_id TEXT
 REFERENCES diagnostic_service_schedule_publications(id) ON DELETE SET NULL;
ALTER TABLE diagnostic_service_booking_context
 ADD COLUMN schedule_window_id TEXT
 REFERENCES diagnostic_service_schedule_windows(id) ON DELETE SET NULL;
ALTER TABLE diagnostic_service_booking_context
 ADD COLUMN schedule_revision INTEGER
 CHECK(schedule_revision IS NULL OR schedule_revision>=1);
ALTER TABLE diagnostic_service_booking_context
 ADD COLUMN schedule_exception_id TEXT
 REFERENCES diagnostic_service_schedule_exceptions(id) ON DELETE SET NULL;
