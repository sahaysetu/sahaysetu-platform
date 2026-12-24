import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../recovery/migrations/0051_generic_diagnostic_cart_order_items.sql', import.meta.url), 'utf8');

test('generic diagnostic items use separate tables and preserve legacy pathology items', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_cart_service_items/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_order_service_items/);
  assert.doesNotMatch(migration, /ALTER\s+TABLE\s+diagnostic_order_items/i);
  assert.doesNotMatch(migration, /DROP\s+TABLE|DELETE\s+FROM|UPDATE\s+diagnostic_/i);
});

test('non-null booking idempotency keys are unique', () => {
  assert.match(migration, /uq_service_requests_idempotency_key/);
  assert.match(migration, /WHERE idempotency_key IS NOT NULL/);
});

test('generic cart items are constrained to the existing cart centre', () => {
  assert.match(migration, /FOREIGN KEY\(user_id,provider_id\)\s+REFERENCES diagnostic_carts\(user_id,lab_id\)/);
  assert.match(migration, /FOREIGN KEY\(centre_service_id,provider_id\)\s+REFERENCES diagnostic_centre_services\(id,provider_id\)/);
  assert.match(migration, /uq_diagnostic_carts_user_centre/);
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
