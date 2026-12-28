-- 0061: Admin-managed Doctor specialty catalogue.
-- Additive migration. Existing specialty text remains intact for legacy records and historical display.
CREATE TABLE IF NOT EXISTS doctor_specialties (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT OR IGNORE INTO doctor_specialties (id,name,slug,display_order,is_published) VALUES
 ('general-physician','General Physician','general-physician',1,1),
 ('internal-medicine','Internal Medicine','internal-medicine',2,1),
 ('paediatrics','Paediatrics','paediatrics',3,1),
 ('obstetrics-and-gynecology','Obstetrics and Gynecology','obstetrics-and-gynecology',4,1),
 ('general-surgery','General Surgery','general-surgery',5,1),
 ('cardiology','Cardiology','cardiology',6,1),
 ('neurology','Neurology','neurology',7,1),
 ('neurology-surgery','Neurology Surgery','neurology-surgery',8,1),
 ('rheumatology','Rheumatology','rheumatology',9,1),
 ('endocrinology','Endocrinology','endocrinology',10,1),
 ('cardiothoracic-and-vascular-surgery','Cardiothoracic and Vascular Surgery (CTVS)','cardiothoracic-and-vascular-surgery',11,1);
ALTER TABLE providers ADD COLUMN specialty_id TEXT REFERENCES doctor_specialties(id);
ALTER TABLE provider_applications ADD COLUMN specialty_id TEXT REFERENCES doctor_specialties(id);
UPDATE providers SET specialty_id=(SELECT ds.id FROM doctor_specialties ds WHERE lower(trim(ds.name))=lower(trim(providers.specialty)) LIMIT 1)
 WHERE provider_type='doctor' AND specialty_id IS NULL AND specialty IS NOT NULL;
UPDATE provider_applications SET specialty_id=(SELECT ds.id FROM doctor_specialties ds WHERE lower(trim(ds.name))=lower(trim(provider_applications.specialty)) LIMIT 1)
 WHERE provider_type='doctor' AND specialty_id IS NULL AND specialty IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_doctor_specialties_published_order ON doctor_specialties(is_published,display_order,name);
CREATE INDEX IF NOT EXISTS idx_providers_specialty_status ON providers(specialty_id,provider_type,verification_status,is_active);
CREATE INDEX IF NOT EXISTS idx_provider_applications_specialty_status ON provider_applications(specialty_id,provider_type,status);
INSERT INTO d1_migrations(name) VALUES ('0061_doctor_specialty_catalogue.sql');