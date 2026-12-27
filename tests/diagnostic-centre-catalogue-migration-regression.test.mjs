import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const migration = readFileSync(new URL('../recovery/migrations/0050_diagnostic_centre_catalogue_foundation.sql', import.meta.url), 'utf8');
const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');

test('Diagnostic Centre catalogue foundation is additive and preserves legacy identifiers', () => {
  for (const table of ['diagnostic_departments','diagnostic_service_definitions','diagnostic_centre_branches','diagnostic_centre_services','diagnostic_centre_equipment']) {
    assert.ok(migration.includes('CREATE TABLE IF NOT EXISTS ' + table + ' ('), table);
  }
  for (const fragment of [
    'legacy_lab_test_id TEXT REFERENCES lab_tests(id)',
    'legacy_lab_package_id TEXT REFERENCES lab_packages(id)',
    'FOREIGN KEY(branch_id,provider_id)',
    'UNIQUE(id,provider_id)',
    'uq_diagnostic_centre_service_generic_offer',
    'INSERT OR IGNORE INTO diagnostic_departments'
  ]) assert.ok(migration.includes(fragment), fragment);
  assert.doesNotMatch(migration, /CREATE TRIGGER|provider_type='laboratory'/i);
  assert.doesNotMatch(migration, /DROP TABLE|DROP COLUMN|ALTER TABLE (providers|users|lab_tests|lab_packages|diagnostic_orders)/i);
  for (const legacy of ["provider_type='laboratory'",'lab_id','lab_test_id','package_id']) assert.ok(worker.includes(legacy), legacy);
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

test('patient Diagnostic Centre catalogue and booking validate the selected branch fulfilment hours', () => {
  const searchStart = worker.indexOf('if(p==="/api/v1/diagnostic-services/search"&&m==="GET")');
  const searchEnd = worker.indexOf('if(p==="/api/v1/diagnostic-services/availability"', searchStart);
  assert.ok(searchStart >= 0 && searchEnd > searchStart);
  const search = worker.slice(searchStart, searchEnd);
  assert.ok(search.includes('b.operating_days branch_operating_days'));
  assert.ok(search.includes('b.opening_time branch_opening_time'));
  const bookingStart = worker.indexOf('if(p==="/api/v1/diagnostic-services/book"&&m==="POST"){');
  const bookingEnd = worker.indexOf('if(p==="/api/v1/requests"', bookingStart);
  assert.ok(bookingStart >= 0 && bookingEnd > bookingStart);
  const booking = worker.slice(bookingStart, bookingEnd);
  for (const fragment of [
    'branch.centre_visit_operating_days',
    'branch.home_collection_operating_days',
    'branch.centre_visit_opening_time',
    'branch.home_collection_opening_time',
    'branch.centre_visit_closing_time',
    'branch.home_collection_closing_time',
    'group.time<branchOpen',
    'group.time>=branchClose'
  ]) assert.ok(booking.includes(fragment), fragment);
  assert.match(booking, /group\.method==="visit"\?branch\.centre_visit_opening_time:branch\.home_collection_opening_time/);
  assert.match(booking, /group\.method==="visit"\?branch\.centre_visit_operating_days:branch\.home_collection_operating_days/);
});
