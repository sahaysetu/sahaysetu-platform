import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../'+path, import.meta.url), 'utf8');
const worker = read('src/worker.js');
const app = read('public/app.js');
const admin = read('public/admin-centre.js');
const migration = read('recovery/migrations/0048_diagnostic_schedule_publication.sql');

test('diagnostic schedules have separate published Centre Visit and Home Collection revisions', () => {
  assert.match(migration, /diagnostic_schedule_publications/);
  assert.ok(migration.includes("collection_method TEXT NOT NULL CHECK(collection_method IN ('visit','home'))"));
  assert.match(migration, /diagnostic_schedule_sessions/);
  assert.match(migration, /diagnostic_schedule_date_exceptions/);
  assert.match(migration, /schedule_publication_id/);
});

test('only Admin can publish diagnostic schedules and laboratory schedule view is read-only', () => {
  assert.ok(worker.includes('/api/v1/admin/diagnostic-schedules/publish'));
  assert.ok(worker.includes('requireAdmin(true)'));
  assert.ok(worker.includes('/api/v1/account/provider/diagnostic-schedule'));
  assert.match(worker, /editable:false/);
});

test('patient-visible diagnostic availability uses published operating hours without booking capacity limits', () => {
  const routeStart = worker.indexOf('const diagnosticLabMatch=');
  const routeEnd = worker.indexOf('if(p.startsWith("/api/v1/admin/"))', routeStart);
  const availabilityRoute = worker.slice(routeStart, routeEnd);
  assert.match(availabilityRoute, /diagnostic-availability/);
  assert.match(availabilityRoute, /diagnostic_schedule_sessions/);
  assert.match(availabilityRoute, /diagnostic_schedule_date_exceptions/);
  assert.doesNotMatch(availabilityRoute, /slot_capacity|COUNT\(\*\) booked|remaining:/);
});
test('diagnostic booking validates operating hours and closures without rejecting a time by capacity', () => {
  const routeStart = worker.indexOf('let diagnosticSchedulePublication=null;');
  const routeEnd = worker.indexOf('const requestRef=ref();', routeStart);
  const diagnosticBookingSchedule = worker.slice(routeStart, routeEnd);
  assert.match(diagnosticBookingSchedule, /diagnosticSchedulePublication/);
  assert.match(diagnosticBookingSchedule, /That diagnostic date or time is no longer available/);
  assert.doesNotMatch(diagnosticBookingSchedule, /slot_capacity|booked/);
});

test('diagnostic booking revalidates the selected published schedule on the Worker', () => {
  assert.match(worker, /diagnosticSchedulePublication/);
  assert.match(worker, /That diagnostic date or time is no longer available/);
  assert.match(worker, /schedule_publication_id/);
});

test('diagnostic checkout loads method-specific dates and time slots from the Worker', () => {
  assert.match(app, /diagnostic-availability/);
  assert.match(app, /collectionSelect.value/);
  assert.match(app, /renderDiagnosticTimeSlots/);
  assert.match(app, /collectionPincode/);
});

test('diagnostic checkout preserves details through patient login or registration before final submission', () => {
  assert.match(app, /ss_diagnostic_checkout_pending/);
  assert.match(app, /#checkoutLogin/);
  assert.match(app, /#checkoutRegister/);
  assert.match(app, /showDiagnosticCheckoutReview/);
  assert.match(app, /Confirm and submit booking/);
});

test('Admin schedule editor publishes both collection methods independently', () => {
  assert.match(admin, /diagnosticScheduleForm/);
  assert.match(admin, /visitDay/);
  assert.match(admin, /homeDay/);
  assert.ok(admin.includes('/api/v1/admin/diagnostic-schedules/publish'));
});
