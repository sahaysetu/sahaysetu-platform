import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../migrations/0066_appointment_profile_and_terms.sql', import.meta.url), 'utf8');

test('appointment profile measurements are optional and bounded', () => {
  assert.match(migration, /patient_height_cm REAL CHECK\(patient_height_cm IS NULL OR patient_height_cm BETWEEN 30 AND 250\)/);
  assert.match(migration, /patient_weight_kg REAL CHECK\(patient_weight_kg IS NULL OR patient_weight_kg BETWEEN 1 AND 500\)/);
});

test('consultation terms are Admin-managed and versioned by consultation type', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS appointment_terms/);
  assert.match(migration, /'teleconsultation','clinic_consultation'/);
  assert.match(migration, /version TEXT NOT NULL/);
  assert.match(migration, /updated_by TEXT/);
});

test('each appointment stores immutable consent text and version snapshots', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS appointment_consents/);
  assert.match(migration, /terms_text_snapshot TEXT NOT NULL/);
  assert.match(migration, /consented_at TEXT NOT NULL/);
  assert.match(migration, /UNIQUE\(request_ref, consent_type\)/);
});
