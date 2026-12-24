-- 0050: Additive Diagnostic Centre catalogue foundation.
-- Provenance: newly authored from the read-only Preview D1 schema snapshot and
-- diagnostic-centre-schema-proposal-v1.md. No existing rows are rewritten.
-- Safe rollout requires explicit Preview D1 migration approval.

CREATE TABLE IF NOT EXISTS diagnostic_departments (
 id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL,
 description TEXT, sort_order INTEGER NOT NULL DEFAULT 0,
 is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS diagnostic_service_definitions (
 id TEXT PRIMARY KEY, service_code TEXT NOT NULL UNIQUE,
 department_id TEXT NOT NULL REFERENCES diagnostic_departments(id),
 display_name TEXT NOT NULL, description TEXT, modality TEXT,
 definition_version INTEGER NOT NULL DEFAULT 1 CHECK(definition_version>=1),
 is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS diagnostic_centre_branches (
 id TEXT PRIMARY KEY, provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
 branch_code TEXT NOT NULL, name TEXT NOT NULL, address_line TEXT NOT NULL,
 locality TEXT NOT NULL, pincode TEXT, phone TEXT,
 verification_status TEXT NOT NULL DEFAULT 'pending'
 CHECK(verification_status IN ('pending','verified','rejected','suspended')),
 is_active INTEGER NOT NULL DEFAULT 0 CHECK(is_active IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 updated_at TEXT NOT NULL DEFAULT (datetime('now')),
 UNIQUE(provider_id,branch_code), UNIQUE(id,provider_id)
);
CREATE TABLE IF NOT EXISTS diagnostic_centre_services (
 id TEXT PRIMARY KEY, provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
 branch_id TEXT, service_definition_id TEXT NOT NULL REFERENCES diagnostic_service_definitions(id),
 price_paise INTEGER CHECK(price_paise IS NULL OR price_paise>=0),
 discount_percent INTEGER NOT NULL DEFAULT 0 CHECK(discount_percent BETWEEN 0 AND 80),
 offer_valid_until TEXT,
 supports_centre_visit INTEGER NOT NULL DEFAULT 1 CHECK(supports_centre_visit IN (0,1)),
 supports_home_collection INTEGER NOT NULL DEFAULT 0 CHECK(supports_home_collection IN (0,1)),
 publication_status TEXT NOT NULL DEFAULT 'draft'
 CHECK(publication_status IN ('draft','published','paused','rejected')),
 verification_status TEXT NOT NULL DEFAULT 'pending'
 CHECK(verification_status IN ('pending','verified','rejected','suspended')),
 is_active INTEGER NOT NULL DEFAULT 0 CHECK(is_active IN (0,1)),
 legacy_lab_test_id TEXT REFERENCES lab_tests(id) ON DELETE RESTRICT,
 legacy_lab_package_id TEXT REFERENCES lab_packages(id) ON DELETE RESTRICT,
 offer_revision INTEGER NOT NULL DEFAULT 1 CHECK(offer_revision>=1),
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 updated_at TEXT NOT NULL DEFAULT (datetime('now')),
 CHECK(supports_centre_visit=1 OR supports_home_collection=1),
 CHECK(legacy_lab_test_id IS NULL OR legacy_lab_package_id IS NULL),
 FOREIGN KEY(branch_id,provider_id) REFERENCES diagnostic_centre_branches(id,provider_id)
);
CREATE TABLE IF NOT EXISTS diagnostic_centre_equipment (
 id TEXT PRIMARY KEY, provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
 branch_id TEXT, department_id TEXT REFERENCES diagnostic_departments(id),
 equipment_category TEXT NOT NULL, manufacturer TEXT, model TEXT,
 capability_summary TEXT, evidence_reference TEXT,
 verification_status TEXT NOT NULL DEFAULT 'pending'
 CHECK(verification_status IN ('pending','verified','rejected','expired')),
 verified_by TEXT, verified_at TEXT,
 is_active INTEGER NOT NULL DEFAULT 0 CHECK(is_active IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 updated_at TEXT NOT NULL DEFAULT (datetime('now')),
 FOREIGN KEY(branch_id,provider_id) REFERENCES diagnostic_centre_branches(id,provider_id)
);
CREATE INDEX IF NOT EXISTS idx_diagnostic_service_definitions_department
 ON diagnostic_service_definitions(department_id,is_active,display_name);
CREATE INDEX IF NOT EXISTS idx_diagnostic_centre_branches_provider
 ON diagnostic_centre_branches(provider_id,is_active,verification_status);
CREATE INDEX IF NOT EXISTS idx_diagnostic_centre_services_search
 ON diagnostic_centre_services(service_definition_id,publication_status,is_active,provider_id);
CREATE INDEX IF NOT EXISTS idx_diagnostic_centre_services_provider
 ON diagnostic_centre_services(provider_id,branch_id,is_active,publication_status);
CREATE INDEX IF NOT EXISTS idx_diagnostic_centre_equipment_provider
 ON diagnostic_centre_equipment(provider_id,branch_id,verification_status,is_active);
CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostic_centre_service_legacy_test
 ON diagnostic_centre_services(legacy_lab_test_id) WHERE legacy_lab_test_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostic_centre_service_legacy_package
 ON diagnostic_centre_services(legacy_lab_package_id) WHERE legacy_lab_package_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostic_centre_service_generic_offer
 ON diagnostic_centre_services(provider_id,COALESCE(branch_id,''),service_definition_id)
 WHERE legacy_lab_test_id IS NULL AND legacy_lab_package_id IS NULL;

CREATE TRIGGER IF NOT EXISTS trg_diagnostic_centre_branch_provider_insert
BEFORE INSERT ON diagnostic_centre_branches
WHEN NOT EXISTS(SELECT 1 FROM providers WHERE id=NEW.provider_id AND provider_type='laboratory')
BEGIN SELECT RAISE(ABORT,'Diagnostic Centre branch must belong to a laboratory provider'); END;
CREATE TRIGGER IF NOT EXISTS trg_diagnostic_centre_branch_provider_update
BEFORE UPDATE OF provider_id ON diagnostic_centre_branches
WHEN NOT EXISTS(SELECT 1 FROM providers WHERE id=NEW.provider_id AND provider_type='laboratory')
BEGIN SELECT RAISE(ABORT,'Diagnostic Centre branch must belong to a laboratory provider'); END;
CREATE TRIGGER IF NOT EXISTS trg_diagnostic_centre_service_provider_insert
BEFORE INSERT ON diagnostic_centre_services
WHEN NOT EXISTS(SELECT 1 FROM providers WHERE id=NEW.provider_id AND provider_type='laboratory')
OR (NEW.branch_id IS NOT NULL AND NOT EXISTS(
 SELECT 1 FROM diagnostic_centre_branches WHERE id=NEW.branch_id AND provider_id=NEW.provider_id))
OR (NEW.legacy_lab_test_id IS NOT NULL AND NOT EXISTS(
 SELECT 1 FROM lab_tests WHERE id=NEW.legacy_lab_test_id AND lab_id=NEW.provider_id))
OR (NEW.legacy_lab_package_id IS NOT NULL AND NOT EXISTS(
 SELECT 1 FROM lab_packages WHERE id=NEW.legacy_lab_package_id AND lab_id=NEW.provider_id))
BEGIN SELECT RAISE(ABORT,'Diagnostic Centre service ownership or legacy mapping is invalid'); END;
CREATE TRIGGER IF NOT EXISTS trg_diagnostic_centre_service_provider_update
BEFORE UPDATE OF provider_id,branch_id,legacy_lab_test_id,legacy_lab_package_id
ON diagnostic_centre_services
WHEN NOT EXISTS(SELECT 1 FROM providers WHERE id=NEW.provider_id AND provider_type='laboratory')
OR (NEW.branch_id IS NOT NULL AND NOT EXISTS(
 SELECT 1 FROM diagnostic_centre_branches WHERE id=NEW.branch_id AND provider_id=NEW.provider_id))
OR (NEW.legacy_lab_test_id IS NOT NULL AND NOT EXISTS(
 SELECT 1 FROM lab_tests WHERE id=NEW.legacy_lab_test_id AND lab_id=NEW.provider_id))
OR (NEW.legacy_lab_package_id IS NOT NULL AND NOT EXISTS(
 SELECT 1 FROM lab_packages WHERE id=NEW.legacy_lab_package_id AND lab_id=NEW.provider_id))
BEGIN SELECT RAISE(ABORT,'Diagnostic Centre service ownership or legacy mapping is invalid'); END;
CREATE TRIGGER IF NOT EXISTS trg_diagnostic_centre_equipment_provider_insert
BEFORE INSERT ON diagnostic_centre_equipment
WHEN NOT EXISTS(SELECT 1 FROM providers WHERE id=NEW.provider_id AND provider_type='laboratory')
OR (NEW.branch_id IS NOT NULL AND NOT EXISTS(
 SELECT 1 FROM diagnostic_centre_branches WHERE id=NEW.branch_id AND provider_id=NEW.provider_id))
BEGIN SELECT RAISE(ABORT,'Diagnostic Centre equipment ownership is invalid'); END;
CREATE TRIGGER IF NOT EXISTS trg_diagnostic_centre_equipment_provider_update
BEFORE UPDATE OF provider_id,branch_id ON diagnostic_centre_equipment
WHEN NOT EXISTS(SELECT 1 FROM providers WHERE id=NEW.provider_id AND provider_type='laboratory')
OR (NEW.branch_id IS NOT NULL AND NOT EXISTS(
 SELECT 1 FROM diagnostic_centre_branches WHERE id=NEW.branch_id AND provider_id=NEW.provider_id))
BEGIN SELECT RAISE(ABORT,'Diagnostic Centre equipment ownership is invalid'); END;

INSERT OR IGNORE INTO diagnostic_departments(id,code,display_name,description,sort_order) VALUES
 ('diag-dept-pathology','pathology','Pathology','Laboratory investigations and specimen-based testing.',10),
 ('diag-dept-radiology','radiology_imaging','Radiology & Imaging','X-ray, CT, PET-CT, MRI, ultrasound and related imaging.',20),
 ('diag-dept-cardiac','cardiac','Cardiac Investigations','ECG, TMT, Holter monitoring and echocardiography.',30),
 ('diag-dept-pulmonary','pulmonary','Pulmonary & Respiratory','PFT, spirometry and related respiratory investigations.',40),
 ('diag-dept-urology','urology','Urological & Functional','Uroflowmetry, urodynamic and related functional investigations.',50),
 ('diag-dept-other','other','Other Diagnostics','Expandable category for additional diagnostic investigations.',90);
