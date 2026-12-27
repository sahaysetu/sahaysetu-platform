import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const bookingStart = worker.indexOf('if(p==="/api/v1/diagnostic-services/book"&&m==="POST"){');
const bookingEnd = worker.indexOf('if(p==="/api/v1/requests"', bookingStart);
const booking = worker.slice(bookingStart, bookingEnd);

test('diagnostic booking accepts one or two independently scheduled patient-facing groups', () => {
  assert.ok(bookingStart > 0 && bookingEnd > bookingStart);
  assert.ok(booking.includes('Array.isArray(b.groups)'));
  assert.ok(booking.includes('groups.length>2'));
  assert.ok(booking.includes('new Set(groups.map(g=>g.method))'));
  assert.ok(booking.includes('validIndiaDateTime(g.date,g.time)'));
  assert.ok(booking.includes('A unique booking submission key is required'));
  assert.ok(booking.includes('prior=await env.DB.prepare'));
});

test('each group is validated against its own branch, method support and published operating hours', () => {
  for (const value of [
    'diagnostic_centre_branches WHERE id=? AND provider_id=?',
    'operatingDays.includes(weekday)',
    'group.time<branchOpen||group.time>=branchClose',
    'offer.branch_id!==group.branchId',
    'offer.supports_centre_visit',
    'offer.supports_home_collection',
    'entry.group.method==="home"?entry.group.address:null'
  ]) assert.ok(booking.includes(value), value);
});

test('every selected service is attached to exactly one persisted booking group', () => {
  assert.ok(booking.includes('new Set(ids).size!==ids.length'));
  assert.ok(booking.includes('INSERT INTO diagnostic_service_booking_groups'));
  assert.ok(booking.includes('booking_group_id) VALUES'));
  assert.ok(booking.includes('env.DB.batch(statements)'));
});

test('mixed bookings create one Home Collection job and one booking reference', () => {
  assert.ok(booking.includes('const reference=ref()'));
  assert.ok(booking.includes('homeGroup=groups.find(g=>g.method==="home")'));
  assert.ok(booking.includes('if(homeGroup){'));
  assert.ok(booking.includes('INSERT INTO collection_jobs'));
  assert.ok(booking.includes('groups:groups.map'));
});

test('legacy single-method payload remains supported through a one-group adapter', () => {
  assert.ok(booking.includes('rawGroups?rawGroups.map'));
  assert.ok(booking.includes(':[{method:clean(b.fulfilmentMethod'));
  assert.ok(booking.includes('items:legacyItems'));
});

test('Admin and Collection Agent read group-specific Home Collection data', () => {
  for (const value of ['home_collection_branch_id','home_collection_date','home_collection_time','home_collection_tests',"bg.fulfilment_method='home'",'g.booking_group_id=bg.id']) assert.ok(worker.includes(value), value);
});

test('price-on-request offers cannot enter a priced grouped booking', () => {
  assert.ok(booking.includes('s.price_paise IS NOT NULL'));
  assert.ok(booking.includes('offer.price_paise===null'));
  assert.ok(booking.includes('confirmedPrice!==totalPrice-totalDiscount'));
});

test('diagnostic booking validates full 10-digit mobile numbers and grouped schedule formats correctly', () => {
  assert.ok(booking.includes('phone=clean(b.patientPhone,20)'));
  assert.ok(booking.includes('!/^[6-9]\\\\d{9}$/.test(phone)'));
  assert.ok(booking.includes('valid 10-digit Indian mobile number'));
  assert.ok(booking.includes('/^([01]\\\\d|2[0-3]):[0-5]\\\\d$/'));
  assert.ok(booking.includes('/(?:^|\\\\D)\\\\d{6}\\\\s*$/'));
});
