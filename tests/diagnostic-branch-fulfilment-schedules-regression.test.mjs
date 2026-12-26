import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../recovery/migrations/0057_diagnostic_branch_fulfilment_schedules.sql', import.meta.url), 'utf8');
const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const admin = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');

test('branch schedule migration adds independent Centre Visit and Home Collection hours without removing legacy fields', () => {
  for (const column of ['centre_visit_operating_days','centre_visit_opening_time','centre_visit_closing_time','home_collection_operating_days','home_collection_opening_time','home_collection_closing_time']) assert.match(migration, new RegExp('ADD COLUMN '+column));
  assert.match(migration, /supports_centre_visit=1 THEN operating_days/);
  assert.match(migration, /supports_home_collection=1 THEN operating_days/);
  assert.doesNotMatch(migration, /DROP COLUMN|DROP TABLE|DELETE FROM/i);
});

test('Admin branch form exposes separate weekday and time controls for both fulfilment methods', () => {
  assert.match(admin, /name="centreVisitOperatingDay"/);
  assert.match(admin, /name="centreVisitOpeningTime"/);
  assert.match(admin, /name="centreVisitClosingTime"/);
  assert.match(admin, /name="homeCollectionOperatingDay"/);
  assert.match(admin, /name="homeCollectionOpeningTime"/);
  assert.match(admin, /name="homeCollectionClosingTime"/);
  assert.match(admin, /payload\.centreVisitOperatingDays=/);
  assert.match(admin, /payload\.homeCollectionOperatingDays=/);
});

test('branch API validates and persists both fulfilment schedules independently', () => {
  const route = worker.slice(worker.indexOf('if(p==="/api/v1/admin/diagnostic-centre-foundation/branches"'), worker.indexOf('if(p==="/api/v1/admin/diagnostic-centre-foundation/services"'));
  for (const field of ['centreVisitOperatingDays','centreVisitOpeningTime','centreVisitClosingTime','homeCollectionOperatingDays','homeCollectionOpeningTime','homeCollectionClosingTime']) assert.ok(route.includes(field), 'missing '+field);
  assert.match(route, /validBranchSchedule/);
  assert.match(route, /centre_visit_operating_days/);
  assert.match(route, /home_collection_operating_days/);
});

test('patient availability and final booking validation use the selected fulfilment method schedule', () => {
  const availability = worker.slice(worker.indexOf('if(p==="/api/v1/diagnostic-services/availability"'), worker.indexOf('if(p==="/api/v1/labs"'));
  const booking = worker.slice(worker.indexOf('if(p==="/api/v1/diagnostic-services/book"'), worker.indexOf('if(p==="/api/v1/requests"'));
  for (const route of [availability, booking]) {
    assert.ok(route.includes('method==="visit"?row.centre_visit_operating_days:row.home_collection_operating_days') || route.includes('method==="visit"?branch.centre_visit_operating_days:branch.home_collection_operating_days'));
    assert.ok(route.includes('method==="visit"?row.centre_visit_opening_time:row.home_collection_opening_time') || route.includes('method==="visit"?branch.centre_visit_opening_time:branch.home_collection_opening_time'));
    assert.ok(route.includes('method==="visit"?row.centre_visit_closing_time:row.home_collection_closing_time') || route.includes('method==="visit"?branch.centre_visit_closing_time:branch.home_collection_closing_time'));
    assert.match(route, /home_collection_operating_days/);
    assert.match(route, /home_collection_opening_time/);
    assert.match(route, /home_collection_closing_time/);
  }
});
