import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../recovery/migrations/0052_diagnostic_service_schedules.sql', import.meta.url), 'utf8');

test('generic service schedules are separate from legacy pathology schedules', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_service_schedule_publications/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_service_schedule_windows/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_service_schedule_exceptions/);
  assert.doesNotMatch(migration, /DROP\s+TABLE|DELETE\s+FROM|UPDATE\s+diagnostic_schedule_/i);
});

test('published schedule revisions are scoped to one centre service, branch and fulfilment method', () => {
  assert.match(migration, /FOREIGN KEY\(centre_service_id,provider_id\)\s+REFERENCES diagnostic_centre_services\(id,provider_id\)/);
  assert.match(migration, /FOREIGN KEY\(branch_id,provider_id\)\s+REFERENCES diagnostic_centre_branches\(id,provider_id\)/);
  assert.match(migration, /uq_diagnostic_service_schedule_one_published/);
  assert.match(migration, /uq_diagnostic_service_schedule_revision/);
});

test('availability uses weekday time windows and date exceptions rather than generated slots', () => {
  assert.match(migration, /weekday INTEGER NOT NULL CHECK\(weekday BETWEEN 0 AND 6\)/);
  assert.match(migration, /start_time TEXT NOT NULL/);
  assert.match(migration, /end_time TEXT NOT NULL/);
  assert.match(migration, /exception_type IN \('closed','override'\)/);
  assert.match(migration, /uq_diagnostic_service_schedule_closed_date/);
  assert.match(migration, /uq_diagnostic_service_schedule_override_window/);
  assert.match(migration, /not generated patient-facing slots/i);
});

test('each generic order item retains its own schedule revision and date exception', () => {
  assert.match(migration, /ALTER TABLE diagnostic_order_service_items\s+ADD COLUMN schedule_publication_id/);
  assert.match(migration, /ADD COLUMN schedule_window_id/);
  assert.match(migration, /ADD COLUMN schedule_exception_id/);
  assert.match(migration, /ADD COLUMN schedule_revision/);
});

test('capacity reservations prevent concurrent overbooking and release on cancellation', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_service_schedule_reservations/);
  assert.match(migration, /uq_diagnostic_service_schedule_reservation_unit/);
  assert.match(migration, /trg_diagnostic_service_schedule_reservation_capacity_insert/);
  assert.match(migration, /trg_diagnostic_service_schedule_release_on_cancel/);
  assert.match(migration, /RAISE\(ABORT,'diagnostic service schedule capacity exceeded'\)/);
  assert.match(migration, /status IN \('reserved','released'\)/);
});

test('generic bookings retain the exact schedule publication and revision used', () => {
  assert.match(migration, /ALTER TABLE diagnostic_service_booking_context\s+ADD COLUMN schedule_publication_id/);
  assert.match(migration, /ADD COLUMN schedule_window_id/);
  assert.match(migration, /ADD COLUMN schedule_revision/);
});
