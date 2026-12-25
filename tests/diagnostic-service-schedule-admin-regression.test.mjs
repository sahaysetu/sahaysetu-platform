import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const adminUi = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');

test('generic Diagnostic Centre platform does not expose service-specific schedules', () => {
  assert.doesNotMatch(adminUi, /Publish operating hours to multiple services|genericDiagnosticBulkScheduleForm|centreSchedules:/);
  assert.doesNotMatch(adminUi, /diagnostic-centre-foundation\/schedules\/publish(?:-bulk)?/);
  assert.doesNotMatch(worker, /diagnostic-centre-foundation\/schedules(?:\/publish(?:-bulk)?)?/);
});

test('service offer branch changes do not require withdrawing service-specific schedules', () => {
  assert.doesNotMatch(worker, /diagnostic_service_schedule_publications|Withdraw and republish those schedules/);
  assert.match(worker, /diagnostic_centre_branches/);
});

test('branch-level operating hours remain available independently of service offers', () => {
  assert.match(adminUi, /Branch operating hours · optional/);
  assert.match(adminUi, /name="centreVisitOperatingDay"/);\n  assert.match(adminUi, /name="homeCollectionOperatingDay"/);
  assert.match(adminUi, /name="centreVisitOpeningTime"/);\n  assert.match(adminUi, /name="homeCollectionOpeningTime"/);
  assert.match(adminUi, /name="centreVisitClosingTime"/);\n  assert.match(adminUi, /name="homeCollectionClosingTime"/);
  assert.match(worker, /operating_days/);
  assert.match(worker, /opening_time/);
  assert.match(worker, /closing_time/);
});

test('service offer catalogue, verification, fulfilment support and preparation instructions remain intact', () => {
  assert.match(adminUi, /data-centre-platform="services"/);
  assert.match(adminUi, /data-centre-review="service_offer"/);
  assert.match(adminUi, /supportsCentreVisit/);
  assert.match(adminUi, /supportsHomeCollection/);
  assert.match(adminUi, /diagnosticServiceRequirementsForm/);
  assert.match(worker, /diagnostic-centre-foundation\/services/);
});
