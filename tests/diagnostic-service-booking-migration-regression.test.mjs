import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const catalogueMigration = readFileSync(new URL('../recovery/migrations/0050_diagnostic_centre_catalogue_foundation.sql', import.meta.url), 'utf8');
const demographicsMigration = readFileSync(new URL('../recovery/migrations/0049_diagnostic_patient_demographics.sql', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../recovery/migrations/0051_generic_diagnostic_cart_order_items.sql', import.meta.url), 'utf8');
const scheduleMigration = readFileSync(new URL('../recovery/migrations/0052_diagnostic_service_schedules.sql', import.meta.url), 'utf8');
const requirementsMigration = readFileSync(new URL('../recovery/migrations/0053_diagnostic_service_requirements.sql', import.meta.url), 'utf8');
const schemaSnapshot = readFileSync(new URL('../recovery/preview-d1-schema-snapshot.sql', import.meta.url), 'utf8');

test('generic diagnostic items use separate tables and preserve legacy pathology items', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_cart_service_items/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_order_service_items/);
  assert.doesNotMatch(migration, /ALTER\s+TABLE\s+diagnostic_order_items/i);
  assert.doesNotMatch(migration, /DROP\s+TABLE|DELETE\s+FROM|UPDATE\s+diagnostic_/i);
});

test('the captured Preview baseline already enforces global idempotency without a duplicate migration index', () => {
  assert.match(schemaSnapshot, /CREATE UNIQUE INDEX idx_service_requests_global_idempotency[\s\S]*?ON service_requests\(idempotency_key\)[\s\S]*?WHERE idempotency_key IS NOT NULL/);
  assert.doesNotMatch(migration, /uq_service_requests_idempotency_key/);
});

test('generic cart items are constrained to the existing cart centre', () => {
  assert.match(migration, /FOREIGN KEY\(user_id,provider_id\)\s+REFERENCES diagnostic_carts\(user_id,lab_id\)/);
  assert.match(migration, /FOREIGN KEY\(centre_service_id,provider_id\)\s+REFERENCES diagnostic_centre_services\(id,provider_id\)/);
  assert.match(migration, /branch_id TEXT,/);
  assert.match(migration, /uq_diagnostic_carts_user_centre/);

  const liveOfferTable = catalogueMigration.match(/CREATE TABLE IF NOT EXISTS diagnostic_centre_services \([\s\S]*?\n\);/)?.[0] || '';
  assert.ok(liveOfferTable, 'captured Preview offer table definition must be present');
  assert.doesNotMatch(liveOfferTable, /UNIQUE\s*\(\s*id\s*,\s*provider_id\s*\)/);
  assert.match(migration, /CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostic_centre_services_id_provider\s+ON diagnostic_centre_services\(id,provider_id\)/);
});

test('generic order items are constrained to the order centre and immutable snapshots', () => {
  assert.match(migration, /FOREIGN KEY\(request_ref,provider_id\)\s+REFERENCES diagnostic_service_booking_context\(request_ref,provider_id\)/);
  assert.match(migration, /FOREIGN KEY\(request_ref,provider_id\)\s+REFERENCES diagnostic_orders\(request_ref,lab_id\)/);
  for (const field of ['service_code_snapshot','service_name_snapshot','department_name_snapshot','offer_revision_snapshot','price_paise_snapshot','discount_percent_snapshot','discount_paise_snapshot','final_price_paise_snapshot']) {
    assert.match(migration, new RegExp(field));
  }
  assert.match(migration, /CHECK\(final_price_paise_snapshot=price_paise_snapshot-discount_paise_snapshot\)/);
  assert.match(migration, /json_valid\(requirement_snapshot_json\)/);
});

test('booking context keeps one selected branch, fulfilment method, date and time per request', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_service_booking_context/);
  assert.match(migration, /collection_method TEXT NOT NULL\s+CHECK\(collection_method IN \('visit','home'\)\)/);
  assert.match(migration, /preferred_date TEXT NOT NULL/);
  assert.match(migration, /preferred_time TEXT NOT NULL/);
  assert.match(migration, /FOREIGN KEY\(branch_id,provider_id\)\s+REFERENCES diagnostic_centre_branches\(id,provider_id\)/);
});


