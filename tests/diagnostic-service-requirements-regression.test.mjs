import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../recovery/migrations/0053_diagnostic_service_requirements.sql', import.meta.url), 'utf8');
const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const admin = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

test('preparation and screening guidance is versioned per centre service', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_service_requirements/);
  assert.match(migration, /UNIQUE\(provider_id,centre_service_id,revision\)/);
  assert.match(migration, /uq_diagnostic_service_requirements_one_active/);
  assert.match(migration, /preparation_instructions/);
  assert.match(migration, /screening_information/);
  assert.match(migration, /acknowledgement_text/);
});

test('Admin publishes a new immutable requirement revision and deactivates the prior one', () => {
  const start = worker.indexOf('/api/v1/admin/diagnostic-centre-foundation/requirements');
  const end = worker.indexOf('/api/v1/admin/diagnostic-centre-foundation/service-definitions', start);
  assert.ok(start > 0 && end > start);
  const block = worker.slice(start, end);
  assert.match(block, /requireAdmin\(true\)/);
  assert.match(block, /UPDATE diagnostic_service_requirements SET is_active=0/);
  assert.match(block, /revision/);
  assert.match(admin, /diagnosticServiceRequirementsForm/);
});

test('patient booking requires acknowledgement of the current requirement revision and snapshots it', () => {
  const start = worker.indexOf('// Generic Diagnostic Centre booking.');
  const end = worker.indexOf('if(p==="/api/v1/requests"', start);
  const block = worker.slice(start, end);
  assert.match(block, /acknowledgedRequirementRevision/);
  assert.match(block, /requirement_revision/);
  assert.match(block, /requirement_snapshot_json/);
  assert.match(block, /Read and acknowledge the current preparation and screening requirements/);
});

test('patient checkout displays preparation and screening text and requires acknowledgement', () => {
  assert.match(app, /renderGenericDiagnosticRequirements/);
  assert.match(app, /genericRequirementAcknowledged/);
  assert.match(app, /acknowledgedRequirementRevision/);
});
