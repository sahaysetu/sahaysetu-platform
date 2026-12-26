import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const migration = readFileSync(new URL('../recovery/migrations/0050_diagnostic_centre_catalogue_foundation.sql', import.meta.url), 'utf8');
const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');

test('Diagnostic Centre catalogue foundation is additive and preserves legacy identifiers', () => {
  for (const table of ['diagnostic_departments','diagnostic_service_definitions','diagnostic_centre_branches','diagnostic_centre_services','diagnostic_centre_equipment']) {
    assert.match(migration, new RegExp('CREATE TABLE IF NOT EXISTS ' + table + ' \\('));
  }
  assert.match(migration, /legacy_lab_test_id TEXT REFERENCES lab_tests\(id\)/);
  assert.match(migration, /legacy_lab_package_id TEXT REFERENCES lab_packages\(id\)/);
  assert.match(migration, /FOREIGN KEY\(branch_id,provider_id\)/);
  assert.match(migration, /UNIQUE\(id,provider_id\)/);
  assert.doesNotMatch(migration, /CREATE TRIGGER|provider_type='laboratory'/i);
  assert.match(migration, /uq_diagnostic_centre_service_generic_offer/);
  assert.match(migration, /INSERT OR IGNORE INTO diagnostic_departments/);
  assert.doesNotMatch(migration, /DROP TABLE|DROP COLUMN|ALTER TABLE (providers|users|lab_tests|lab_packages|diagnostic_orders)/i);
  assert.match(worker, /provider_type='laboratory'/);
  assert.match(worker, /lab_id/);
  assert.match(worker, /lab_test_id/);
  assert.match(worker, /package_id/);
});

test('Diagnostic Centre catalogue migration is not wired into deployment commands', () => {
  const config = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.doesNotMatch(config, /migrations|d1 execute|d1 migrations apply/i);
  assert.doesNotMatch(pkg.scripts?.deploy || '', /d1 migrations apply/i);
});

test('Diagnostic Centre migration executes idempotently against the captured Preview schema', () => {
  const snapshot = readFileSync(new URL('../recovery/preview-d1-schema-snapshot.sql', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:');
  try {
    db.exec('PRAGMA foreign_keys=ON');
    db.exec(snapshot);
    db.exec(migration);
    db.exec(migration);
    const departments = db.prepare('SELECT code FROM diagnostic_departments ORDER BY sort_order').all().map(x => x.code);
    assert.deepEqual(departments, ['pathology','radiology_imaging','cardiac','pulmonary','urology','other']);
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);

    db.prepare("INSERT INTO providers(id,provider_type,name,locality,verification_status,is_active) VALUES('centre-a','laboratory','Centre A','Kolkata','verified',1),('centre-b','laboratory','Centre B','Kolkata','verified',1),('admin-managed-doctor-type','doctor','Admin Managed Centre','Kolkata','verified',1)").run();
    db.prepare("INSERT INTO diagnostic_service_definitions(id,service_code,department_id,display_name) VALUES('svc-cbc','PATH-CBC','diag-dept-pathology','Complete Blood Count')").run();
    db.prepare("INSERT INTO diagnostic_centre_branches(id,provider_id,branch_code,name,address_line,locality) VALUES('branch-a','centre-a','A1','Centre A Main','1 Main Road','Kolkata')").run();
    db.prepare("INSERT INTO diagnostic_centre_services(id,provider_id,branch_id,service_definition_id,price_paise) VALUES('offer-a','centre-a','branch-a','svc-cbc',50000)").run();
    assert.throws(() => db.prepare("INSERT INTO diagnostic_centre_services(id,provider_id,branch_id,service_definition_id) VALUES('offer-cross','centre-b','branch-a','svc-cbc')").run());
    db.prepare("INSERT INTO diagnostic_centre_branches(id,provider_id,branch_code,name,address_line,locality) VALUES('branch-admin-managed','admin-managed-doctor-type','ADM','Admin Managed','2 Main Road','Kolkata')").run();
    assert.equal(db.prepare("SELECT count(*) AS n FROM diagnostic_centre_branches WHERE id='branch-admin-managed'").get().n, 1);
  } finally {
    db.close();
  }
});

test('patient Diagnostic Centre catalogue and booking use branch operating hours, not per-service schedules', () => {
  assert.ok(worker.includes('b.operating_days branch_operating_days'));
  assert.ok(worker.includes('b.opening_time branch_opening_time'));
  assert.ok(worker.includes('branch_operating_hours'));
  assert.ok(worker.includes('const branch=await env.DB.prepare("SELECT id,centre_visit_operating_days,centre_visit_opening_time,centre_visit_closing_time,home_collection_operating_days,home_collection_opening_time,home_collection_closing_time,supports_centre_visit,supports_home_collection FROM diagnostic_centre_branches'));
  assert.ok(worker.includes('time<branchOpen||time>=branchClose'));
  assert.ok(worker.includes('group.time<branchOpen||group.time>=branchClose'));
});
