import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const admin = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');
const patient = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../migrations/0074_diagnostic_group_exception_coordination.sql', import.meta.url), 'utf8');

function routeBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, 'missing route: ' + startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, 'missing route end: ' + endMarker);
  return source.slice(start, end);
}

test('Stage 4 migration adds group assignment history without destructive SQL', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_group_clarifications/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_group_assignments/);
  assert.match(migration, /idx_diagnostic_group_one_active_assignment/);
  assert.doesNotMatch(migration, /DROP TABLE|DELETE FROM|DROP COLUMN/i);
});

test('Admin group exceptions are limited to reattempt, cancellation and collection-agent assignment', () => {
  const route = routeBetween(worker, 'if(p==="/api/v1/admin/diagnostic-groups/exception"&&m==="POST"){', 'if(p==="/api/v1/admin/diagnostic-exceptions/resolve"');
  assert.match(route, /requireAdminPermission\("exceptions\.manage"\)/);
  assert.match(route, /const actions=\["reattempt","cancel","assign"\]/);
  assert.match(route, /expectedVersion/);
  assert.match(route, /idempotencyKey/);
  assert.match(route, /state_version=state_version\+1/);
  assert.match(route, /diagnostic_group_state_events/);
  assert.match(route, /diagnostic_group_assignments/);
  assert.match(route, /if\(action==="reattempt"\).*?unresolved Service Not Completed/s);
  assert.match(route, /if\(action==="cancel"\)next="cancelled"/);
  assert.doesNotMatch(route, /if\(action==="clarification"\)/);
  assert.doesNotMatch(route, /if\(action==="reschedule"\)/);
});

test('Admin cancellation is not restricted to a pre-existing Service Not Completed exception', () => {
  const route = routeBetween(worker, 'if(p==="/api/v1/admin/diagnostic-groups/exception"&&m==="POST"){', 'if(p==="/api/v1/admin/diagnostic-exceptions/resolve"');
  assert.match(route, /if\(action==="cancel"\)next="cancelled"/);
  assert.doesNotMatch(route, /action==="cancel"&&!openServiceException/);
});

test('provider-reported diagnostic failure moves only the selected group into Service Not Completed', () => {
  const route = routeBetween(worker, 'if(p==="/api/v1/account/provider/service-not-completed"&&m==="POST"){', 'if(p==="/api/v1/admin/diagnostic-exceptions/resolve"');
  assert.match(route, /operational_status='service_not_completed'/);
  assert.match(route, /diagnostic_group_state_events/);
  assert.match(route, /state_version=state_version\+1/);
});

test('patient clarification response, where retained, is restricted to the owning patient and an open clarification', () => {
  const route = routeBetween(worker, 'if(p==="/api/v1/account/diagnostic-group-clarification"&&m==="POST"){', 'if(p==="/api/v1/account/provider/config"&&m==="POST")');
  assert.match(route, /requireUser\(\["patient"\]\)/);
  assert.match(route, /patient_user_id=\?/);
  assert.match(route, /status='open'/);
  assert.match(route, /status:"responded"/);
});

test('Admin Reattempt is visible only when the group is failed and its Service Not Completed exception is unresolved', () => {
  assert.match(admin, /g\.operational_status==='service_not_completed'&&hasOpenGroupException\(g\)/);
  assert.doesNotMatch(admin, /g\.operational_status==='service_not_completed'\|\|hasOpenGroupException\(g\)/);
});

test('Admin UI exposes group cancellation and does not expose obsolete group clarification or reschedule actions', () => {
  assert.match(admin, /data-group-exception="cancel"/);
  assert.match(admin, /data-group-exception="reattempt"/);
  assert.ok(admin.includes('/api/v1/admin/diagnostic-groups/exception'));
  assert.doesNotMatch(admin, /data-group-exception="clarification(?:_resume|_reschedule|_cancel)?"/);
  assert.doesNotMatch(admin, /data-group-exception="reschedule"/);
  assert.match(patient, /function diagnosticFulfilmentGroupsMarkup\(r\)/);
});

test('group cancellation previews the server-calculated remaining refundable balance before Admin confirmation', () => {
  const route = routeBetween(worker, 'if(p===\"/api/v1/admin/service-refunds\"&&m===\"POST\"){', 'if(p===\"/api/v1/client-errors\"');
  assert.match(route, /\[\"preview\",\"initiate\",\"complete\"\]/);
  assert.match(route, /if\(action===\"preview\"\)return json\(\{ok:true,scopeType,scopeRef:scopeRef\|\|null,amountPaise:maximum/);
  assert.match(admin, /action:'preview',scopeType:'group',scopeRef:groupId/);
  assert.match(admin, /automatically calculated refund of ₹/);
  assert.doesNotMatch(admin, /Enter the refund amount in rupees for this cancellation/);
});

test('central refund initiation and completion are Admin-permission controlled and audited', () => {
  const route = routeBetween(worker, 'if(p==="/api/v1/admin/service-refunds"&&m==="POST"){', 'if(p==="/api/v1/client-errors"');
  assert.match(route, /requireAdminPermission\(action==="initiate"\?"refunds\.initiate":"refunds\.complete"\)/);
  assert.match(route, /service_payment_receipts/);
  assert.match(route, /REFUND_ALREADY_PENDING/);
  assert.match(route, /REFUND_EXCEEDS_BALANCE/);
  assert.match(route, /refund_initiated:/);
  assert.match(route, /refund_completed:/);
  assert.match(route, /completionEvidence/);
  assert.match(route, /receipt_snapshot_json/);
  assert.match(route, /service_refund_initiated/);
  assert.match(route, /service_refund_completed/);
});

test('parent diagnostic cancellation remains blocked when independent groups exist', () => {
  assert.match(worker, /GROUP_SCOPED_CANCELLATION_REQUIRED/);
});
