import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

function between(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, 'missing start marker: ' + startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, 'missing end marker: ' + endMarker);
  return source.slice(start, end);
}

test('generic diagnostic service names appear in patient tracking and account request history', () => {
  assert.match(worker, /diagnostic_order_service_items WHERE request_ref=\?/);
  assert.match(worker, /r\.tests=\[\.\.\.\(r\.tests\|\|\[\]\),\.\.\.\(genericItems\.results\|\|\[\]\)/);
  assert.match(worker, /item\.tests=\[\.\.\.\(legacyItems\.results\|\|\[\]\)/);
});

test('generic order item names are exposed to Diagnostic Centre, Admin and Agent workspaces', () => {
  assert.match(worker, /order\.items=\[\.\.\.order\.items,\.\.\.\(genericItems\.results\|\|\[\]\)\]/);
  assert.match(worker, /group_concat\(g\.service_name_snapshot, ', '\) FROM diagnostic_order_service_items g/);
  assert.match(worker, /patient_age/);
  assert.match(worker, /diagnostic_centre_name/);
});

test('patient Diagnostic Centre discovery, featured cards and Search Tests use only generic centre services', () => {
  assert.ok(app.includes("api('/api/v1/diagnostic-services/search?q="));
  assert.ok(!app.includes("api('/api/v1/diagnostic-tests/search"));
  assert.ok(!app.includes("api('/api/v1/labs?"));
  assert.ok(app.includes('renderDiagnosticCentreCards'));
  assert.ok(app.includes('renderGenericServiceCard'));
  assert.ok(app.includes('data-service-add'));
});
test('generic service cart uses one centre and submits through generic availability and booking APIs', () => {
  assert.match(app, /api\('\/api\/v1\/account\/diagnostic-service-cart/);
  assert.match(app, /api\('\/api\/v1\/diagnostic-services\/availability/);
  assert.match(app, /api\(generic\?'\/api\/v1\/diagnostic-services\/book'/);
  assert.match(app, /isGenericDiagnosticCart/);
});

test('diagnostic checkout submits the immutable cart, price and validated fulfilment groups shown on review', () => {
  assert.match(app, /let diagnosticCheckoutReviewSnapshot=null/);
  assert.match(app, /function collectDiagnosticCheckoutGroups\(/);
  assert.match(app, /diagnosticCheckoutReviewSnapshot=\{cart:diagnosticCart\.map\(x=>\(\{\.\.\.x\}\)\),groups:collected\.groups/);
  assert.match(app, /bookingPriceEstimateFromSnapshot\(diagnosticCheckoutReviewSnapshot\)/);
  assert.match(app, /snapshot=diagnosticCheckoutReviewSnapshot,quote=bookingPriceEstimateFromSnapshot\(snapshot\)/);
  assert.match(app, /b\.groups=Array\.isArray\(snapshot\?\.groups\)/);
  assert.match(app, /await validateDiagnosticGroupSchedules\(\)/);
  const route = between(worker, 'if(p==="/api/v1/diagnostic-services/book"&&m==="POST")', 'if(p==="/api/v1/requests"&&m==="POST")');
  assert.match(route, /confirmedPrice!==totalPrice-totalDiscount/);
  assert.match(route, /published price for /);
});
test('generic checkout uses a plain time input rather than generated patient-facing slots', () => {
  assert.match(index, /id="genericPreferredTime" name="preferredTimeGeneric" type="time"/);
  assert.match(app, /Common available hours:/);
  assert.match(app, /Choose any time within these ranges/);
});

test('diagnostic review and submission use one validated snapshot of fulfilment groups', () => {
  assert.match(app, /function collectDiagnosticCheckoutGroups\(/);
  assert.match(app, /if\(!collected\.ok\)/);
  assert.match(app, /await validateDiagnosticGroupSchedules\(\)/);
  assert.match(app, /diagnosticCheckoutReviewSnapshot=\{cart:diagnosticCart\.map\(x=>\(\{\.\.\.x\}\)\),groups:collected\.groups/);
  assert.match(app, /diagnosticGroupReviewMarkup\(diagnosticCheckoutReviewSnapshot\?\.groups\|\|\[\]\)/);
  assert.match(app, /b\.groups=Array\.isArray\(snapshot\?\.groups\)/);
  assert.doesNotMatch(app, /b\.groups=\['home','visit'\]\.map\(method=>/);
});
test('generic booking persists patient demographics, centre identity, service snapshots and home collection assignment', () => {
  const route = between(worker, 'if(p==="/api/v1/diagnostic-services/book"&&m==="POST")', 'if(p==="/api/v1/requests"&&m==="POST")');
  assert.ok(route.includes('patient_age,patient_sex'));
  assert.ok(route.includes('patient_age,patient_sex'));
  assert.ok(route.includes('INSERT INTO diagnostic_orders(request_ref,lab_id,collection_method'));
  assert.ok(route.includes('INSERT INTO diagnostic_order_service_items'));
  assert.ok(route.includes('service_name_snapshot'));
  assert.ok(route.includes('INSERT INTO diagnostic_order_service_items'));
  assert.ok(route.includes('booking_group_id'));
  assert.ok(route.includes('diagnostic_service_booking_groups'));
  assert.ok(route.includes('preferred_date,preferred_time'));
  assert.ok(route.includes('if(homeGroup)'));
  assert.ok(route.includes('INSERT INTO collection_jobs'));
  assert.ok(route.includes('diagnostic_service_booking_created'));
});

test('patient account and reference tracking resolve the Diagnostic Centre name and generic service labels', () => {
  const account = between(worker, 'if(p==="/api/v1/account/requests"&&m==="GET")', 'if(p==="/api/v1/account/applications"&&m==="POST")');
  const tracking = between(worker, 'if(p==="/api/v1/track"&&m==="POST")', 'if(p==="/api/v1/account/provider/document"');
  assert.ok(account.includes('p.name diagnostic_lab_name'));
  assert.ok(account.includes('sr.patient_age,sr.patient_sex'));
  assert.ok(account.includes('withDiagnosticCentreIdentity(item)'));
  assert.ok(account.includes('diagnostic_order_service_items'));
  assert.ok(tracking.includes('p.name diagnostic_lab_name'));
  assert.ok(tracking.includes('withDiagnosticCentreIdentity(r)'));
  assert.ok(tracking.includes('diagnostic_order_service_items'));
  assert.ok(app.includes('diagnostic_lab_name'));
});

test('Admin, Diagnostic Centre and Agent data feeds include patient age, sex, centre name and service names', () => {
  const admin = between(worker, 'if(p==="/api/v1/admin/requests"&&m==="GET")', 'if(p==="/api/v1/admin/requests/status"&&m==="POST")');
  const agent = between(worker, 'if(p==="/api/v1/agent/dashboard"&&m==="GET")', 'if(p==="/api/v1/agent/job/update"&&m==="POST")');
  const centre = between(worker, 'if(p==="/api/v1/account/provider"&&m==="GET")', 'if(p==="/api/v1/lab-packages"&&m==="GET")');
  for (const route of [admin, agent, centre]) {
    assert.ok(route.includes('patient_age'));
    assert.ok(route.includes('patient_sex'));
    assert.ok(route.includes('lab_name'));
  }
  assert.ok(admin.includes('diagnostic_order_service_items'));
  assert.ok(agent.includes('diagnostic_order_service_items'));
  assert.ok(!agent.includes('sr.patient_user_id'));
  assert.ok(centre.includes('diagnostic_order_service_items'));
});

test('patient, Admin, Diagnostic Centre and Agent cards render age, sex and Diagnostic Centre identity', () => {
  assert.ok(app.includes('<strong>Age / sex:</strong>'));
  assert.ok(app.includes('diagnosticCentreName(r)'));
  assert.ok(app.includes('Patient age / sex'));
  assert.ok(!app.includes('Patient ID:'));
  assert.ok(app.includes('Diagnostic Centre'));
  const adminUi = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');
  assert.ok(adminUi.includes("['Age','patient_age'"));
  assert.ok(adminUi.includes("['Sex','patient_sex'"));
  assert.ok(adminUi.includes("['Diagnostic Centre','diagnostic_centre_name'"));
});


test('patient discovery carries preparation and screening requirements through cart and requires acknowledgement', () => {
  const search = between(worker, 'if(p==="/api/v1/diagnostic-services/search"&&m==="GET")', 'if(p==="/api/v1/diagnostic-services/availability"');
  assert.match(search, /r\.screening_information/);
  assert.match(search, /r\.acknowledgement_text/);
  assert.match(search, /screening_information:x\.screening_information/);
  assert.match(app, /data-screening=/);
  assert.match(app, /screeningInformation:serviceAdd\.dataset\.screening/);
  assert.match(app, /x\.screeningInformation/);
  assert.match(app, /Read and acknowledge the preparation and screening requirements/);
});

test('patient account restores both Diagnostic Centre service carts and legacy laboratory test carts across devices', () => {
  const sync = between(app, 'function syncDiagnosticCartToAccount()', 'function accountMsg(');
  assert.ok(sync.includes("api('/api/v1/account/diagnostic-service-cart'"));
  assert.ok(sync.includes("api('/api/v1/account/diagnostic-cart'"));
  assert.ok(sync.includes("body:JSON.stringify({providerId,items:items.map"));
  assert.ok(sync.includes("body:JSON.stringify({labId:providerId,testIds})"));
  assert.ok(sync.includes("api('/api/v1/account/diagnostic-service-cart',{headers:accountHeaders()})"));
  assert.ok(sync.includes("api('/api/v1/account/diagnostic-cart',{headers:accountHeaders()})"));
  assert.ok(sync.includes("applyServerDiagnosticCart(generic,'service')"));
  assert.ok(sync.includes("applyServerDiagnosticCart(legacy,'test')"));
  assert.ok(sync.includes("await syncDiagnosticCartToAccount()"));
});

test('patient dashboard renders the restored cart after moving it into the portal workspace', () => {
  const dashboard = between(app, 'function openPatientDashboard()', 'function closePatientDashboard()');
  assert.ok(dashboard.includes('if(cart){patientWorkspaceCartHome='));
  assert.ok(dashboard.includes('renderDiagnosticCart();'));
  assert.ok(app.includes('await restorePatientDiagnosticCart()'));
});

test('patient portal supports compact mobile browsers and installed-app safe areas', () => {
  assert.ok(index.includes('viewport-fit=cover'));
  assert.ok(index.includes('mobile-web-app-capable'));
  const styles = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(styles, /@media\(max-width:650px\)[\s\S]*patient-workspace-shell\{padding-top:env\(safe-area-inset-top\)/);
  assert.match(styles, /@media\(display-mode:standalone\)[\s\S]*patient-workspace-shell/);
  assert.match(styles, /patient-workspace-main\{min-height:0;min-width:0;overflow-x:hidden/);
});

test('patient dashboard creates the missing diagnostic cart host before moving and rendering it', () => {
  const dashboard = between(app, 'function openPatientDashboard()', 'function closePatientDashboard()');
  assert.match(dashboard, /let cart=\$\('#diagnosticCart'\)/);
  assert.match(dashboard, /if\(!cart\)\{cart=document\.createElement\('section'\);cart\.id='diagnosticCart'/);
  assert.match(dashboard, /\$\('#patient-view-diagnostics'\)\.append\(cart\)/);
  assert.match(dashboard, /renderDiagnosticCart\(\);/);
  assert.match(app, /function renderDiagnosticCart\(\)\{const el=\$\('#diagnosticCart'\)/);
});
