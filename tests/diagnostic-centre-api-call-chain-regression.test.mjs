import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const worker = read('src/worker.js');
const app = read('public/app.js');
const laboratoryApp = read('public/laboratory-dashboard.js');
const html = read('public/index.html');
const adminCentre = read('public/admin-centre.js');

function between(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, 'missing start marker: ' + startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, 'missing end marker: ' + endMarker);
  return source.slice(start, end);
}

test('patient centre discovery and catalogue callers use the generic Diagnostic Centre platform', () => {
  assert.match(app, /api\('\/api\/v1\/diagnostic-services\/search\?q='/);
  assert.doesNotMatch(app, /api\('\/api\/v1\/labs\?/);
  assert.doesNotMatch(app, /api\('\/api\/v1\/diagnostic-tests\/search/);
  assert.match(app, /renderDiagnosticCentreCards/);
  assert.match(app, /renderGenericServiceCard/);
  const route = between(worker, 'if(p==="/api/v1/diagnostic-services/search"&&m==="GET")', 'if(p==="/api/v1/diagnostic-services/availability"');
  assert.match(route, /provider_type='laboratory'/);
  assert.match(route, /s\.publication_status='published'/);
  assert.ok(route.includes("s.branch_id IS NOT NULL"));
  assert.ok(route.includes("b.verification_status='verified' AND b.is_active=1"));
  assert.ok(route.includes('centre_visit_available'));
  assert.ok(route.includes('home_collection_available'));
  assert.ok(route.includes('b.operating_days branch_operating_days'));
  assert.ok(route.includes('b.operating_days branch_operating_days'));
  assert.ok(route.includes('b.opening_time branch_opening_time'));
  assert.ok(route.includes('b.opening_time branch_opening_time'));
});
test('diagnostic cart renderer updates the actual drawer even when the optional inline cart host is absent', () => {
  const render = between(app, 'function renderDiagnosticCart(){', 'let diagnosticCheckoutDialog=');
  assert.ok(render.includes("const drawerContent=$('#drawerCartContent')"));
  assert.ok(render.includes('if(drawerContent)drawerContent.innerHTML=contents'));
  assert.ok(!render.includes('if(!el)return'));
  assert.ok(render.includes('if(el)el.innerHTML='));
});

test('patient cart never replaces its local items with an incomplete server save response', () => {
  const sync = between(app, 'function syncDiagnosticCartToAccount(){', 'async function restorePatientDiagnosticCart(){');
  assert.ok(sync.includes('requestedIds=items.map'));
  assert.ok(sync.includes('persistedExactly=data.ok===true'));
  assert.ok(sync.includes('returnedIds.length===requestedIds.length'));
  assert.ok(sync.includes('The Diagnostic Centre did not confirm every cart item'));
  assert.ok(sync.includes('if(diagnosticCartRevision===revisionAtRequest)applyServerDiagnosticCart'));
});
test('generic patient cart and booking use one centre with independently retained group branches', () => {
  assert.match(app, /api\('\/api\/v1\/account\/diagnostic-service-cart/);
  assert.match(app, /api\(generic\?'\/api\/v1\/diagnostic-services\/book'/);
  const cart = between(worker, 'if(p==="/api/v1/account/diagnostic-service-cart"', 'if(p==="/api/v1/account/diagnostic-cart"');
  assert.match(cart, /branchByService=new Map/);
  assert.match(cart, /The selected service or its Diagnostic Centre branch is no longer available/);
  assert.match(cart, /diagnostic_cart_service_items/);
  assert.match(cart, /s\.provider_id=\?/);
});
test('diagnostic checkout caller sends the selected centre and confirmed patient/price fields to the legacy booking route', () => {
  const submit = between(app, 'async function submitDiagnosticBooking()', 'function continueDiagnosticCheckout()');
  assert.match(submit, /b\.providerId=snapshot\?\.lab\|\|b\.providerId/);
  assert.match(submit, /b\.groups=Array\.isArray\(snapshot\?\.groups\)/);
  assert.match(submit, /snapshot\?\.groups/);
  assert.match(submit, /b\.confirmedFinalPricePaise=quote\.final/);
  assert.match(submit, /b\.idempotencyKey=getBookingIdempotencyKey/);
  assert.match(submit, /api\(generic\?'\/api\/v1\/diagnostic-services\/book':'\/api\/v1\/requests'/);
  assert.match(submit, /b\.groups=Array\.isArray\(snapshot\?\.groups\)/);
  assert.match(submit, /snapshot\?\.groups/);
  assert.match(html, /name="patientAge"/);
  assert.match(html, /name="patientSex"/);
  const booking = between(worker, 'if(p==="/api/v1/requests"&&m==="POST")', 'if(p==="/api/v1/track"&&m==="POST")');
  assert.match(booking, /const expected=care==='diagnostic'\?'laboratory':'doctor'/);
  assert.match(booking, /FROM lab_tests WHERE id IN \("\+placeholders\+"\) AND lab_id=\?/);
  assert.match(booking, /confirmedPrice!==finalPrice/);
  assert.match(booking, /idempotencyKey/);
});

test('diagnostic date/time caller matches the centre-scoped availability route and bounded date range', () => {
  const caller = between(app, 'async function refreshSlots()', 'careSelect.addEventListener');
  assert.match(caller, /\/api\/v1\/labs\/'\+encodeURIComponent\(provider\)\+'\/diagnostic-availability\?method=/);
  assert.match(caller, /diagnosticToday\(\)/);
  assert.match(caller, /diagnosticRangeEnd\(\)/);
  assert.match(caller, /diagnosticAvailabilityDays=d\.days\|\|\[\]/);
  const route = between(worker, 'const diagnosticLabMatch=p.match', 'if(p.startsWith("/api/v1/admin/")');
  assert.match(route, /provider_type='laboratory'/);
  assert.match(route, /verification_status='verified' AND is_active=1/);
  assert.match(route, /diagnostic_schedule_publications/);
  assert.match(route, /diagnostic_schedule_sessions/);
  assert.match(route, /diagnostic_schedule_date_exceptions/);
  assert.match(route, /span>45/);
});

test('centre workspace reads only the signed-in laboratory provider and its own Diagnostic Centre Platform records', () => {
  assert.match(laboratoryApp, /api\('\/api\/v1\/account\/provider'\)/);
  assert.match(laboratoryApp, /api\('\/api\/v1\/account\/provider\/diagnostic-centre-workspace'\)/);
  assert.doesNotMatch(laboratoryApp, /api\('\/api\/v1\/account\/provider\/diagnostic-schedule'\)/);
  const workspace = between(worker, 'if(p==="/api/v1/account/provider/diagnostic-centre-workspace"', 'if(p==="/api/v1/account/provider/diagnostic-schedule"');
  assert.match(workspace, /user\.role!=="laboratory"/);
  assert.match(workspace, /providers WHERE user_id=\? AND provider_type='laboratory'/);
  assert.match(workspace, /diagnostic_centre_branches WHERE provider_id=\?/);
  assert.match(workspace, /diagnostic_centre_services s[\s\S]*?WHERE s\.provider_id=\?/);
  assert.match(workspace, /diagnostic_centre_equipment[\s\S]*?WHERE e\.provider_id=\?/);
  const orders = between(worker, 'if(p==="/api/v1/account/provider"&&m==="GET")', 'if(p==="/api/v1/lab-packages"&&m==="GET")');
  assert.match(orders, /providers WHERE user_id=\?/);
  assert.match(orders, /WHERE d\.lab_id=\?/);
  assert.match(orders, /r\.patient_age,r\.patient_sex/);
});

test('Admin centre UI calls the legacy catalogue and schedule endpoints with Super Admin-only publication controls', () => {
  assert.match(adminCentre, /role!=='super_admin'/);
  assert.match(adminCentre, /api\('\/api\/v1\/admin\/diagnostic-schedules\/publish'/);
  assert.match(adminCentre, /api\('\/api\/v1\/admin\/lab-tests'/);
  assert.match(adminCentre, /api\('\/api\/v1\/admin\/lab-packages'/);
  const publish = between(worker, 'if(p==="/api/v1/admin/diagnostic-schedules/publish"&&m==="POST")', 'if(p==="/api/v1/admin/lab-tests"&&m==="GET")');
  assert.match(publish, /requireAdmin\(true\)/);
  assert.match(publish, /provider_type='laboratory' AND verification_status='verified' AND is_active=1/);
  assert.match(publish, /\["visit","home"\]\.every/);
  const createTest = between(worker, 'if(p==="/api/v1/admin/lab-tests"&&m==="POST")', 'if(p==="/api/v1/admin/lab-packages"&&m==="POST")');
  assert.match(createTest, /actor\.role!=="super_admin"/);
  const createPackage = between(worker, 'if(p==="/api/v1/admin/lab-packages"&&m==="POST")', 'if(p==="/api/v1/admin/privacy-requests"');
  assert.match(createPackage, /actor\.role!=="super_admin"/);
  assert.match(createPackage, /SELECT id FROM lab_tests WHERE id=\? AND lab_id=\? AND is_active=1/);
});

test('Collection Agent UI caller and Worker both restrict dashboard data to that assigned agent and home collections', () => {
  assert.match(app, /api\('\/api\/v1\/agent\/dashboard'/);
  const dashboard = between(worker, 'if(p==="/api/v1/agent/dashboard"&&m==="GET")', 'if(p==="/api/v1/agent/job/update"&&m==="POST")');
  assert.match(dashboard, /a\.role!=="collection_agent"/);
  assert.match(dashboard, /j\.agent_staff_id=\?/);
  assert.match(dashboard, /d\.collection_address/);
  assert.match(dashboard, /sr\.patient_age/);
  const update = between(worker, 'if(p==="/api/v1/agent/job/update"&&m==="POST")', 'if(p==="/api/v1/account/provider/service-not-completed"');
  assert.match(update, /d\.collection_method='home'/);
  assert.match(update, /j\.agent_staff_id=\?/);
  assert.match(update, /job\.assignment_response!=="accepted"/);
});

test('public tracking caller and Worker require both booking reference and patient phone while returning centre identity', () => {
  assert.match(app, /api\('\/api\/v1\/track',\{method:'POST',body:JSON\.stringify\(b\)\}\)/);
  assert.match(app, /diagnosticCentreName\(item\)/);
  const track = between(worker, 'if(p==="/api/v1/track"&&m==="POST")', 'if(p==="/api/v1/account/provider/document"');
  assert.match(track, /p\.name diagnostic_lab_name/);
  assert.match(track, /WHERE sr\.reference=\? AND sr\.patient_phone=\?/);
  assert.match(track, /r\.tests=\[pkg\.package_name\]/);
});

test('legacy centre identity and database/API names remain present during the compatibility phase', () => {
  assert.match(worker, /provider_type='laboratory'/);
  assert.match(worker, /lab_id/);
  assert.match(worker, /lab_test_id/);
  assert.match(worker, /package_id/);
  assert.match(worker, /\/api\/v1\/labs/);
});


test('canonical Diagnostic Centre identity is additive and preserves legacy identifiers', () => {
  assert.match(worker, /const withDiagnosticCentreIdentity=row=>/);
  assert.match(worker, /const id=row\.lab_id\?\?row\.provider_id\?\?row\.diagnostic_centre_id\?\?row\.id\?\?null,name=row\.lab_name\?\?row\.diagnostic_lab_name\?\?row\.diagnostic_centre_name\?\?row\.name\?\?null/);
  assert.match(worker, /diagnostic_centre_id:id,diagnostic_centre_name:name,diagnostic_centre:\{id,name,type:"diagnostic_centre"\}/);
  assert.match(worker, /provider_type='laboratory'/);
  assert.match(worker, /user\.role!=="laboratory"/);
  assert.match(worker, /lab_id/);
  assert.match(worker, /lab_test_id/);
  assert.match(worker, /package_id/);
});

test('patient discovery and comparison return canonical centre fields alongside legacy lab fields', () => {
  const discovery = between(worker, 'if(p==="/api/v1/labs"&&m==="GET")', 'if(p==="/api/v1/diagnostic-tests/search"');
  assert.match(discovery, /items:\(r\.results\|\|\[\]\)\.map\(withDiagnosticCentreIdentity\)/);
  const comparison = between(worker, 'if(p==="/api/v1/diagnostic-tests/search"&&m==="GET")', 'const labTestsMatch=p.match');
  assert.match(comparison, /p\.id lab_id,p\.name lab_name/);
  assert.match(comparison, /map\(x=>\(\{\.\.\.withDiagnosticCentreIdentity\(x\)/);
});

test('patient tracking, provider workspace and agent dashboard expose canonical centre identity', () => {
  const tracking = between(worker, 'if(p==="/api/v1/track"&&m==="POST")', 'if(p==="/api/v1/account/provider/document"');
  assert.match(tracking, /Object\.assign\(r,withDiagnosticCentreIdentity\(r\)\)/);
  assert.match(tracking, /p\.name diagnostic_lab_name/);
  const provider = between(worker, 'if(p==="/api/v1/account/provider"&&m==="GET")', 'if(p==="/api/v1/lab-packages"');
  assert.match(provider, /provider=withDiagnosticCentreIdentity\(provider\)/);
  assert.match(provider, /Object\.assign\(order,withDiagnosticCentreIdentity\(\{lab_id:provider\.id,lab_name:provider\.name\}\)\)/);
  const agent = between(worker, 'if(p==="/api/v1/agent/dashboard"&&m==="GET")', 'if(p==="/api/v1/agent/job/update"&&m==="POST")');
  assert.match(agent, /d\.lab_id,p\.name lab_name/);
  assert.match(agent, /Object\.assign\(item,withDiagnosticCentreIdentity\(item\)\)/);
});


test('Admin diagnostic requests, cash, collection jobs and catalogues expose canonical centre identity', () => {
  assert.match(worker, /labs:labs\.map\(withDiagnosticCentreIdentity\),offers:offers\.map\(withDiagnosticCentreIdentity\)/);
  assert.match(worker, /SELECT d\.request_ref,d\.lab_id,sr\.patient_name,sr\.patient_phone/);
  assert.match(worker, /for\(const item of items\)\{Object\.assign\(item,withDiagnosticCentreIdentity\(item\)\);item\.tracking_history=byRef\.get\(item\.request_ref\)\|\|\[\]\}/);
  assert.match(worker, /d\.lab_id,p\.name lab_name/);
  assert.match(worker, /home_collection_address/);
  const adminRequests = between(worker, 'if(p==="/api/v1/admin/requests"&&m==="GET")', 'if(p==="/api/v1/admin/requests/status"&&m==="POST")');
  assert.match(adminRequests, /home_collection_branch_id/);
  assert.match(adminRequests, /centre_visit_branch_id/);
  assert.match(worker, /p\.name lab_name FROM lab_tests t JOIN providers p ON p\.id=t\.lab_id ORDER BY p\.name,t\.test_name LIMIT 500\"\)\.all\(\);return json\(\{items:\(r\.results\|\|\[\]\)\.map\(withDiagnosticCentreIdentity\)\}\)/);
  assert.match(worker, /p\.name lab_name FROM lab_packages x JOIN providers p ON p\.id=x\.lab_id ORDER BY p\.name,x\.package_name LIMIT 300\"\)\.all\(\);return json\(\{items:\(r\.results\|\|\[\]\)\.map\(withDiagnosticCentreIdentity\)\}\)/);
  assert.match(worker, /p\.name lab_name,p\.phone lab_phone/);
  assert.match(worker, /Object\.assign\(item,withDiagnosticCentreIdentity\(item\)\);const h=/);
});


test('centre-specific test and package catalogue endpoints include canonical centre identity', () => {
  const testsRoute = between(worker, 'const labTestsMatch=p.match', 'if(p==="/api/v1/applications"');
  assert.match(testsRoute, /t\.lab_id,p\.name lab_name/);
  assert.match(testsRoute, /map\(withDiagnosticCentreIdentity\)/);
  const packagesRoute = between(worker, 'if(p==="/api/v1/lab-packages"&&m==="GET")', 'if(p==="/api/v1/doctors/availability"');
  assert.match(packagesRoute, /x\.lab_id,p\.name lab_name/);
  assert.match(packagesRoute, /withDiagnosticCentreIdentity\(x\)/);
});

test('patient and agent screens prefer canonical centre names and retain legacy fallbacks', () => {
  assert.match(app, /const diagnosticCentreName=x=>String\(x\?\.diagnostic_centre_name\|\|x\?\.diagnostic_centre\?\.name\|\|x\?\.diagnostic_lab_name\|\|x\?\.lab_name\|\|x\?\.labName/);
  assert.match(app, /Diagnostic Centre:<\/strong>/);
  assert.ok(app.includes("diagnosticHistoryMarkup(g.tracking_history||[],r.reference,diagnosticCentreName(r),method,r.status,r.receipt?.paidAt||'',g.service_journey||[],g.operational_status||'')"));
  assert.match(app, /diagnosticCentreName\(j\)/);
  assert.match(app, /<small>Diagnostic Centre<\/small>/);
});

test('Admin dashboard uses canonical centre names with legacy lab_name fallback', () => {
  assert.match(adminCentre, /const diagnosticCentreName=x=>String\(x\?\.diagnostic_centre_name\|\|x\?\.diagnostic_centre\?\.name\|\|x\?\.lab_name/);
  assert.match(adminCentre, /\['Diagnostic Centre','diagnostic_centre_name',\(v,x\)=>v\|\|x\.lab_name\|\|'—'\]/);
  assert.match(adminCentre, /Diagnostic Centre profile/);
});


test('Admin collection job table displays Diagnostic Centre identity with legacy fallback', () => {
  assert.match(adminCentre, /\['Diagnostic Centre','diagnostic_centre_name',\(v,x\)=>v\|\|x\.lab_name\|\|'—'\],\['Scheduled','scheduled_date'\]/);
});


test('Admin collection journey card renders canonical centre name instead of legacy lab-only text', () => {
  assert.match(app, /<p>Diagnostic Centre: <b>\$\{esc\(diagnosticCentreName\(r\)\|\|'Centre not linked'\)\}<\/b>/);
});
