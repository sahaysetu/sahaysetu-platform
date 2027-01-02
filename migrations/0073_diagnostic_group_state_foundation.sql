-- Stage 3: authoritative, versioned diagnostic fulfilment-group state foundation.
-- Existing bookings are preserved and receive the safe initial state "scheduled".
ALTER TABLE diagnostic_service_booking_groups
 ADD COLUMN operational_status TEXT NOT NULL DEFAULT 'scheduled'
 CHECK (operational_status IN (
  'scheduled','assigned','in_progress','service_not_completed',
  'reattempt_pending','reschedule_pending','clarification_pending',
  'completed','cancelled'
 ));
ALTER TABLE diagnostic_service_booking_groups
 ADD COLUMN state_version INTEGER NOT NULL DEFAULT 0 CHECK (state_version >= 0);
ALTER TABLE diagnostic_service_booking_groups ADD COLUMN updated_at TEXT;
UPDATE diagnostic_service_booking_groups SET updated_at=created_at WHERE updated_at IS NULL;

CREATE TABLE IF NOT EXISTS diagnostic_group_state_events (
 id TEXT PRIMARY KEY,
 request_ref TEXT NOT NULL REFERENCES service_requests(reference) ON DELETE RESTRICT,
 group_id TEXT NOT NULL REFERENCES diagnostic_service_booking_groups(id) ON DELETE RESTRICT,
 previous_status TEXT NOT NULL,
 next_status TEXT NOT NULL,
 expected_version INTEGER NOT NULL CHECK (expected_version >= 0),
 resulting_version INTEGER NOT NULL CHECK (resulting_version > expected_version),
 actor_id TEXT NOT NULL,
 actor_role TEXT NOT NULL,
 note TEXT NOT NULL CHECK (length(trim(note)) >= 5),
 idempotency_key TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 UNIQUE(request_ref,idempotency_key),
 UNIQUE(group_id,resulting_version)
);
CREATE INDEX IF NOT EXISTS idx_diagnostic_group_state_events_request_time
 ON diagnostic_group_state_events(request_ref,created_at,id);
CREATE INDEX IF NOT EXISTS idx_diagnostic_group_state_events_group_version
 ON diagnostic_group_state_events(group_id,resulting_version);
