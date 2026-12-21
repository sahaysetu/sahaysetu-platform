-- RECOVERY ARTIFACT: read-only snapshot reconstructed from Preview D1 sqlite_master.
-- NOT the original migration history. DO NOT apply this file as a migration.
-- Captured from Preview D1 database c165200b-6ce6-4465-93ba-22da0b30a0bf.
-- Current CREATE statements only; no data or sqlite internal autoindexes.

CREATE TABLE _cf_KV (
        key TEXT PRIMARY KEY,
        value BLOB
      ) WITHOUT ROWID;

CREATE TABLE account_recovery_requests (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK(status IN ('pending','issued','closed')),
  requested_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_by TEXT,
  reviewed_at TEXT,
  reset_token_id TEXT REFERENCES password_reset_tokens(id) ON DELETE SET NULL
, staff_id TEXT REFERENCES staff_accounts(id) ON DELETE SET NULL);

CREATE TABLE appointment_coordination (
  request_ref TEXT PRIMARY KEY REFERENCES service_requests(reference) ON DELETE CASCADE,
  patient_contact_status TEXT NOT NULL DEFAULT 'not_attempted' CHECK (patient_contact_status IN ('not_attempted','reached','no_answer','callback_requested')),
  doctor_contact_status TEXT NOT NULL DEFAULT 'not_attempted' CHECK (doctor_contact_status IN ('not_attempted','reached','no_answer','callback_requested')),
  availability_verified INTEGER NOT NULL DEFAULT 0 CHECK (availability_verified IN (0,1)),
  coordinated_by TEXT,
  coordinated_by_role TEXT CHECK (coordinated_by_role IS NULL OR coordinated_by_role IN ('super_admin','staff_admin')),
  coordination_note TEXT NOT NULL DEFAULT '',
  last_contact_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE audit_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT NOT NULL, action TEXT NOT NULL, entity_ref TEXT NOT NULL, details TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));

