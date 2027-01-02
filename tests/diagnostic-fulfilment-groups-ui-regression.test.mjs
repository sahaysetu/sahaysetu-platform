import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const admin = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../recovery/migrations/0058_diagnostic_booking_fulfilment_groups.sql', import.meta.url), 'utf8');

test('patient cart offers only the fulfilment methods supported by each selected test', () => {
  assert.match(app, /data-cart-fulfilment/);
  assert.match(app, /x\.home\?'<option value="home"/);
  assert.match(app, /x\.visit\?'<option value="visit"/);
  assert.match(app, /selectedMethod/);
});

test('patient checkout groups tests automatically and schedules each familiar service type independently', () => {
  assert.match(app, /Home collection/);
  assert.match(app, /Visit diagnostic centre/);
  assert.match(app, /data-group-date/);
  assert.match(app, /data-group-time/);
  assert.match(app, /data-group-branch/);
  assert.match(app, /data-group-address/);
  assert.match(app, /function collectDiagnosticCheckoutGroups\(/);
  assert.match(app, /id='checkoutAuthMode'/);
  assert.match(app, /setDiagnosticCheckoutPanel\(login,true,'block'\)/);
  assert.match(app, /setDiagnosticCheckoutPanel\(register,false,'block'\)/);
  assert.match(app, /groupSchedules\[method\]/);
  assert.match(app, /pendingSchedule\.date/);
  assert.match(app, /pendingSchedule\.time/);
  assert.match(app, /String\(branchIds\[0\]\)!==String\(branch\.value\)/);
  assert.match(app, /String\(state\.branchId\)!==String\(branch\.value\)/);
  assert.match(app, /diagnosticCheckoutReviewSnapshot=\{cart:diagnosticCart\.map\(x=>\(\{\.\.\.x\}\)\),groups:collected\.groups/);
  assert.match(app, /b\.groups=Array\.isArray\(snapshot\?\.groups\)/);
  assert.match(app, /await validateDiagnosticGroupSchedules\(\)/);
  assert.match(app, /One booking reference/);
});

test('Admin request list displays both Home Collection and Centre Visit group details', () => {
  for (const field of ['home_collection_tests','home_collection_date','home_collection_time','home_collection_address','centre_visit_tests','centre_visit_date','centre_visit_time']) {
    assert.ok(admin.includes(field), field);
  }
});

test('booking migration stores at most one group per fulfilment method and attaches each service item', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_service_booking_groups/);
  assert.match(migration, /UNIQUE\(request_ref,fulfilment_method\)/);
  assert.match(migration, /CHECK\(fulfilment_method IN \('visit','home'\)\)/);
  assert.match(migration, /ADD COLUMN booking_group_id TEXT/);
  assert.match(migration, /collection_address/);
});

test('restoring a signed-in patient account cart preserves each locally selected fulfilment method', () => {
  assert.match(app, /function applyServerDiagnosticCart\(data,kind='test'\)\{const previousSelections=new Map\(diagnosticCart\.filter\(x=>x&&x\.kind==='service'\)\.map\(x=>\[String\(x\.serviceId\|\|x\.id\),x\.selectedMethod\]\)\)/);
  assert.match(app, /const id=String\(x\.serviceId\|\|x\.id\),home=!!x\.supportsHomeCollection,visit=!!x\.supportsCentreVisit,previous=previousSelections\.get\(id\),selectedMethod=/);
  assert.match(app, /\(previous==='home'&&home\)\|\|\(previous==='visit'&&visit\)/);
  assert.match(app, /selectedMethod,kind:'service'/);
  assert.match(app, /diagnosticCart\.filter\(x=>\(x\.selectedMethod\|\|\(!x\.visit\?'home':'visit'\)\)===method\)/);
});

test('diagnostic checkout uses the available modal width and places fulfilment groups side by side on wide screens', () => {
  assert.match(app, /setDiagnosticCheckoutPanel\(\$\('#requestForm'\),true,'flex'\)/);
  assert.match(app, /setDiagnosticCheckoutPanel\(form,true,'flex'\)/);
  assert.match(app, /diagnosticCheckoutShell\.style\.width='min\(1100px,calc\(100vw - 32px\)\)'/);
  assert.match(app, /host\.dataset\.groupCount=String\(groups\.length\)/);
  assert.match(admin, /Diagnostic Centre/);
  const styles = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(styles, /#requestForm\.diagnostic-checkout-form>#diagnosticGroupSchedulers\{display:grid!important;grid-template-columns:minmax\(0,1fr\)!important/);
  assert.match(styles, /@media\(min-width:820px\)[\s\S]*data-group-count="2"[\s\S]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(styles, /@media\(max-width:640px\)[\s\S]*#requestForm\.diagnostic-checkout-form>#diagnosticGroupSchedulers/);
});

test('Home Collection checkout captures address and six-digit PIN in separate validated fields', () => {
  assert.match(app, /Collection address<textarea data-group-address="home"/);
  assert.match(app, /6-digit PIN code<input type="text" data-group-pin="home"/);
  assert.match(app, /pattern="\[0-9\]\{6\}"/);
  assert.ok(app.includes("pinValue=String(pin?.value||'').replace(/\\D/g,'' )") || app.includes("pinValue=String(pin?.value||'').replace(/\\D/g,'')"));
  assert.match(app, /collectionAddress:method==='home'\?addressValue\+', PIN '\+pinValue/);
  assert.match(app, /pendingSchedule\.pin/);
  assert.match(app, /Enter exactly 6 digits/);
});

test('patient booking account renders one booking with separate Home Collection and Centre Visit operations', () => {
  const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  assert.match(worker, /fulfilment_groups:\[\]/);
  assert.match(worker, /WHERE bg\.request_ref=\? ORDER BY CASE bg\.fulfilment_method WHEN 'home' THEN 0 ELSE 1 END/);
  assert.match(worker, /booking_group_id FROM diagnostic_order_service_items/);
  assert.match(worker, /_sourceIndex:\(history\.results\|\|\[\]\)\.findIndex/);
  assert.match(app, /_sourceIndex:Number\.isInteger\(h\._sourceIndex\)\?h\._sourceIndex:index/);
  assert.match(worker, /collection_agent_name FROM service_requests/);
  const accountRoute = worker.slice(worker.indexOf('if(p==="/api/v1/account/requests"'), worker.indexOf('if(p==="/api/v1/account/applications"'));
  assert.doesNotMatch(accountRoute, /LEFT JOIN diagnostic_service_booking_groups bg ON bg\.request_ref=sr\.reference/);
  assert.match(app, /function diagnosticFulfilmentGroupsMarkup\(r\)/);
  assert.match(app, /No Collection Agent is assigned/);
  assert.match(app, /This order goes directly to/);
  assert.match(app, /diagnosticHistoryMarkup\(g\.tracking_history\|\|\[\],r\.reference,diagnosticCentreName\(r\),method,r\.status,r\.receipt\?\.paidAt\|\|'',g\.service_journey\|\|\[\],g\.operational_status\|\|'')/);
  assert.match(app, /const diagnosticCentreVisitStages=\[/);
  assert.match(app, /const baseStages=isVisit\?diagnosticCentreVisitStages:diagnosticJourneyStages/);
});

test('patient service names are rendered as text instead of JavaScript object coercion', () => {
  assert.match(app, /tests\.map\(x=>typeof x==='string'\?/);
  assert.doesNotMatch(app, /r\.tests\.join\(', '\)/);
});

test('Centre Visit operations are routed to the laboratory independently of Home Collection', () => {
  const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  const labRoute = worker.slice(worker.indexOf('if(p==="/api/v1/account/provider/diagnostic-group-status"'), worker.indexOf('if(p==="/api/v1/account/provider/diagnostic-status"'));
  assert.match(labRoute, /group\.fulfilment_method!==\"visit\"/);
  assert.match(labRoute, /centre_visit:\"\+groupId\+\":\"\+st/);
  assert.match(labRoute, /actor_role,note,event_key\) SELECT/);
  assert.match(worker, /order\.fulfilment_groups=/);
  assert.match(worker, /if\(p===\"\/api\/v1\/track\"&&m===\"POST\"\)/);
  assert.match(worker, /r\.fulfilment_groups=\(groups\.results\|\|\[\]\)\.map/);
  assert.match(app, /item\.fulfilment_groups\?\.length/);
  assert.match(app, /This order goes directly to/);
  assert.match(worker, /group\.tracking_history=order\.tracking_history\.filter/);
  assert.match(app, /diagnosticHistoryMarkup\(g\.tracking_history\|\|\[\]/);
  const lab = readFileSync(new URL('../public/laboratory-dashboard.js', import.meta.url), 'utf8');
  assert.match(lab, /const visitMarkup=visitGroups\.map/);
  assert.match(lab, /data-centre-visit-status/);
  assert.match(lab, /\/api\/v1\/account\/provider\/diagnostic-group-status/);
  assert.match(lab, /homeGroup\?\.items\|\|o\.items\|\|\[\]/);
});

test('patient summary does not show a booking-wide collection status for mixed fulfilment', () => {
  assert.doesNotMatch(app, /diagnostic-live-status/);
  assert.match(app, /No Collection Agent is assigned/);
});

  assert.match(app, /const stages=paymentReceivedAt/);
test('patient and public tracking journeys use the same group lifecycle projection', () => {
  const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  const accountRoute = worker.slice(worker.indexOf('if(p==="\/api\/v1\/account\/requests"'), worker.indexOf('if(p==="\/api\/v1\/account\/receipts"'));
  assert.match(accountRoute, /SELECT event_key,journey_label,note,event_data_json,created_at FROM service_lifecycle_events/);
  assert.match(accountRoute, /const \[legacyItems,genericItems,history,groups,journey\]=await Promise\.all/);
  assert.match(accountRoute, /item\.service_journey=journey\.results\|\|\[\];for\(const group of groups\.results\|\|\[\]\)/);
  assert.match(accountRoute, /data\.scopeRef===group\.id\|\|data\.groupId===group\.id/);
  assert.match(accountRoute, /SELECT id,request_ref,status,actor_role,note,event_key,created_at FROM diagnostic_status_history/);
  assert.match(accountRoute, /details:e\.note\|\|""/);
  const publicTrack = worker.slice(worker.indexOf('if(p==="\/api\/v1\/track"'), worker.indexOf('if(p==="\/api\/v1\/account\/provider\/document"'));
  assert.doesNotMatch(publicTrack, /bg\.collection_address/);
  assert.match(publicTrack, /clarification_question/);
  assert.match(publicTrack, /latest_notification_message/);
  assert.match(publicTrack, /_sourceIndex:\(history\.results\|\|\[\]\)\.findIndex/);
  assert.match(publicTrack, /data\.scopeRef===g\.id\|\|data\.groupId===g\.id/);
  assert.match(app, /r\.receipt\?\.paidAt\|\|''/);
  assert.match(app, /html\+=diagnosticFulfilmentGroupsMarkup\(item\)/);
  assert.match(app, /function diagnosticFulfilmentGroupsMarkup\(r\)/);
});

test('diagnostic journey status history includes stable event identity and never assigns unscoped booking events to Home Collection', () => {
  const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  assert.match(worker, /SELECT id,request_ref,status,actor_role,note,event_key,created_at FROM diagnostic_status_history/);
  assert.match(worker, /String\(e\.event_key\|\|\"\"\)\.startsWith\(\"home_collection:\"\+group\.id\+\":\"\)\|\|String\(e\.event_key\|\|\"\"\)\.startsWith\(\"home:\"\+group\.id\+\":\"\)/);
  assert.doesNotMatch(worker, /:!String\(e\.event_key\|\|\"\"\)\.startsWith\(\"centre_visit:\"\)/);
});
test('diagnostic journey renderer reconciles terminal group states and removes duplicate lifecycle milestone rows', () => {
  assert.match(app, /const cancelled=String\(groupStatus\|\|''\)\.toLowerCase\(\)==='cancelled'/);
  assert.match(app, /const groupCompleted=String\(groupStatus\|\|''\)\.toLowerCase\(\)==='completed'/);
  assert.match(app, /if\(stageLabels\.has\(label\)\)return false/);
  assert.match(app, /g\.service_journey\|\|\[\],g\.operational_status\|\|''/);
  assert.match(app, /g\.collection_agent_name\|\|'Assignment being arranged'/);
});
