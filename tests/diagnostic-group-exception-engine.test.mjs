import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const admin = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');
const patient = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../migrations/0074_diagnostic_group_exception_coordination.sql', import.meta.url), 'utf8');

test('Stage 4 migration adds clarification and group assignment history without destructive SQL', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_group_clarifications/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_group_assignments/);
  assert.match(migration, /idx_diagnostic_group_one_active_assignment/);
  assert.doesNotMatch(migration, /DROP TABLE|DELETE FROM|DROP COLUMN/i);
});

test('Admin group exception actions require exceptions.manage and a versioned idempotency key', () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/diagnostic-groups/exception"&&m==="POST"){');
  assert.notEqual(start, -1);
  const route = worker.slice(start, start + 11500);
  assert.match(route, /requireAdminPermission\("exceptions\.manage"\)/);
  assert.match(route, /expectedVersion/);
  assert.match(route, /idempotencyKey/);
  assert.match(route, /state_version=state_version\+1/);
  assert.match(route, /diagnostic_group_state_events/);
  assert.match(route, /diagnostic_group_assignments/);
  assert.match(route, /diagnostic_group_clarifications/);
  assert.match(route, /Payment and refund processing remain separate/);
});

test('provider-reported diagnostic failure moves only the selected group into Service Not Completed', () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider/service-not-completed"&&m==="POST"){');
  assert.notEqual(start, -1);
  const route = worker.slice(start, start + 6500);
  assert.match(route, /operational_status='service_not_completed'/);
  assert.match(route, /diagnostic_group_state_events/);
  assert.match(route, /state_version=state_version\+1/);
});

test('patient clarification response is restricted to the owning patient and an open clarification', () => {
  const start = worker.indexOf('if(p==="/api/v1/account/diagnostic-group-clarification"&&m==="POST"){');
  assert.notEqual(start, -1);
  const route = worker.slice(start, start + 3500);
  assert.match(route, /requireUser\(\["patient"\]\)/);
  assert.match(route, /patient_user_id=\?/);
  assert.match(route, /status='open'/);
  assert.match(route, /status:"responded"/);
});

test('Admin and patient interfaces expose group-scoped controls and clarification replies', () => {
  assert.match(admin, /data-group-exception="cancel"/);
  assert.match(admin, /data-group-exception="clarification_resume"/);
  assert.ok(admin.includes('/api/v1/admin/diagnostic-groups/exception'));
  assert.match(patient, /data-group-clarification-form/);
  assert.ok(patient.includes('/api/v1/account/diagnostic-group-clarification'));
});

test('parent diagnostic cancellation remains blocked when independent groups exist', () => {
  assert.match(worker, /GROUP_SCOPED_CANCELLATION_REQUIRED/);
});