CREATE TABLE auth_attempts (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 email TEXT NOT NULL,
 attempted_at TEXT NOT NULL DEFAULT (datetime('now')),
 succeeded INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE auth_sessions (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 token_hash TEXT NOT NULL UNIQUE,
 expires_at TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 last_seen_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE clinic_closures (
 id TEXT PRIMARY KEY,
 clinic_id TEXT NOT NULL REFERENCES clinics(id) ON DELETE RESTRICT,
 closure_date TEXT NOT NULL,
 start_time TEXT,
 end_time TEXT,
 note TEXT,
 created_by TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 CHECK((start_time IS NULL AND end_time IS NULL) OR (start_time IS NOT NULL AND end_time IS NOT NULL AND start_time < end_time))
);

CREATE TABLE clinic_sessions (
  id TEXT PRIMARY KEY,
  clinic_id TEXT NOT NULL REFERENCES clinics(id) ON DELETE RESTRICT,
  weekday INTEGER NOT NULL CHECK(weekday BETWEEN 0 AND 6),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  session_name TEXT NOT NULL DEFAULT 'OPD',
  slot_capacity INTEGER NOT NULL DEFAULT 1 CHECK(slot_capacity BETWEEN 1 AND 500),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK(start_time < end_time)
);

CREATE TABLE clinics (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, address TEXT NOT NULL, locality TEXT NOT NULL,
 phone TEXT, is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
, is_verified INTEGER NOT NULL DEFAULT 0 CHECK(is_verified IN (0,1)), maps_url TEXT);

CREATE TABLE collection_agent_applications (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  phone TEXT NOT NULL,
  service_area TEXT NOT NULL,
  qualification TEXT NOT NULL,
  experience_years INTEGER NOT NULL DEFAULT 0 CHECK(experience_years BETWEEN 0 AND 60),
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  admin_note TEXT,
  reviewed_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_at TEXT
);

CREATE TABLE collection_agent_profiles (
  staff_id TEXT PRIMARY KEY REFERENCES staff_accounts(id) ON DELETE CASCADE,
  phone TEXT,
  service_area TEXT NOT NULL,
  qualification TEXT NOT NULL,
  experience_years INTEGER NOT NULL DEFAULT 0 CHECK(experience_years BETWEEN 0 AND 60),
  is_available INTEGER NOT NULL DEFAULT 0 CHECK(is_available IN (0,1)),
  training_acknowledged_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE collection_job_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_ref TEXT NOT NULL REFERENCES collection_jobs(request_ref) ON DELETE CASCADE,
  actor_id TEXT NOT NULL,
  old_status TEXT,
  new_status TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE collection_jobs (
  request_ref TEXT PRIMARY KEY REFERENCES diagnostic_orders(request_ref) ON DELETE CASCADE,
  scheduled_date TEXT,
  window_start TEXT,
  window_end TEXT,
  assigned_agent TEXT,
  agent_phone TEXT,
  status TEXT NOT NULL DEFAULT 'unassigned' CHECK(status IN ('unassigned','scheduled','assigned','en_route','arrived','collected','cancelled')),
  operational_note TEXT,
  updated_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')), agent_staff_id TEXT REFERENCES staff_accounts(id), assignment_response TEXT NOT NULL DEFAULT 'pending'
  CHECK(assignment_response IN ('pending','accepted','rejected')), assignment_note TEXT, accepted_at TEXT,
  CHECK ((window_start IS NULL AND window_end IS NULL) OR (window_start < window_end))
);

CREATE TABLE "d1_migrations"(
		id         INTEGER PRIMARY KEY AUTOINCREMENT,
		name       TEXT UNIQUE,
		applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE diagnostic_cart_items (
  user_id TEXT NOT NULL REFERENCES diagnostic_carts(user_id) ON DELETE CASCADE,
  lab_test_id TEXT NOT NULL REFERENCES lab_tests(id) ON DELETE CASCADE,
  added_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(user_id, lab_test_id)
);

CREATE TABLE diagnostic_carts (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  lab_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE diagnostic_cash_ledger (
  request_ref TEXT PRIMARY KEY REFERENCES diagnostic_orders(request_ref) ON DELETE RESTRICT,
  lab_id TEXT NOT NULL REFERENCES providers(id),
  collection_method TEXT NOT NULL CHECK(collection_method IN ('home','visit')),
  amount_paise INTEGER NOT NULL CHECK(amount_paise > 0),
  collected_by TEXT NOT NULL,
  collected_by_role TEXT NOT NULL CHECK(collected_by_role IN ('collection_agent','laboratory')),
  collected_at TEXT NOT NULL
);

CREATE TABLE diagnostic_order_items (
  id TEXT PRIMARY KEY,
  request_ref TEXT NOT NULL REFERENCES diagnostic_orders(request_ref) ON DELETE CASCADE,
  lab_test_id TEXT NOT NULL REFERENCES lab_tests(id),
  test_name_snapshot TEXT NOT NULL,
  price_paise_snapshot INTEGER NOT NULL CHECK(price_paise_snapshot >= 0),
  discount_percent_snapshot INTEGER NOT NULL CHECK(discount_percent_snapshot BETWEEN 0 AND 80),
  discount_paise_snapshot INTEGER NOT NULL CHECK(discount_paise_snapshot >= 0),
  final_price_paise_snapshot INTEGER NOT NULL CHECK(final_price_paise_snapshot >= 0),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(request_ref,lab_test_id)
);

CREATE TABLE diagnostic_orders (
 request_ref TEXT PRIMARY KEY REFERENCES service_requests(reference) ON DELETE CASCADE,
 lab_id TEXT NOT NULL REFERENCES providers(id),
 lab_test_id TEXT REFERENCES lab_tests(id),
 collection_method TEXT NOT NULL CHECK(collection_method IN ('visit','home')),
 collection_address TEXT,
 sample_status TEXT NOT NULL DEFAULT 'requested' CHECK(sample_status IN ('requested','accepted','sample_collected','processing','report_ready','completed','rejected','cancelled')),
 updated_at TEXT NOT NULL DEFAULT (datetime('now'))
, package_id TEXT REFERENCES lab_packages(id), price_paise_snapshot INTEGER, discount_percent_snapshot INTEGER NOT NULL DEFAULT 0, discount_paise_snapshot INTEGER NOT NULL DEFAULT 0, final_price_paise_snapshot INTEGER, report_completed_at TEXT, report_completed_by TEXT, report_delivery_message TEXT NOT NULL DEFAULT 'Your laboratory has marked the report complete. The laboratory will deliver the physical report directly to you.', cash_payment_status TEXT NOT NULL DEFAULT 'unpaid'
  CHECK(cash_payment_status IN ('unpaid','paid')), cash_paid_paise INTEGER, cash_paid_by TEXT, cash_paid_by_role TEXT, cash_paid_at TEXT, cash_receipt_note TEXT, tracking_status TEXT NOT NULL DEFAULT 'requested');

CREATE TABLE diagnostic_reports (
 id TEXT PRIMARY KEY,
 request_ref TEXT NOT NULL REFERENCES service_requests(reference) ON DELETE CASCADE,
 lab_id TEXT NOT NULL REFERENCES providers(id),
 object_key TEXT NOT NULL UNIQUE,
 original_filename TEXT NOT NULL,
 mime_type TEXT NOT NULL CHECK(mime_type='application/pdf'),
 size_bytes INTEGER NOT NULL CHECK(size_bytes BETWEEN 1 AND 8388608),
 uploaded_at TEXT NOT NULL DEFAULT (datetime('now')),
 is_available INTEGER NOT NULL DEFAULT 1 CHECK(is_available IN (0,1))
);

CREATE TABLE diagnostic_status_history (
  id TEXT PRIMARY KEY,
  request_ref TEXT NOT NULL REFERENCES diagnostic_orders(request_ref) ON DELETE CASCADE,
  status TEXT NOT NULL,
  actor_id TEXT,
  actor_role TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
, event_key TEXT);

CREATE TABLE diagnostic_test_catalogue (
  id TEXT PRIMARY KEY,
  test_name TEXT NOT NULL,
  normalized_name TEXT NOT NULL UNIQUE,
  specimen TEXT,
  methodology TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE doctor_schedule_exceptions (
  id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE RESTRICT,
  clinic_id TEXT REFERENCES clinics(id) ON DELETE RESTRICT,
  exception_date TEXT NOT NULL,
  exception_type TEXT NOT NULL CHECK(exception_type IN ('leave','blocked','extra_session')),
  start_time TEXT,
  end_time TEXT,
  note TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK((start_time IS NULL AND end_time IS NULL) OR
        (start_time IS NOT NULL AND end_time IS NOT NULL AND start_time < end_time))
);

CREATE TABLE homepage_featured_diagnostics (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  lab_1_id TEXT,
  test_1_id TEXT,
  lab_2_id TEXT,
  test_2_id TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE lab_package_tests (
 package_id TEXT NOT NULL REFERENCES lab_packages(id) ON DELETE CASCADE,
 lab_test_id TEXT NOT NULL REFERENCES lab_tests(id) ON DELETE CASCADE,
 PRIMARY KEY(package_id,lab_test_id)
);

CREATE TABLE lab_packages (
 id TEXT PRIMARY KEY, lab_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
 package_name TEXT NOT NULL, description TEXT, price_paise INTEGER NOT NULL CHECK(price_paise>=0),
 home_collection INTEGER NOT NULL DEFAULT 0 CHECK(home_collection IN (0,1)),
 is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)), created_at TEXT NOT NULL DEFAULT (datetime('now'))
, discount_percent INTEGER NOT NULL DEFAULT 0 CHECK(discount_percent BETWEEN 0 AND 80));

CREATE TABLE lab_tests (
 id TEXT PRIMARY KEY, lab_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
 test_name TEXT NOT NULL, description TEXT,
 price_paise INTEGER CHECK(price_paise IS NULL OR price_paise>=0),
 home_collection INTEGER NOT NULL DEFAULT 0 CHECK(home_collection IN (0,1)),
 is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
, catalogue_id TEXT REFERENCES diagnostic_test_catalogue(id), discount_percent INTEGER NOT NULL DEFAULT 0 CHECK(discount_percent BETWEEN 0 AND 80), offer_valid_until TEXT);

CREATE TABLE password_recovery_attempts (
  email TEXT NOT NULL,
  attempted_at TEXT NOT NULL DEFAULT (datetime('now')),
  succeeded INTEGER NOT NULL DEFAULT 0 CHECK(succeeded IN (0,1))
);

CREATE TABLE password_recovery_codes (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  used_at TEXT
);

CREATE TABLE password_reset_attempts (
  email TEXT NOT NULL,
  attempted_at TEXT NOT NULL DEFAULT (datetime('now')),
  succeeded INTEGER NOT NULL DEFAULT 0 CHECK(succeeded IN (0,1))
);

CREATE TABLE password_reset_requests (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 token_hash TEXT NOT NULL UNIQUE,
 expires_at TEXT NOT NULL,
 used_at TEXT,
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE patient_addresses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT NOT NULL CHECK(length(label) BETWEEN 1 AND 40),
  recipient_name TEXT NOT NULL CHECK(length(recipient_name) BETWEEN 2 AND 120),
  phone TEXT NOT NULL CHECK(length(phone)=10),
  address_line TEXT NOT NULL CHECK(length(address_line) BETWEEN 5 AND 300),
  locality TEXT NOT NULL CHECK(length(locality) BETWEEN 2 AND 100),
  landmark TEXT,
  pincode TEXT NOT NULL CHECK(length(pincode)=6),
  is_default INTEGER NOT NULL DEFAULT 0 CHECK(is_default IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE privacy_requests (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 request_type TEXT NOT NULL CHECK(request_type IN ('export','deletion')),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed','rejected')),
 user_note TEXT, admin_note TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), completed_at TEXT
);

CREATE TABLE provider_applications (
 id INTEGER PRIMARY KEY AUTOINCREMENT, reference TEXT NOT NULL UNIQUE, provider_type TEXT NOT NULL CHECK(provider_type IN ('doctor','laboratory')),
 name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, locality TEXT NOT NULL, specialty TEXT, registration TEXT, description TEXT,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','verified','rejected')), created_at TEXT NOT NULL DEFAULT (datetime('now')), reviewed_at TEXT
, user_id TEXT REFERENCES users(id), qualification TEXT, experience_years INTEGER CHECK(experience_years IS NULL OR (experience_years >= 0 AND experience_years <= 60)));

CREATE TABLE provider_availability (
 id INTEGER PRIMARY KEY AUTOINCREMENT, provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
 clinic_id TEXT REFERENCES clinics(id) ON DELETE CASCADE,
 weekday INTEGER NOT NULL CHECK(weekday BETWEEN 0 AND 6),
 start_time TEXT NOT NULL, end_time TEXT NOT NULL,
 slot_minutes INTEGER NOT NULL DEFAULT 20 CHECK(slot_minutes BETWEEN 5 AND 180),
 is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)), slot_capacity INTEGER NOT NULL DEFAULT 1
  CHECK(slot_capacity BETWEEN 1 AND 100), CHECK(start_time < end_time)
);

CREATE TABLE provider_availability_publication_sessions (
  id TEXT PRIMARY KEY,
  publication_id TEXT NOT NULL REFERENCES provider_availability_publications(id) ON DELETE CASCADE,
  weekday INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  start_minute INTEGER NOT NULL CHECK (start_minute BETWEEN 0 AND 1439),
  end_minute INTEGER NOT NULL CHECK (end_minute BETWEEN 1 AND 1440),
  slot_minutes INTEGER NOT NULL DEFAULT 20 CHECK (slot_minutes BETWEEN 5 AND 180),
  slot_capacity INTEGER NOT NULL DEFAULT 1 CHECK (slot_capacity BETWEEN 1 AND 100),
  CHECK (start_minute < end_minute),
  UNIQUE(publication_id, weekday, start_minute)
);

CREATE TABLE provider_availability_publications (
  id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE RESTRICT,
  consultation_type TEXT NOT NULL CHECK (consultation_type IN ('telemedicine','clinic')),
  clinic_id TEXT REFERENCES clinics(id) ON DELETE RESTRICT,
  clinic_scope TEXT NOT NULL DEFAULT '',
  revision INTEGER NOT NULL CHECK (revision >= 1),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','superseded')),
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  effective_from TEXT,
  effective_to TEXT,
  consultation_fee_paise INTEGER CHECK (consultation_fee_paise IS NULL OR consultation_fee_paise >= 0),
  followup_fee_paise INTEGER CHECK (followup_fee_paise IS NULL OR followup_fee_paise >= 0),
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  published_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (
    (consultation_type = 'telemedicine' AND clinic_id IS NULL AND clinic_scope = '')
    OR
    (consultation_type = 'clinic' AND clinic_id IS NOT NULL AND clinic_scope = clinic_id)
  ),
  CHECK (effective_from IS NULL OR length(effective_from) = 10),
  CHECK (effective_to IS NULL OR length(effective_to) = 10),
  CHECK (effective_from IS NULL OR effective_to IS NULL OR effective_from <= effective_to),
  UNIQUE(provider_id, consultation_type, clinic_scope, revision)
);

CREATE TABLE provider_availability_revisions (
  provider_id TEXT NOT NULL,
  clinic_scope TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 0 CHECK(version >= 0),
  last_token TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(provider_id, clinic_scope)
);

CREATE TABLE provider_clinics (
 provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
 clinic_id TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
 consultation_fee INTEGER CHECK(consultation_fee IS NULL OR consultation_fee>=0), practice_type TEXT NOT NULL DEFAULT 'visiting'
  CHECK(practice_type IN ('resident','visiting','independent')), followup_fee INTEGER
  CHECK(followup_fee IS NULL OR followup_fee >= 0), effective_from TEXT, effective_to TEXT, is_active INTEGER NOT NULL DEFAULT 1
  CHECK(is_active IN (0,1)),
 PRIMARY KEY(provider_id,clinic_id)
);

CREATE TABLE provider_documents (
 id TEXT PRIMARY KEY,
 application_reference TEXT NOT NULL REFERENCES provider_applications(reference) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 provider_id TEXT REFERENCES providers(id) ON DELETE SET NULL,
 document_type TEXT NOT NULL CHECK(document_type IN ('medical_registration','degree_certificate','lab_license','accreditation','identity_proof','other')),
 object_key TEXT NOT NULL UNIQUE,
 original_filename TEXT NOT NULL,
 mime_type TEXT NOT NULL CHECK(mime_type IN ('application/pdf','image/jpeg','image/png')),
 size_bytes INTEGER NOT NULL CHECK(size_bytes BETWEEN 1 AND 5242880),
 review_status TEXT NOT NULL DEFAULT 'pending' CHECK(review_status IN ('pending','accepted','rejected')),
 reviewer_note TEXT, reviewed_by TEXT,
 uploaded_at TEXT NOT NULL DEFAULT (datetime('now')), reviewed_at TEXT
);

CREATE TABLE provider_telemedicine_fees (
  provider_id TEXT PRIMARY KEY REFERENCES providers(id) ON DELETE CASCADE,
  consultation_fee_paise INTEGER NOT NULL CHECK (consultation_fee_paise >= 0),
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
, effective_from TEXT, effective_to TEXT, followup_fee_paise INTEGER CHECK (followup_fee_paise IS NULL OR followup_fee_paise >= 0));

CREATE TABLE providers (
 id TEXT PRIMARY KEY, provider_type TEXT NOT NULL CHECK(provider_type IN ('doctor','laboratory')),
 name TEXT NOT NULL, specialty TEXT, description TEXT, locality TEXT NOT NULL,
 verification_status TEXT NOT NULL DEFAULT 'pending' CHECK(verification_status IN ('pending','verified','rejected','suspended')),
 is_active INTEGER NOT NULL DEFAULT 0 CHECK(is_active IN (0,1)), phone TEXT, email TEXT, registration TEXT,
 created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
, user_id TEXT REFERENCES users(id), qualification TEXT, experience_years INTEGER CHECK(experience_years IS NULL OR (experience_years >= 0 AND experience_years <= 60)), profile_photo_url TEXT, profile_photo_data TEXT);

CREATE TABLE retention_events (
 id INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT NOT NULL, event_type TEXT NOT NULL,
 entity_ref TEXT NOT NULL, details TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE service_requests (
 id INTEGER PRIMARY KEY AUTOINCREMENT, reference TEXT NOT NULL UNIQUE, provider_id TEXT REFERENCES providers(id),
 patient_name TEXT NOT NULL, patient_phone TEXT NOT NULL, care_type TEXT NOT NULL CHECK(care_type IN ('in_person','video','audio','diagnostic')),
 locality TEXT NOT NULL, preferred_date TEXT NOT NULL, preferred_time TEXT, notes TEXT,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','confirmed','completed','rejected','cancelled')),
 created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
, lab_test_id TEXT REFERENCES lab_tests(id), patient_user_id TEXT REFERENCES users(id), idempotency_key TEXT, service_address_id TEXT REFERENCES patient_addresses(id) ON DELETE SET NULL, service_address_snapshot TEXT, clinic_id TEXT REFERENCES clinics(id) ON DELETE SET NULL, appointment_fee_paise_snapshot INTEGER CHECK (appointment_fee_paise_snapshot IS NULL OR appointment_fee_paise_snapshot >= 0), appointment_fee_type TEXT CHECK (appointment_fee_type IS NULL OR appointment_fee_type IN ('telemedicine','clinic')), availability_publication_id TEXT
REFERENCES provider_availability_publications(id) ON DELETE SET NULL, availability_revision INTEGER CHECK (availability_revision IS NULL OR availability_revision >= 1));

CREATE TABLE staff_accounts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('staff_admin','collection_agent')),
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE staff_password_reset_tokens (
  id TEXT PRIMARY KEY,
  staff_id TEXT NOT NULL REFERENCES staff_accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE staff_sessions (
  id TEXT PRIMARY KEY,
  staff_id TEXT NOT NULL REFERENCES staff_accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE system_error_logs (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 request_id TEXT NOT NULL UNIQUE,
 route TEXT NOT NULL,
 method TEXT NOT NULL,
 error_code TEXT NOT NULL,
 error_message TEXT NOT NULL,
 http_status INTEGER NOT NULL DEFAULT 500,
 occurred_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE telemedicine_consents (
 id INTEGER PRIMARY KEY AUTOINCREMENT, request_ref TEXT NOT NULL REFERENCES service_requests(reference) ON DELETE CASCADE,
 consent_version TEXT NOT NULL, consented INTEGER NOT NULL CHECK(consented IN (0,1)),
 consented_at TEXT NOT NULL DEFAULT (datetime('now')), source TEXT NOT NULL DEFAULT 'web'
);

CREATE TABLE telemedicine_encounters (
 request_ref TEXT PRIMARY KEY REFERENCES service_requests(reference) ON DELETE CASCADE,
 doctor_user_id TEXT NOT NULL REFERENCES users(id), patient_user_id TEXT REFERENCES users(id),
 consultation_started_at TEXT, consultation_ended_at TEXT, clinical_summary TEXT,
 advice TEXT, follow_up TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
, patient_age INTEGER CHECK(patient_age BETWEEN 0 AND 120), patient_sex TEXT CHECK(patient_sex IN ('female','male','other','not_specified')), patient_history TEXT, diagnosis TEXT, doctor_guidelines_version TEXT, doctor_acknowledged_at TEXT, prescription_draft_json TEXT, follow_up_required INTEGER CHECK(follow_up_required IN (0,1)), follow_up_date TEXT, record_version INTEGER NOT NULL DEFAULT 0);

CREATE TABLE "telemedicine_events" (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_ref TEXT NOT NULL REFERENCES service_requests(reference) ON DELETE CASCADE,
  actor_user_id TEXT REFERENCES users(id),
  event_type TEXT NOT NULL CHECK(event_type IN (
    'link_added',
    'link_changed',
    'consultation_started',
    'consultation_completed',
    'cancelled',
    'clinical_summary_saved',
    'doctor_guidelines_acknowledged',
    'prescription_issued',
    'consultation_version_saved',
    'prescription_accessed'
  )),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE telemedicine_fee_settings (
  setting_key TEXT PRIMARY KEY CHECK (setting_key = 'default'),
  consultation_fee_paise INTEGER CHECK (consultation_fee_paise IS NULL OR consultation_fee_paise >= 0),
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE telemedicine_record_versions (
  request_ref TEXT NOT NULL REFERENCES service_requests(reference) ON DELETE RESTRICT,
  version INTEGER NOT NULL CHECK(version >= 1),
  doctor_user_id TEXT NOT NULL REFERENCES users(id),
  record_json TEXT NOT NULL,
  access_token_hash TEXT NOT NULL UNIQUE,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(request_ref, version)
);

CREATE TABLE telemedicine_sessions (
 request_ref TEXT PRIMARY KEY REFERENCES service_requests(reference) ON DELETE CASCADE,
 meeting_url TEXT NOT NULL, created_by TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE users (
 id TEXT PRIMARY KEY,
 email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 password_hash TEXT NOT NULL,
 password_salt TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('patient','doctor','laboratory')),
 display_name TEXT NOT NULL,
 phone TEXT,
 email_verified INTEGER NOT NULL DEFAULT 0 CHECK(email_verified IN (0,1)),
 is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_account_recovery_requests_email_time
  ON account_recovery_requests(email, requested_at);

CREATE INDEX idx_account_recovery_requests_staff
  ON account_recovery_requests(staff_id, status);

CREATE INDEX idx_account_recovery_requests_status_time
  ON account_recovery_requests(status, requested_at);

CREATE UNIQUE INDEX idx_agent_applications_pending_email ON collection_agent_applications(email) WHERE status='pending';

CREATE INDEX idx_agent_applications_status ON collection_agent_applications(status,created_at);

CREATE INDEX idx_agent_profiles_availability ON collection_agent_profiles(is_available,service_area);

CREATE INDEX idx_applications_status ON provider_applications(status,created_at);

CREATE INDEX idx_appointment_coordination_updated ON appointment_coordination(updated_at);

CREATE INDEX idx_auth_attempts_email_time ON auth_attempts(email,attempted_at);

CREATE UNIQUE INDEX idx_availability_one_current_publication
ON provider_availability_publications(provider_id, consultation_type, clinic_scope)
WHERE status = 'published';

CREATE INDEX idx_availability_provider ON provider_availability(provider_id,weekday,is_active);

CREATE INDEX idx_availability_publication_history
ON provider_availability_publications(provider_id, consultation_type, clinic_scope, revision DESC);

CREATE INDEX idx_availability_publication_sessions_lookup
ON provider_availability_publication_sessions(publication_id, weekday, start_minute);

CREATE INDEX idx_clinic_closures_date_clinic ON clinic_closures(closure_date,clinic_id);

CREATE INDEX idx_clinic_sessions_clinic_weekday
  ON clinic_sessions(clinic_id,weekday,is_active);

CREATE INDEX idx_collection_history_request ON collection_job_history(request_ref,created_at);

CREATE INDEX idx_collection_jobs_agent ON collection_jobs(agent_staff_id,status,scheduled_date);

CREATE INDEX idx_collection_jobs_status_date ON collection_jobs(status, scheduled_date);

CREATE INDEX idx_diagnostic_cart_items_user ON diagnostic_cart_items(user_id,added_at);

CREATE INDEX idx_diagnostic_cash_ledger_date
  ON diagnostic_cash_ledger(collected_at);

CREATE INDEX idx_diagnostic_cash_ledger_lab
  ON diagnostic_cash_ledger(lab_id, collected_at);

CREATE INDEX idx_diagnostic_cash_payment ON diagnostic_orders(cash_payment_status,updated_at);

CREATE INDEX idx_diagnostic_catalogue_name ON diagnostic_test_catalogue(normalized_name,is_active);

CREATE INDEX idx_diagnostic_order_items_request ON diagnostic_order_items(request_ref);

CREATE INDEX idx_diagnostic_orders_lab_status ON diagnostic_orders(lab_id,sample_status,updated_at);

CREATE INDEX idx_diagnostic_reports_request ON diagnostic_reports(request_ref,is_available);

CREATE UNIQUE INDEX idx_diagnostic_status_history_event
  ON diagnostic_status_history(request_ref, event_key)
  WHERE event_key IS NOT NULL;

CREATE INDEX idx_diagnostic_status_history_order
  ON diagnostic_status_history(request_ref, created_at);

CREATE INDEX idx_doctor_schedule_exceptions_clinic_date
  ON doctor_schedule_exceptions(clinic_id,exception_date);

CREATE INDEX idx_doctor_schedule_exceptions_provider_date
  ON doctor_schedule_exceptions(provider_id,exception_date);

CREATE INDEX idx_lab_tests_catalogue_lab ON lab_tests(catalogue_id,lab_id,is_active);

CREATE INDEX idx_lab_tests_public ON lab_tests(lab_id,is_active);

CREATE INDEX idx_password_recovery_attempts_email_time
  ON password_recovery_attempts(email, attempted_at, succeeded);

CREATE INDEX idx_password_reset_attempts_email_time
  ON password_reset_attempts(email, attempted_at, succeeded);

CREATE INDEX idx_password_reset_tokens_user
  ON password_reset_tokens(user_id, used_at, expires_at);

CREATE UNIQUE INDEX idx_patient_addresses_one_default ON patient_addresses(user_id) WHERE is_default=1;

CREATE INDEX idx_patient_addresses_user ON patient_addresses(user_id, is_default DESC, updated_at DESC);

CREATE INDEX idx_privacy_requests_status ON privacy_requests(status,created_at);

CREATE INDEX idx_provider_availability_clinic_day_active
  ON provider_availability(clinic_id,weekday,is_active);

CREATE INDEX idx_provider_availability_provider_day_active
  ON provider_availability(provider_id,weekday,is_active);

CREATE INDEX idx_provider_clinics_clinic_active
  ON provider_clinics(clinic_id,is_active,provider_id);

CREATE INDEX idx_provider_clinics_provider_active
  ON provider_clinics(provider_id,is_active,clinic_id);

CREATE INDEX idx_provider_documents_application ON provider_documents(application_reference,review_status);

CREATE INDEX idx_provider_documents_user ON provider_documents(user_id,uploaded_at);

CREATE INDEX idx_providers_public ON providers(provider_type,verification_status,is_active);

CREATE INDEX idx_requests_patient_user ON service_requests(patient_user_id,created_at);

CREATE INDEX idx_requests_reference_phone ON service_requests(reference,patient_phone);

CREATE INDEX idx_requests_status_date ON service_requests(status,preferred_date);

CREATE INDEX idx_sahaysetu_seed_lab_tests ON lab_tests(lab_id,is_active,test_name);

CREATE INDEX idx_service_requests_address_id ON service_requests(service_address_id);

CREATE INDEX idx_service_requests_availability_publication
ON service_requests(availability_publication_id)
WHERE availability_publication_id IS NOT NULL;

CREATE INDEX idx_service_requests_clinic_date_status ON service_requests(clinic_id,preferred_date,status);

CREATE UNIQUE INDEX idx_service_requests_global_idempotency
  ON service_requests(idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE UNIQUE INDEX idx_service_requests_idempotency ON service_requests(patient_user_id,idempotency_key) WHERE idempotency_key IS NOT NULL;

CREATE INDEX idx_service_requests_provider_date_status ON service_requests(provider_id,preferred_date,status);

CREATE INDEX idx_sessions_expiry ON auth_sessions(expires_at);

CREATE INDEX idx_sessions_user ON auth_sessions(user_id);

CREATE INDEX idx_staff_password_reset_tokens_staff
  ON staff_password_reset_tokens(staff_id, used_at, expires_at);

CREATE INDEX idx_staff_sessions_token ON staff_sessions(token_hash,expires_at);

CREATE INDEX idx_system_error_logs_occurred ON system_error_logs(occurred_at DESC);

CREATE INDEX idx_telemedicine_events_ref
  ON telemedicine_events(request_ref, created_at);

CREATE INDEX idx_telemedicine_record_versions_request
  ON telemedicine_record_versions(request_ref, version);

CREATE TRIGGER trg_service_request_availability_publication_insert
BEFORE INSERT ON service_requests
WHEN NEW.care_type <> 'diagnostic' AND NEW.availability_publication_id IS NOT NULL
BEGIN
  SELECT CASE WHEN NOT EXISTS (
    SELECT 1
    FROM provider_availability_publications p
    JOIN provider_availability_publication_sessions s ON s.publication_id=p.id
    WHERE p.id=NEW.availability_publication_id
      AND p.provider_id=NEW.provider_id
      AND p.revision=NEW.availability_revision
      AND p.consultation_type=CASE WHEN NEW.clinic_id IS NULL THEN 'telemedicine' ELSE 'clinic' END
      AND p.clinic_id IS NEW.clinic_id
      AND (p.effective_from IS NULL OR NEW.preferred_date>=p.effective_from)
      AND (p.effective_to IS NULL OR NEW.preferred_date<=p.effective_to)
      AND s.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
      AND CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(NEW.preferred_time,4,2) AS INTEGER) >= s.start_minute
      AND CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(NEW.preferred_time,4,2) AS INTEGER) + s.slot_minutes <= s.end_minute
      AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(NEW.preferred_time,4,2) AS INTEGER) - s.start_minute) % s.slot_minutes=0
      
  ) THEN RAISE(ABORT,'Published availability revision does not cover this appointment slot') END;
END;

CREATE TRIGGER trg_service_request_availability_publication_update
BEFORE UPDATE OF provider_id,clinic_id,preferred_date,preferred_time,status,care_type,availability_publication_id,availability_revision ON service_requests
WHEN NEW.care_type <> 'diagnostic' AND NEW.availability_publication_id IS NOT NULL
BEGIN
  SELECT CASE WHEN NOT EXISTS (
    SELECT 1
    FROM provider_availability_publications p
    JOIN provider_availability_publication_sessions s ON s.publication_id=p.id
    WHERE p.id=NEW.availability_publication_id
      AND p.provider_id=NEW.provider_id
      AND p.revision=NEW.availability_revision
      AND p.consultation_type=CASE WHEN NEW.clinic_id IS NULL THEN 'telemedicine' ELSE 'clinic' END
      AND p.clinic_id IS NEW.clinic_id
      AND (p.effective_from IS NULL OR NEW.preferred_date>=p.effective_from)
      AND (p.effective_to IS NULL OR NEW.preferred_date<=p.effective_to)
      AND s.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
      AND CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(NEW.preferred_time,4,2) AS INTEGER) >= s.start_minute
      AND CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(NEW.preferred_time,4,2) AS INTEGER) + s.slot_minutes <= s.end_minute
      AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(NEW.preferred_time,4,2) AS INTEGER) - s.start_minute) % s.slot_minutes=0
      
  ) THEN RAISE(ABORT,'Published availability revision does not cover this appointment slot') END;
END;

CREATE TRIGGER trg_service_request_opd_capacity_insert
BEFORE INSERT ON service_requests
WHEN NEW.care_type <> 'diagnostic'
 AND NEW.provider_id IS NOT NULL
 AND NEW.preferred_time IS NOT NULL
 AND NEW.status IN ('pending','accepted','confirmed')
BEGIN
  SELECT CASE WHEN (
    SELECT COUNT(*) FROM service_requests sr
    WHERE sr.provider_id=NEW.provider_id
      AND sr.clinic_id IS NEW.clinic_id
      AND sr.preferred_date=NEW.preferred_date
      AND sr.preferred_time=NEW.preferred_time
      AND sr.care_type<>'diagnostic'
      AND sr.status IN ('pending','accepted','confirmed')
  ) >= CASE
    WHEN NEW.availability_publication_id IS NOT NULL THEN COALESCE((
      SELECT MIN(s.slot_capacity)
      FROM provider_availability_publications p
      JOIN provider_availability_publication_sessions s ON s.publication_id=p.id
      WHERE p.id=NEW.availability_publication_id
        AND p.provider_id=NEW.provider_id
        AND p.revision=NEW.availability_revision
        AND p.consultation_type=CASE WHEN NEW.clinic_id IS NULL THEN 'telemedicine' ELSE 'clinic' END
        AND p.clinic_id IS NEW.clinic_id
        AND (p.effective_from IS NULL OR NEW.preferred_date>=p.effective_from)
        AND (p.effective_to IS NULL OR NEW.preferred_date<=p.effective_to)
        AND s.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
        AND CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)>=s.start_minute
        AND CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)+s.slot_minutes<=s.end_minute
        AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)-s.start_minute)%s.slot_minutes=0
    ),0)
    WHEN NEW.clinic_id IS NULL THEN 1
    ELSE COALESCE(MIN(
      (SELECT MIN(pa.slot_capacity) FROM provider_availability pa
        WHERE pa.provider_id=NEW.provider_id AND pa.clinic_id=NEW.clinic_id
          AND pa.is_active=1 AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
          AND pa.start_time<=NEW.preferred_time
          AND pa.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')
          AND EXISTS (SELECT 1 FROM clinic_sessions cs
            WHERE cs.clinic_id=NEW.clinic_id AND cs.is_active=1
              AND cs.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
              AND cs.start_time<=NEW.preferred_time
              AND cs.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes'))),
      (SELECT MIN(cs.slot_capacity) FROM clinic_sessions cs
        WHERE cs.clinic_id=NEW.clinic_id AND cs.is_active=1
          AND cs.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
          AND cs.start_time<=NEW.preferred_time
          AND EXISTS (SELECT 1 FROM provider_availability pa
            WHERE pa.provider_id=NEW.provider_id AND pa.clinic_id=NEW.clinic_id AND pa.is_active=1
              AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
              AND pa.start_time<=NEW.preferred_time
              AND pa.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')
              AND cs.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')))
    ),0)
  END THEN RAISE(ABORT,'OPD appointment slot capacity reached') END;
END;

CREATE TRIGGER trg_service_request_opd_capacity_update
BEFORE UPDATE OF provider_id,clinic_id,preferred_date,preferred_time,status,care_type,availability_publication_id,availability_revision ON service_requests
WHEN NEW.care_type <> 'diagnostic'
 AND NEW.provider_id IS NOT NULL
 AND NEW.preferred_time IS NOT NULL
 AND NEW.status IN ('pending','accepted','confirmed')
BEGIN
  SELECT CASE WHEN (
    SELECT COUNT(*) FROM service_requests sr
    WHERE sr.id IS NOT OLD.id
      AND sr.provider_id=NEW.provider_id
      AND sr.clinic_id IS NEW.clinic_id
      AND sr.preferred_date=NEW.preferred_date
      AND sr.preferred_time=NEW.preferred_time
      AND sr.care_type<>'diagnostic'
      AND sr.status IN ('pending','accepted','confirmed')
  ) >= CASE
    WHEN NEW.availability_publication_id IS NOT NULL THEN COALESCE((
      SELECT MIN(s.slot_capacity)
      FROM provider_availability_publications p
      JOIN provider_availability_publication_sessions s ON s.publication_id=p.id
      WHERE p.id=NEW.availability_publication_id
        AND p.provider_id=NEW.provider_id
        AND p.revision=NEW.availability_revision
        AND p.consultation_type=CASE WHEN NEW.clinic_id IS NULL THEN 'telemedicine' ELSE 'clinic' END
        AND p.clinic_id IS NEW.clinic_id
        AND (p.effective_from IS NULL OR NEW.preferred_date>=p.effective_from)
        AND (p.effective_to IS NULL OR NEW.preferred_date<=p.effective_to)
        AND s.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
        AND CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)>=s.start_minute
        AND CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)+s.slot_minutes<=s.end_minute
        AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)-s.start_minute)%s.slot_minutes=0
    ),0)
    WHEN NEW.clinic_id IS NULL THEN 1
    ELSE COALESCE(MIN(
      (SELECT MIN(pa.slot_capacity) FROM provider_availability pa
        WHERE pa.provider_id=NEW.provider_id AND pa.clinic_id=NEW.clinic_id
          AND pa.is_active=1 AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
          AND pa.start_time<=NEW.preferred_time
          AND pa.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')
          AND EXISTS (SELECT 1 FROM clinic_sessions cs
            WHERE cs.clinic_id=NEW.clinic_id AND cs.is_active=1
              AND cs.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
              AND cs.start_time<=NEW.preferred_time
              AND cs.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes'))),
      (SELECT MIN(cs.slot_capacity) FROM clinic_sessions cs
        WHERE cs.clinic_id=NEW.clinic_id AND cs.is_active=1
          AND cs.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
          AND cs.start_time<=NEW.preferred_time
          AND EXISTS (SELECT 1 FROM provider_availability pa
            WHERE pa.provider_id=NEW.provider_id AND pa.clinic_id=NEW.clinic_id AND pa.is_active=1
              AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
              AND pa.start_time<=NEW.preferred_time
              AND pa.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')
              AND cs.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')))
    ),0)
  END THEN RAISE(ABORT,'OPD appointment slot capacity reached') END;
END;
