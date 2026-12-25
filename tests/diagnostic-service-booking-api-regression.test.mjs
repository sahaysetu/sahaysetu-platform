import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');

test('generic diagnostic booking requires patient demographics and a future scheduled time', () => {
  const start = worker.indexOf('/api/v1/diagnostic-services/book');
  const end = worker.indexOf('if(p==="/api/v1/requests"', start);
  assert.ok(start > 0 && end > start);
  const block = worker.slice(start, end);
  assert.match(block, /patientAge|age=Number\(b\.patientAge\)/);
  assert.match(block, /patientSex|sex=clean\(b\.patientSex/);
  assert.match(block, /validIndiaDateTime\(date,time\)/);
  assert.match(block, /idempotency_key/);
  assert.match(block, /prior=await env\.DB\.prepare/);
});

test('generic diagnostic booking validates each service against the same centre and selected branch', () => {
  const start = worker.indexOf('/api/v1/diagnostic-services/book');
  const end = worker.indexOf('if(p==="/api/v1/requests"', start);
  const block = worker.slice(start, end);
  assert.match(block, /s\.provider_id=\?/);
  assert.match(block, /offer\.branch_id&&offer\.branch_id!==branchId/);
  assert.match(block, /branch_id IS \\??/);
  assert.match(block, /supports_centre_visit/);
  assert.match(block, /supports_home_collection/);
});

test('generic booking uses published operating hours without capacity reservations and snapshots prices and schedules', () => {
  const start = worker.indexOf('/api/v1/diagnostic-services/book');
  const end = worker.indexOf('if(p==="/api/v1/requests"', start);
  const block = worker.slice(start, end);
  assert.match(block, /diagnostic_order_service_items/);
  assert.doesNotMatch(block, /diagnostic_service_schedule_reservations/);
  assert.doesNotMatch(block, /reservation_number|capacity/i);
  assert.match(block, /offer_revision_snapshot/);
  assert.match(block, /schedule_revision/);
  assert.match(block, /env\.DB\.batch\(statements\)/);
  assert.match(block, /INSERT INTO collection_jobs/);
  assert.match(block, /patient_age/);
  assert.match(block, /patient_sex/);
});

test('generic booking checks idempotency before checking published operating hours', () => {
  const start = worker.indexOf('/api/v1/diagnostic-services/book');
  const end = worker.indexOf('if(p==="/api/v1/requests"', start);
  const block = worker.slice(start, end);
  assert.ok(block.indexOf('idempotency_key') < block.indexOf('diagnostic_service_schedule_publications'));
  assert.match(block, /uq_service_requests_idempotency_key|idempotency_key/);
});

test('price-on-request offers remain visible but cannot enter a priced booking', () => {
  const start = worker.indexOf('/api/v1/diagnostic-services/book');
  const end = worker.indexOf('if(p==="/api/v1/requests"', start);
  const block = worker.slice(start, end);
  assert.match(block, /s\.price_paise IS NOT NULL/);
});
