-- Stage 4: diagnostic group exception coordination.
-- Additive only: preserves existing bookings, groups, schedules, and audit history.
CREATE TABLE IF NOT EXISTS diagnostic_group_clarifications (
 id TEXT PRIMARY KEY,
 request_ref TEXT NOT NULL REFERENCES service_requests(reference) ON DELETE RESTRICT,
 group_id TEXT NOT NULL REFERENCES diagnostic_service_booking_groups(id) ON DELETE RESTRICT,
 question TEXT NOT NULL CHECK(length(trim(question)) >= 5),
 status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','responded','closed')),
 asked_by TEXT NOT NULL,
 asked_by_role TEXT NOT NULL,
 response TEXT,
 responded_by TEXT,
 asked_at TEXT NOT NULL DEFAULT (datetime('now')),
 responded_at TEXT,
 closed_at TEXT,
 CHECK((status='open' AND response IS NULL AND responded_at IS NULL AND closed_at IS NULL)
    OR (status='responded' AND response IS NOT NULL AND responded_at IS NOT NULL AND closed_at IS NULL)
    OR (status='closed' AND closed_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_diagnostic_group_clarifications_group_status
 ON diagnostic_group_clarifications(group_id,status,asked_at);
CREATE INDEX IF NOT EXISTS idx_diagnostic_group_clarifications_request_time
 ON diagnostic_group_clarifications(request_ref,asked_at);

CREATE TABLE IF NOT EXISTS diagnostic_group_assignments (
 id TEXT PRIMARY KEY,
 request_ref TEXT NOT NULL REFERENCES service_requests(reference) ON DELETE RESTRICT,
 group_id TEXT NOT NULL REFERENCES diagnostic_service_booking_groups(id) ON DELETE RESTRICT,
 assigned_agent_staff_id TEXT REFERENCES staff_accounts(id) ON DELETE RESTRICT,
 assigned_by TEXT NOT NULL,
 assigned_by_role TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','released','completed')),
 note TEXT NOT NULL CHECK(length(trim(note)) >= 5),
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_diagnostic_group_one_active_assignment
 ON diagnostic_group_assignments(group_id) WHERE status='active';
CREATE INDEX IF NOT EXISTS idx_diagnostic_group_assignments_request
 ON diagnostic_group_assignments(request_ref,group_id,created_at);

CREATE TABLE IF NOT EXISTS patient_service_notifications (
 id TEXT PRIMARY KEY,
 patient_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 request_ref TEXT NOT NULL REFERENCES service_requests(reference) ON DELETE RESTRICT,
 group_id TEXT REFERENCES diagnostic_service_booking_groups(id) ON DELETE RESTRICT,
 notification_type TEXT NOT NULL,
 title TEXT NOT NULL,
 message TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 read_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_patient_service_notifications_user_time
 ON patient_service_notifications(patient_user_id,created_at DESC);
