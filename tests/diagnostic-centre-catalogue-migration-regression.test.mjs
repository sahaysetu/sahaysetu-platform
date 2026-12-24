import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../recovery/migrations/0050_diagnostic_centre_catalogue_foundation.sql', import.meta.url), 'utf8');
const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');

test('Diagnostic Centre catalogue foundation is additive and preserves legacy identifiers', () => {
  for (const table of ['diagnostic_departments','diagnostic_service_definitions','diagnostic_centre_branches','diagnostic_centre_services','diagnostic_centre_equipment']) {
    assert.match(migration, new RegExp('CREATE TABLE IF NOT EXISTS ' + table + ' \\('));
  }
  assert.match(migration, /legacy_lab_test_id TEXT REFERENCES lab_tests\\(id\\)/);
  assert.match(migration, /legacy_lab_package_id TEXT REFERENCES lab_packages\\(id\\)/);
  assert.match(migration, /FOREIGN KEY\\(branch_id,provider_id\\)/);
  assert.match(migration, /UNIQUE\\(id,provider_id\\)/);
  assert.match(migration, /provider_type='laboratory'/);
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
