import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const laboratory = readFileSync(new URL('../public/laboratory-dashboard.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const admin = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

function between(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, 'missing start marker: ' + startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, 'missing end marker: ' + endMarker);
  return source.slice(start, end);
}

test('group-scoped refund events are attached to their matching diagnostic fulfilment journey and not rendered as a separate booking panel', () => {
  const track = between(worker, 'if(p==="/api/v1/track"', 'if(p==="/api/v1/account/provider/document"');
  assert.match(track, /scope_type,scope_ref FROM service_refunds/);
  assert.match(track, /data\.scopeRef===g\.id\|\|data\.groupId===g\.id/);
  assert.match(app, /if\(item\.refund&&!\(item\.care_type===\'diagnostic\'&&item\.refund\.scope_type===\'group\'\)\)/);
  assert.match(app, /Refund amount:/);
  assert.match(app, /Awaiting Admin completion/);
  assert.match(app, /Refund completed/);
});

test('patient account and public tracking render scoped lifecycle events in the same fulfilment Service Journey', () => {
  assert.match(worker, /const groupJourney=item\.service_journey\.filter/);
  assert.match(app, /function diagnosticHistoryMarkup\(events,reference='',labName='',fulfilmentMethod='home',requestStatus='pending',paymentReceivedAt='',lifecycleEvents=\[\],groupStatus=''\)/);
  assert.ok(app.includes("const extraMarkup=lifecycle.filter"));
  assert.doesNotMatch(app, /Group updates/);
  assert.match(app, /g\.service_journey\|\|\[\]/);
  assert.match(app, /Awaiting Admin completion/);
});
test('patient tracking and account journeys share scoped lifecycle events and bust the stale patient app cache', () => {
  const track = between(worker, 'if(p==="/api/v1/track"', 'if(p==="/api/v1/account/provider/document"');
  const account = between(worker, 'if(p==="/api/v1/account/requests"', 'if(p==="/api/v1/account/receipts"');
  assert.match(track, /data\.scopeRef===g\.id\|\|data\.groupId===g\.id/);
  assert.match(account, /data\.scopeRef===group\.id\|\|data\.groupId===group\.id/);
  assert.match(app, /const hasUnresolvedFailure=lifecycle\.some/);
  assert.match(app, /Service not completed/);
  assert.doesNotMatch(app, /Group updates/);
  assert.match(html, /app\.js\?v=unified-service-journey-20270102-1/);
});
test('group-scoped refunds render only in the matching fulfilment Service Journey on Track Request and Patient Account', () => {
  assert.ok(app.includes("diagnosticHistoryMarkup(g.tracking_history||[],r.reference,diagnosticCentreName(r),method,r.status,r.receipt?.paidAt||'',g.service_journey||[],g.operational_status||'')"));
  assert.match(app, /bookingRefundRows=refundRows\.filter\(f=>f\.scope_type!==\x27group\x27\)/);
  assert.ok(app.includes("const extraMarkup=lifecycle.filter"));
  assert.match(app, /refund&&\!\(item\.care_type===\x27diagnostic\x27&&item\.refund\.scope_type===\x27group\x27\)/);
  assert.match(worker, /data\.scopeRef===g\.id\|\|data\.groupId===g\.id/);
});
test('whole diagnostic completion requires every persisted fulfilment group to reach Report Ready', () => {
  const helper = between(worker, 'async function diagnosticFulfilmentGroupsReady', 'const today=');
  assert.match(helper, /FROM diagnostic_service_booking_groups WHERE request_ref=\? AND provider_id=\?/);
  assert.match(helper, /group\.fulfilment_method==="visit"/);
  assert.match(helper, /substr\(event_key,1,length\(\?\)\)=\?/);
  assert.match(helper, /status!=="report_ready"/);
  assert.match(helper, /if\(!rows\.length\)return parentTrackingStatus==="report_ready"/);
});

test('Diagnostic Centre completion and Admin completion use the same group-readiness gate', () => {
  const provider = between(worker, 'if(p==="/api/v1/account/provider/diagnostic-complete"', '// Admin login is handled');
  const adminRoute = between(worker, 'if(p==="/api/v1/admin/requests/status"&&m==="POST")', 'if(p==="/api/v1/admin/clinic-closures"');
  assert.match(provider, /diagnosticFulfilmentGroupsReady\(env\.DB,rr,provider\.id,current\.tracking_status\)/);
  assert.match(provider, /Every Home Collection and Centre Visit group must reach Report Ready/);
  assert.match(provider, /WHERE request_ref=\? AND lab_id=\?\)"/);
  assert.match(adminRoute, /diagnosticFulfilmentGroupsReady\(env\.DB,rr,current\.lab_id,current\.tracking_status\)/);
  assert.match(adminRoute, /Every Home Collection and Centre Visit group must reach Report Ready/);
});

test('Centre Visit order feed includes event_key when projecting group-specific status history', () => {
  assert.match(worker, /SELECT status,actor_role,note,event_key,created_at FROM diagnostic_status_history/);
  assert.ok(worker.includes('String(e.event_key||"").startsWith("centre_visit:"+g.id+":")'));
});

test('Centre Visit updates require Admin payment confirmation and atomic expected-state transition', () => {
  const route = between(worker, 'if(p==="/api/v1/account/provider/diagnostic-group-status"', 'if(p==="/api/v1/account/provider/diagnostic-status"');
  assert.match(route, /st==="sample_collected"&&group\.cash_payment_status!=="paid"/);
  assert.match(route, /!\["accepted","confirmed"\]\.includes\(group\.request_status\)/);
  assert.match(route, /INSERT INTO diagnostic_status_history[\s\S]*?WHERE NOT EXISTS/);
  assert.match(route, /substr\(event_key,1,length\(\?\)\)=\?/);
  assert.match(route, /results\[0\]\?\.meta\?\.changes>0/);
});

test('Diagnostic Centre lifecycle is visible after Admin confirmation and central payment receipt', () => {
  assert.match(worker, /"diagnostic_admin_"\+st/);
  assert.match(worker, /"Service Confirmed":"Service Accepted"/);
  assert.match(worker, /"payment_received:"\+receiptNumber/);
  assert.match(worker, /"Payment Received"/);
});
test('Diagnostic Centre provider identity resolution matches dashboard account lookup', () => {
  const route = between(worker, 'if(p==="/api/v1/account/provider/diagnostic-group-status"', 'if(p==="/api/v1/account/provider/diagnostic-status"');
  assert.match(route, /user_id=\? OR lower\(email\)=lower\(\?\)/);
  assert.match(route, /ORDER BY CASE WHEN user_id=\? THEN 0 ELSE 1 END/);
});

test('Centre Visit-only orders use group progress rather than a duplicate parent progress control', () => {
  assert.match(laboratory, /if\(visitGroups\.length&&!homeGroup\)next=null/);
  assert.match(laboratory, /allGroupsReady=fulfilmentGroups\.length\?fulfilmentGroups\.every/);
  assert.match(laboratory, /allGroupsReady&&o\.request_status!==\'completed\'/);
  assert.match(laboratory, /Every fulfilment group is Report Ready/);
});

test('Admin can request completion, but the Worker remains the authoritative readiness gate', () => {
  assert.match(admin, /diagnostic&&allGroupsReady\?\['completed'\]:\[\]/);
  assert.match(worker, /if\(st==="completed"&&current\.care_type==="diagnostic"\)/);
});

test('Service Not Completed records independently repeatable, group-scoped exception events', () => {
  const route = between(worker, 'if(p==="/api/v1/account/provider/service-not-completed"', 'if(p==="/api/v1/admin/diagnostic-exceptions/resolve"');
  assert.match(route, /if\(!groupId\)/);
  assert.match(route, /WHERE id=\? AND request_ref=\? AND provider_id=\?/);
  assert.match(route, /"service_not_completed:"\+groupId\+":"\+crypto\.randomUUID\(\)/);
  assert.match(route, /groupId:group\?\.id\|\|null/);
  assert.match(route, /INSERT INTO audit_logs/);
});

test('one fulfilment group can complete without waiting for another group', () => {
  const route = between(worker, 'if(p==="/api/v1/diagnostic-fulfilment-group/complete"', 'if(p==="/api/v1/account/provider/diagnostic-complete"');
  assert.match(route, /WHERE bg\.id=\? AND bg\.request_ref=\?/);
  assert.match(route, /readyStatus!=="report_ready"/);
  assert.match(route, /fulfilment_group:"\+groupId\+":completed"/);
  assert.doesNotMatch(route, /diagnosticFulfilmentGroupsReady/);
  assert.match(laboratory, /data-diagnostic-group-complete/);
  assert.match(admin, /data-admin-group-complete/);
});

test('refund lifecycle keeps initiation history but reflects the latest completed state', () => {
  assert.match(app, /const completedRefundIds=new Set\(lifecycle\.filter\(e=>String\(e\.event_key\|\|''\)\.startsWith\('refund_completed:'\)\)/);
  assert.match(app, /refundCompleted=key\.startsWith\('refund_completed:'\)\|\|completedRefundIds\.has\(refundId\)/);
  assert.match(app, /refund\?\(refundCompleted\?'Completed':'Pending'\)/);
  assert.match(app, /refundCompleted\?'Refund completed':'Awaiting Admin completion'/);
  assert.match(app, /const normalizeJourneyLabel=value=>String\\(value\\|\\|''\\)\.toLowerCase\(\)\.replace\(\/\[\^a-z0-9\]\+\/g,' '\)\.trim\(\)/);
});
test('refund events remain scoped to their fulfilment group and booking-level refunds are not assigned to a group', () => {
  const track = between(worker, 'if(p==="/api/v1/track"', 'if(p==="/api/v1/account/provider/document"');
  const account = between(worker, 'if(p==="/api/v1/account/requests"', 'if(p==="/api/v1/account/receipts"');
  assert.match(track, /data\.scopeRef===g\.id\|\|data\.groupId===g\.id/);
  assert.match(account, /data\.scopeRef===group\.id\|\|data\.groupId===group\.id/);
  assert.match(worker, /scope_type,scope_ref FROM service_refunds/);
});
