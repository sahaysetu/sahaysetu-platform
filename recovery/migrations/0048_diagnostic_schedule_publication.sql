-- 0048: Admin-published diagnostic schedules, separately scoped to Centre Visit and Home Collection.
CREATE TABLE IF NOT EXISTS diagnostic_schedule_publications (
  id TEXT PRIMARY KEY,
  lab_id TEXT NOT NULL REFERENCES providers(id) ON DELETE RESTRICT,
  collection_method TEXT NOT NULL CHECK(collection_method IN ('visit','home')),
  revision INTEGER NOT NULL CHECK(revision >= 1),
  effective_from TEXT NOT NULL,
  effective_to TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published','superseded')),
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  published_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK(length(effective_from)=10),
  CHECK(effective_to IS NULL OR length(effective_to)=10),
  CHECK(effective_to IS NULL OR effective_from<=effective_to),
  UNIQUE(lab_id,collection_method,revision)
);
CREATE INDEX IF NOT EXISTS idx_diagnostic_schedule_current ON diagnostic_schedule_publications(lab_id,collection_method,status,effective_from,effective_to);
CREATE TABLE IF NOT EXISTS diagnostic_schedule_sessions (
  id TEXT PRIMARY KEY,
  publication_id TEXT NOT NULL REFERENCES diagnostic_schedule_publications(id) ON DELETE CASCADE,
  weekday INTEGER NOT NULL CHECK(weekday BETWEEN 0 AND 6),
  start_minute INTEGER NOT NULL CHECK(start_minute BETWEEN 0 AND 1439),
  end_minute INTEGER NOT NULL CHECK(end_minute BETWEEN 1 AND 1440),
  slot_minutes INTEGER NOT NULL DEFAULT 30 CHECK(slot_minutes BETWEEN 5 AND 180),
  slot_capacity INTEGER NOT NULL DEFAULT 1 CHECK(slot_capacity BETWEEN 1 AND 100),
  CHECK(start_minute<end_minute),
  UNIQUE(publication_id,weekday,start_minute)
);
CREATE INDEX IF NOT EXISTS idx_diagnostic_schedule_sessions ON diagnostic_schedule_sessions(publication_id,weekday,start_minute);
CREATE TABLE IF NOT EXISTS diagnostic_schedule_date_exceptions (
  id TEXT PRIMARY KEY,
  publication_id TEXT NOT NULL REFERENCES diagnostic_schedule_publications(id) ON DELETE CASCADE,
  exception_date TEXT NOT NULL,
  exception_type TEXT NOT NULL CHECK(exception_type IN ('closed')),
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(publication_id,exception_date)
);
CREATE INDEX IF NOT EXISTS idx_diagnostic_schedule_exceptions ON diagnostic_schedule_date_exceptions(publication_id,exception_date);
ALTER TABLE diagnostic_orders ADD COLUMN schedule_publication_id TEXT REFERENCES diagnostic_schedule_publications(id) ON DELETE SET NULL;
ALTER TABLE diagnostic_orders ADD COLUMN schedule_revision INTEGER;
