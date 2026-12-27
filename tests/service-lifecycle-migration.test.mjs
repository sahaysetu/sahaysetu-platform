import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../recovery/migrations/0060_unified_service_lifecycle_and_refunds.sql', import.meta.url), 'utf8');

test('unified lifecycle migration is additive and preserves existing service records', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS service_lifecycle_events/);
  assert.match(migration, /REFERENCES service_requests\(reference\) ON DELETE RESTRICT/);
  assert.match(migration, /UNIQUE\(request_ref, event_key\)/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS service_refunds/);
  assert.match(migration, /CHECK\(refund_amount_paise > 0\)/);
  assert.match(migration, /status IN \('initiated','completed'\)/);
  assert.doesNotMatch(migration, /DROP TABLE|DELETE FROM|ALTER TABLE service_requests/i);
});
