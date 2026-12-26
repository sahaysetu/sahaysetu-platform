import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const bookingStart = worker.indexOf('if(p==="/api/v1/diagnostic-services/book"&&m==="POST"){');
const bookingEnd = worker.indexOf('if(p==="/api/v1/requests"', bookingStart);
const booking = worker.slice(bookingStart, bookingEnd);

test('diagnostic booking accepts one or two independently scheduled patient-facing groups', () => {
  assert.ok(bookingStart > 0 && bookingEnd > bookingStart);
  assert.match(booking, /Array\.isArray\(b\.groups\)/);
  assert.match(booking, /groups\.length>2/);
  assert.match(booking, /new Set\(groups\.map\(g=>g\.method\)\)/);
  assert.match(booking, /validIndiaDateTime\(g\.date,g\.time\)/);
  assert.match(booking, /A unique booking submission key is required/);
  assert.match(booking, /prior=await env\.DB\.prepare/);
});

test('each group is validated against its own branch, method support and published operating hours', () => {
  assert.match(booking, /diagnostic_centre_branches WHERE id=\? AND provider_id=\?/);
  assert.match(booking, /operatingDays\.includes\(weekday\)/);
  assert.match(booking, /group\.time<branchOpen\|\|group\.time>=branchClose/);
  assert.match(booking, /offer\.branch_id!==group\.branchId/);
  assert.match(booking, /offer\.supports_centre_visit/);
  assert.match(booking, /offer\.supports_home_collection/);
  assert.match(booking, /group\.method==="home"\?group\.address:null/);
});

test('every selected service is attached to exactly one persisted booking group', () => {
  assert.match(booking, /new Set\(ids\)\.size!==ids\.length/);
  assert.match(booking, /INSERT INTO diagnostic_service_booking_groups/);
  assert.match(booking, /booking_group_id\) VALUES/);
  assert.match(booking, /UNIQUE|new Set/);
  assert.match(booking, /env\.DB\.batch\(statements\)/);
});

test('mixed bookings create one Home Collection job and one booking reference', () => {
  assert.match(booking, /const reference=ref\(\)/);
  assert.match(booking, /const homeGroup=groups\.find\(g=>g\.method==="home"\)/);
  assert.match(booking, /if\(homeGroup\)\{/);
  assert.match(booking, /INSERT INTO collection_jobs/);
  assert.match(booking, /groups:groups\.map/);
});

test('legacy single-method payload remains supported through a one-group adapter', () => {
  assert.match(booking, /rawGroups\?rawGroups\.map/);
  assert.match(booking, /:\[\{method:clean\(b\.fulfilmentMethod/);
  assert.match(booking, /items:legacyItems/);
});

test('Admin and Collection Agent read group-specific Home Collection data', () => {
  assert.match(worker, /home_collection_branch_id/);
  assert.match(worker, /home_collection_date/);
  assert.match(worker, /home_collection_time/);
  assert.match(worker, /home_collection_tests/);
  assert.match(worker, /bg\.fulfilment_method='home'/);
  assert.match(worker, /g\.booking_group_id=bg\.id/);
});

test('price-on-request offers cannot enter a priced grouped booking', () => {
  assert.match(booking, /s\.price_paise IS NOT NULL/);
  assert.match(booking, /offer\.price_paise===null/);
  assert.match(booking, /confirmedPrice!==totalPrice-totalDiscount/);
});