test('generic diagnostic migrations execute against the captured Preview schema and enforce booking integrity', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec('PRAGMA foreign_keys=ON');
    db.exec(schemaSnapshot);
    db.exec(demographicsMigration);
    db.exec(catalogueMigration);
    db.exec(migration);
    db.exec(scheduleMigration);
    db.exec(requirementsMigration);

    const expectedTables = [
      'diagnostic_cart_service_items',
      'diagnostic_order_service_items',
      'diagnostic_service_booking_context',
      'diagnostic_service_schedule_publications',
      'diagnostic_service_schedule_windows',
      'diagnostic_service_schedule_exceptions',
      'diagnostic_service_schedule_reservations',
      'diagnostic_service_requirements'
    ];
    const actualTables = db.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name IN (" +
      expectedTables.map(() => '?').join(',') + ") ORDER BY name"
    ).all(...expectedTables).map(row => row.name);
    assert.deepEqual(actualTables, [...expectedTables].sort());

    db.prepare(
      "INSERT INTO providers(id,provider_type,name,locality,verification_status,is_active) VALUES(?,?,?,?,?,1),(?,?,?,?,?,1)"
    ).run('centre-a','laboratory','Centre A','Kolkata','verified','centre-b','laboratory','Centre B','Kolkata','verified');
    db.prepare(
      "INSERT INTO users(id,email,password_hash,password_salt,role,display_name) VALUES(?,?,?,?,?,?)"
    ).run('patient-a','patient-a@example.test','hash','salt','patient','Patient A');
    db.prepare(
      "INSERT INTO diagnostic_service_definitions(id,service_code,department_id,display_name) VALUES(?,?,?,?)"
    ).run('service-def-a','CBC','diag-dept-pathology','Complete Blood Count');
    db.prepare(
      "INSERT INTO diagnostic_centre_branches(id,provider_id,branch_code,name,address_line,locality) VALUES(?,?,?,?,?,?)"
    ).run('branch-a','centre-a','A1','Centre A Main','1 Main Road','Kolkata');
    db.prepare(
      "INSERT INTO diagnostic_centre_branches(id,provider_id,branch_code,name,address_line,locality) VALUES(?,?,?,?,?,?)"
    ).run('branch-b','centre-b','B1','Centre B Main','2 Main Road','Kolkata');
    db.prepare(
      "INSERT INTO diagnostic_centre_services(id,provider_id,branch_id,service_definition_id,price_paise,publication_status,verification_status,is_active) VALUES(?,?,?,?,?,'published','verified',1)"
    ).run('offer-a','centre-a','branch-a','service-def-a',50000);
    db.prepare(
      "INSERT INTO diagnostic_centre_services(id,provider_id,branch_id,service_definition_id,price_paise,publication_status,verification_status,is_active) VALUES(?,?,?,?,?,'published','verified',1)"
    ).run('offer-b','centre-b','branch-b','service-def-a',50000);

    db.prepare("INSERT INTO users(id,email,password_hash,password_salt,role,display_name) VALUES(?,?,?,?,?,?)")
      .run('patient-b','patient-b@example.test','hash','salt','patient','Patient B');
    db.prepare("INSERT INTO diagnostic_carts(user_id,lab_id) VALUES(?,?)").run('patient-a','centre-a');
    db.prepare("INSERT INTO diagnostic_carts(user_id,lab_id) VALUES(?,?)").run('patient-b','centre-a');
    db.prepare("INSERT INTO diagnostic_cart_service_items(user_id,provider_id,centre_service_id,branch_id) VALUES(?,?,?,?)")
      .run('patient-a','centre-a','offer-a','branch-a');
    assert.equal(db.prepare("SELECT branch_id FROM diagnostic_cart_service_items WHERE user_id=?").get('patient-a').branch_id,'branch-a');
    assert.throws(
      () => db.prepare("INSERT INTO diagnostic_cart_service_items(user_id,provider_id,centre_service_id,branch_id) VALUES(?,?,?,?)")
        .run('patient-b','centre-a','offer-a','branch-b'),
      /FOREIGN KEY/
    );
    assert.throws(
      () => db.prepare("INSERT INTO diagnostic_cart_service_items(user_id,provider_id,centre_service_id,branch_id) VALUES(?,?,?,?)")
        .run('patient-a','centre-b','offer-b','branch-b'),
      /FOREIGN KEY/
    );

    db.prepare(
      "INSERT INTO service_requests(reference,provider_id,patient_name,patient_phone,care_type,locality,preferred_date,preferred_time,status,patient_user_id,idempotency_key,patient_age,patient_sex) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)"
    ).run('SS-TEST-0001','centre-a','Patient A','9000000001','diagnostic','Kolkata','2027-01-04','10:00','pending','patient-a','test-idempotency-key-00000001',30,'female');
    assert.throws(
      () => db.prepare(
        "INSERT INTO service_requests(reference,provider_id,patient_name,patient_phone,care_type,locality,preferred_date,preferred_time,idempotency_key) VALUES(?,?,?,?,?,?,?,?,?)"
      ).run('SS-TEST-0002','centre-a','Patient B','9000000002','diagnostic','Kolkata','2027-01-04','10:00','test-idempotency-key-00000001'),
      /UNIQUE/
    );
    db.prepare("INSERT INTO diagnostic_orders(request_ref,lab_id,collection_method) VALUES(?,?,?)")
      .run('SS-TEST-0001','centre-a','visit');
    db.prepare(
      "INSERT INTO diagnostic_service_booking_context(request_ref,provider_id,branch_id,collection_method,preferred_date,preferred_time) VALUES(?,?,?,?,?,?)"
    ).run('SS-TEST-0001','centre-a','branch-a','visit','2027-01-04','10:00');
    db.prepare(
      "INSERT INTO diagnostic_service_requirements(id,provider_id,centre_service_id,revision,preparation_instructions,created_by) VALUES(?,?,?,?,?,?)"
    ).run('requirement-a','centre-a','offer-a',1,'Fast for 8 hours.','admin');
    db.prepare(
      "INSERT INTO diagnostic_service_schedule_publications(id,provider_id,centre_service_id,branch_id,fulfilment_method,effective_from,revision,created_by) VALUES(?,?,?,?,?,?,?,?)"
    ).run('publication-a','centre-a','offer-a','branch-a','visit','2027-01-01',1,'admin');
    db.prepare(
      "INSERT INTO diagnostic_service_schedule_windows(id,publication_id,provider_id,centre_service_id,weekday,start_time,end_time,capacity) VALUES(?,?,?,?,?,?,?,?)"
    ).run('window-a','publication-a','centre-a','offer-a',1,'09:00','12:00',1);
    db.prepare(
      "INSERT INTO diagnostic_order_service_items(id,request_ref,provider_id,centre_service_id,service_code_snapshot,service_name_snapshot,department_name_snapshot,offer_revision_snapshot,price_paise_snapshot,discount_percent_snapshot,discount_paise_snapshot,final_price_paise_snapshot,requirement_revision_snapshot,requirement_snapshot_json,schedule_publication_id,schedule_window_id,schedule_revision) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
    ).run('item-a','SS-TEST-0001','centre-a','offer-a','CBC','Complete Blood Count','Pathology',1,50000,10,5000,45000,1,'{"revision":1}', 'publication-a','window-a',1);
    db.prepare(
      "INSERT INTO diagnostic_service_schedule_reservations(id,request_ref,service_item_id,publication_id,schedule_window_id,booking_date,reservation_number,status) VALUES(?,?,?,?,?,?,?,'reserved')"
    ).run('reservation-a','SS-TEST-0001','item-a','publication-a','window-a','2027-01-04',1);
    assert.throws(
      () => db.prepare(
        "INSERT INTO diagnostic_service_schedule_reservations(id,request_ref,service_item_id,publication_id,schedule_window_id,booking_date,reservation_number,status) VALUES(?,?,?,?,?,?,?,'reserved')"
      ).run('reservation-over-capacity','SS-TEST-0001','item-a','publication-a','window-a','2027-01-04',2),
      /capacity exceeded/
    );

    db.prepare("UPDATE service_requests SET status='cancelled' WHERE reference=?").run('SS-TEST-0001');
    assert.equal(
      db.prepare("SELECT status FROM diagnostic_service_schedule_reservations WHERE id=?").get('reservation-a').status,
      'released'
    );
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
  } finally {
    db.close();
  }
});
