import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const adminUi = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');

test('only Super Admin can review and publish generic Diagnostic Centre service offers', () => {
  const start = worker.indexOf('kind==="service_offer"');
  assert.ok(start > 0);
  const block = worker.slice(start, worker.indexOf('}else if(kind==="service_definition")', start));
  assert.match(block, /status!=="verified"/);
  assert.match(block, /publication_status/);
  assert.match(block, /parent Diagnostic Centre/);
  assert.match(block, /branch/);
  assert.match(worker.slice(worker.lastIndexOf('if(p==="/api/v1/admin/diagnostic-centre-foundation/review"', start), start), /requireAdmin\(true\)/);
});

test('Admin schedule publication requires a verified active offer and supported fulfilment method', () => {
  const start = worker.indexOf('/api/v1/admin/diagnostic-centre-foundation/schedules/publish');
  assert.ok(start > 0);
  const block = worker.slice(start, worker.indexOf('// Central Admin management for the additive Diagnostic Centre foundation.', start));
  assert.match(block, /requireAdmin\(true\)/);
  assert.match(block, /verification_status!=="verified"/);
  assert.match(block, /publication_status!=="published"/);
  assert.match(block, /supports_centre_visit/);
  assert.match(block, /supports_home_collection/);
  assert.match(block, /diagnostic_service_schedule_windows/);
  assert.match(block, /env\.DB\.batch\(statements\)/);
});

test('bulk schedule publication is Super Admin-only, validates every offer, and commits one atomic batch', () => {
  const start = worker.indexOf('/api/v1/admin/diagnostic-centre-foundation/schedules/publish-bulk');
  const end = worker.indexOf('// Central Admin management for the additive Diagnostic Centre foundation.', start);
  assert.ok(start > 0 && end > start);
  const block = worker.slice(start, end);
  assert.match(block, /requireAdmin\(true\)/);
  assert.match(block, /offers.length>20/);
  assert.match(block, /one Diagnostic Centre and one branch scope/);
  assert.match(block, /Every selected offer and its parent Diagnostic Centre must be verified/);
  assert.match(block, /env\.DB\.batch\(statements\)/);
  assert.match(block, /diagnostic_service_schedule_bulk_published/);
  assert.match(adminUi, /id="genericDiagnosticBulkScheduleForm"/);
  assert.match(adminUi, /schedules\/publish-bulk/);
});
test('schedule publication rejects invalid or overlapping weekly time ranges', () => {
  const start = worker.indexOf('/api/v1/admin/diagnostic-centre-foundation/schedules/publish');
  const end = worker.indexOf('// Central Admin management for the additive Diagnostic Centre foundation.', start);
  const block = worker.slice(start, end);
  assert.match(block, /weekday<0\|\|weekday>6/);
  assert.match(block, /start>=end/);
  assert.match(block, /a\.start<c\.end&&a\.end>c\.start/);
  assert.match(block, /validDate\(date\)/);
});

test('Admin UI exposes offer verification and service-specific operating hours', () => {
  assert.match(adminUi, /data-centre-review="service_offer"/);
  assert.match(adminUi, /id="genericDiagnosticBulkScheduleForm"/);
  assert.match(adminUi, /name="fulfilmentMethod"/);
  assert.match(adminUi, /name="bulkWeekday"/);
  assert.match(adminUi, /schedules\/publish/);
  assert.match(adminUi, /centreSchedules:\s*'\/api\/v1\/admin\/diagnostic-centre-foundation\/schedules'/);
});

test('Diagnostic Centre operating hours have no capacity configuration or reservation semantics', () => {
  const start = worker.indexOf('/api/v1/admin/diagnostic-centre-foundation/schedules/publish');
  const end = worker.indexOf('// Central Admin management for the additive Diagnostic Centre foundation.', start);
  const block = worker.slice(start, end);
  assert.doesNotMatch(block, /capacity|reservation_number|diagnostic_service_schedule_reservations/i);
  assert.doesNotMatch(adminUi, /name="capacity"|Capacity per (?:day|time range)/i);
  assert.match(worker, /windows\(id,publication_id,provider_id,centre_service_id,weekday,start_time,end_time\) VALUES/);
});
