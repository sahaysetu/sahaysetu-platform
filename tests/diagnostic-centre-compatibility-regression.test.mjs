import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const worker = read('src/worker.js');
const app = read('public/app.js');

function between(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, 'missing start marker: ' + startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, 'missing end marker: ' + endMarker);
  return source.slice(start, end);
}

test('patient cart persistence rejects mixed-centre local data rather than silently merging centres', () => {
  const cart = between(app, 'function readSavedDiagnosticCart()', 'const savedDiagnosticCart=');
  assert.match(cart, /new Set\(items\.map\(x=>x\.lab\)\)/);
  assert.match(cart, /if\(labs\.length>1\)return \{items:\[\],lab:null\}/);
  assert.match(cart, /saved\.lab&&lab&&saved\.lab!==lab/);
});

test('adding an offer from another centre requires explicit patient confirmation before replacing the cart', () => {
  const handler = between(app, "document.addEventListener('click',e=>{const serviceAdd", "$('#drawerProceed').addEventListener");
  assert.match(handler, /otherCentre=diagnosticCartLab&&diagnosticCartLab!==provider/);
  assert.match(handler, /Your cart contains a different Diagnostic Centre, branch or service type/);
  assert.match(handler, /Your cart contains a different Diagnostic Centre or generic service selection/);
  assert.match(handler, /diagnosticCartLab=provider/);
  assert.match(handler, /diagnosticCartLab=add\.dataset\.lab/);
  assert.match(handler, /persistDiagnosticCart\(\);renderDiagnosticCart\(\)/);
});

test('account cart endpoint is patient-only and validates one centre before writing cart rows', () => {
  const route = between(worker, 'if(p==="/api/v1/account/diagnostic-cart"', 'if(p==="/api/v1/requests"&&m==="POST")');
  assert.match(route, /cartUser\.role!=="patient"/);
  assert.match(route, /const labId=clean\(b\.labId,50\)/);
  assert.match(route, /ids\.length>20/);
  assert.match(route, /A cart can contain up to 20 unique tests from one laboratory/);
  assert.match(route, /t\.lab_id=\?/);
  assert.match(route, /p\.provider_type='laboratory'/);
  assert.match(route, /p\.verification_status='verified' AND p\.is_active=1/);
  assert.match(route, /if\(rows\.length!==ids\.length\)return json\([\s\S]*?,409\)/);
  assert.ok(route.indexOf('if(rows.length!==ids.length)') < route.indexOf('await env.DB.batch(statements)'), 'cart write must happen only after every selected offer passes centre validation');
});

test('server cart read joins every item to the cart centre and verified provider', () => {
  const route = between(worker, 'if(p==="/api/v1/account/diagnostic-cart"', 'if(p==="/api/v1/requests"&&m==="POST")');
  assert.match(route, /JOIN providers p ON p\.id=c\.lab_id AND p\.id=t\.lab_id/);
  assert.match(route, /WHERE c\.user_id=\?/);
  assert.match(route, /p\.verification_status='verified' AND p\.is_active=1/);
  assert.match(route, /labId:items\[0\]\?\.lab\|\|null/);
});

test('generic diagnostic cart preserves each service branch across account sync and restore', () => {
  const route = between(worker, 'if(p==="/api/v1/account/diagnostic-service-cart"', 'if(p==="/api/v1/account/diagnostic-cart"');
  assert.match(route, /cartItems=Array\.isArray\(b\.items\)/);
  assert.match(route, /branchByService=new Map/);
  assert.match(route, /The selected service or its Diagnostic Centre branch is no longer available/);
  assert.match(route, /diagnostic_cart_service_items\(user_id,provider_id,centre_service_id,branch_id\)/);
  assert.match(route, /COALESCE\(ci\.branch_id,s\.branch_id\) branch_id/);
  assert.match(route, /COALESCE\(cb\.name,b\.name\) branch_name/);
  assert.match(app, /items:items\.map\(x=>\(\{serviceId:x\.serviceId\|\|x\.id,branchId:x\.branchId\|\|null\}\)\)/);
  assert.match(app, /let diagnosticCartSyncQueue=Promise\.resolve\(\)/);
  assert.match(app, /diagnosticCartRevision===revisionAtRequest/);
  assert.match(app, /branchId:x\.branch_id\|\|null/);
  assert.match(app, /branchName:x\.branch_name\|\|''/);
  assert.match(app, /data-branch-name="'\+esc\(x\.branch_name\|\|''\)\+'"/);
  assert.match(app, /branchName:serviceAdd\.dataset\.branchName\|\|''/);
  assert.match(app, /centreName:add\.dataset\.centreName\|\|''/);
  assert.match(app, /Selected Diagnostic Centre/);
});

test('generic diagnostic search returns only published offers at verified branches with supported fulfilment methods', () => {
  const route = between(worker, 'if(p==="/api/v1/diagnostic-services/search"', 'if(p==="/api/v1/diagnostic-services/availability"');
  for (const expected of [
    "s.publication_status='published'",
    "s.branch_id IS NOT NULL",
    "b.verification_status='verified' AND b.is_active=1",
    "s.supports_centre_visit=1 AND b.supports_centre_visit=1",
    "s.supports_home_collection=1 AND b.supports_home_collection=1",
    "centre_visit_available",
    "home_collection_available",
    "b.operating_days branch_operating_days",
    "b.opening_time branch_opening_time",
    "final_price_paise:Number(x.price_paise||0)-Math.round(Number(x.price_paise||0)*Number(x.discount_percent||0)/100)"
  ]) assert.ok(route.includes(expected), expected);
  const availability = between(worker, 'if(p==="/api/v1/diagnostic-services/availability"', 'if(p==="/api/v1/diagnostic-services/book"');
  for (const expected of ["s.branch_id","centre_visit_operating_days","home_collection_operating_days","centre_visit_opening_time","home_collection_opening_time","branch_operating_hours"]) assert.ok(availability.includes(expected), expected);
  assert.ok(app.includes("api('/api/v1/diagnostic-services/search?q="));
  assert.ok(app.includes("x.centre_visit_available?'Centre Visit'"));
});

test('generic booking rejects a changed payable amount until the patient reviews it', () => {
  const route = between(worker, 'if(p==="/api/v1/diagnostic-services/book"', 'if(p==="/api/v1/requests"&&m==="POST")');
  assert.match(route, /confirmedPrice=Number\(b\.confirmedFinalPricePaise\)/);
  assert.match(route, /confirmedPrice!==totalPrice-totalDiscount/);
  assert.match(route, /DIAGNOSTIC_PRICE_CHANGED/);
  assert.match(route, /currentPricePaise:totalPrice-totalDiscount/);
  const submit = between(app, 'async function submitDiagnosticBooking()', 'function continueDiagnosticCheckout()');
  assert.match(submit, /b\.confirmedFinalPricePaise=quote\.final/);
});

test('Centre Visit does not require Home Collection address or PIN details', () => {
  const consent = between(app, 'function toggleConsent()', 'let genericAvailabilityByService');
  assert.ok(consent.includes('collectionAddress.required=home'));
  assert.ok(consent.includes("$('#collectionPincode').required=home"));
  assert.ok(consent.includes('Address (optional for Centre Visit)'));
  const checkout = between(app, 'function continueDiagnosticCheckout()', "$('#checkoutLogin').addEventListener('submit'");
  assert.ok(checkout.includes('!genericCart&&home&&pinValue.length!==6'));
  assert.ok(checkout.includes('!genericCart&&!home&&pinValue&&pinValue.length!==6'));
  assert.ok(checkout.includes("address=method==='home'?document.querySelector"));
  assert.ok(checkout.includes('address&&(address.value.trim().length<5'));
  assert.ok(checkout.includes("document.querySelector('[data-group-pin=\"home\"]')?.value||''"));
  assert.ok(checkout.includes('address.value.trim()'));
  const booking = between(worker, 'if(p==="/api/v1/diagnostic-services/book"', 'if(p==="/api/v1/requests"&&m==="POST")');
  assert.ok(booking.includes('method==="home"'));
  assert.ok(booking.includes('address.length<8'));
  assert.ok(booking.includes('g.method==="home"&&(g.address.length<8'));
  assert.ok(booking.includes('g.address)))return'));
});

test('legacy diagnostic Centre Visit does not require an address or PIN, while Home Collection requires a six-digit PIN', () => {
  const route = between(worker, 'if(p==="/api/v1/requests"&&m==="POST")', 'if(p==="/api/v1/track"');
  assert.ok(route.includes("clean(b.collectionMethod,10)==='home'"));
  assert.ok(route.includes('addressSnapshot.length<10'));
  assert.ok(route.includes(String.raw`\d{6}\s*$`));
  assert.ok(route.includes('["visit","home"].includes(method)'));
});

test('generic booking review displays the Diagnostic Centre name, not its internal provider ID', () => {
  const review = between(app, 'async function showDiagnosticCheckoutReview(options={})', 'async function submitDiagnosticBooking()');
  assert.match(review, /diagnosticCart\[0\]\?\.centreName\|\|'Selected Diagnostic Centre'/);
  assert.doesNotMatch(review, /diagnosticCart\[0\]\?\.lab\|\|'Selected Diagnostic Centre'/);
});

test('booking submission revalidates every pathology test against the single selected centre on the Worker', () => {
  const route = between(worker, 'if(p==="/api/v1/requests"&&m==="POST")', 'if(p==="/api/v1/track"');
  assert.match(route, /const expected=care==='diagnostic'\?'laboratory':'doctor'/);
  assert.match(route, /if\(pr\.provider_type!==expected\)/);
  assert.match(route, /FROM lab_tests WHERE id IN \("\+placeholders\+"\) AND lab_id=\?/);
  assert.match(route, /diagnosticOffers\.length!==labTestIds\.length/);
  assert.match(route, /Selected laboratory package is unavailable/);
  assert.match(route, /FROM lab_packages WHERE id=\? AND lab_id=\?/);
});

test('authentication overlay preserves the selected centre and cart through the pending checkout session', () => {
  assert.match(app, /ss_diagnostic_checkout_pending/);
  assert.match(app, /cart:diagnosticCart,lab:diagnosticCartLab/);
  assert.match(app, /diagnosticCart=Array\.isArray\(pending\.cart\)\?pending\.cart:\[\]/);
  assert.match(app, /diagnosticCartLab=pending\.lab\|\|null/);
  assert.match(app, /restorePendingDiagnosticCheckout/);
});

test('successful diagnostic booking clears both local and account carts only after the booking is received', () => {
  const route = between(app, "async function submitDiagnosticBooking()", "function continueDiagnosticCheckout()");
  assert.match(route, /BOOKING SUBMITTED/);
  assert.match(route, /diagnosticCart=\[\];diagnosticCartLab=null/);
  assert.match(route, /api\(generic\?'\/api\/v1\/account\/diagnostic-service-cart':'\/api\/v1\/account\/diagnostic-cart'/);
  assert.ok(route.indexOf('BOOKING SUBMITTED') < route.indexOf('diagnosticCart=[]'), 'cart clear must follow successful booking response');
});


test('diagnostic booking recalculates the payable amount from active centre offers and rejects stale client totals', () => {
  const route = between(worker, 'if(p==="/api/v1/requests"&&m==="POST")', 'if(p==="/api/v1/track"&&m==="POST")');
  assert.match(route, /SELECT id,test_name,price_paise,discount_percent,home_collection FROM lab_tests WHERE id IN \([\s\S]*?AND lab_id=\?/);
  assert.match(route, /SELECT id,price_paise,discount_percent,home_collection FROM lab_packages WHERE id=\? AND lab_id=\? AND is_active=1/);
  assert.match(route, /const finalPrice=basePrice-discountPaise/);
  assert.match(route, /confirmedPrice!==finalPrice/);
  assert.match(route, /Current payable amount/);
});

test('diagnostic booking stores immutable order-level and per-test price snapshots', () => {
  const route = between(worker, 'if(p==="/api/v1/requests"&&m==="POST")', 'if(p==="/api/v1/track"&&m==="POST")');
  assert.match(route, /price_paise_snapshot,discount_percent_snapshot,discount_paise_snapshot,final_price_paise_snapshot/);
  assert.match(route, /INSERT INTO diagnostic_order_items\(id,request_ref,lab_test_id,test_name_snapshot,price_paise_snapshot,discount_percent_snapshot,discount_paise_snapshot,final_price_paise_snapshot\)/);
  assert.match(route, /x\.test_name/);
  assert.match(route, /Number\(x\.price_paise\)-itemDiscount/);
  assert.match(route, /schedule_publication_id=\?,schedule_revision=\?/);
});

test('diagnostic booking requires a published method-specific schedule and checks the date exception', () => {
  const route = between(worker, 'const method=care==="diagnostic"?clean(b.collectionMethod,10):null;', 'const requestRef=ref();');
  assert.match(route, /\["visit","home"\]\.includes\(method\)/);
  assert.match(route, /collection_method=\?/);
  assert.match(route, /status='published'/);
  assert.match(route, /effective_from<=\?/);
  assert.match(route, /diagnostic_schedule_sessions/);
  assert.match(route, /diagnostic_schedule_date_exceptions/);
  assert.match(route, /if\(closed\|\|!matching\)/);
});

test('home collection is allowed only when every selected test supports it and creates one collection job', () => {
  const route = between(worker, 'const method=care==="diagnostic"?clean(b.collectionMethod,10):null;', 'const requestRef=ref();');
  assert.match(route, /diagnosticOffers\.every\(x=>Number\(x\.home_collection\)===1\)/);
  assert.match(route, /method==="home"&&!homeAllowed/);
  const transaction = between(worker, 'const requestRef=ref();', 'return json({ok:true,reference:requestRef');
  assert.match(transaction, /if\(method==="home"\)/);
  assert.match(transaction, /INSERT INTO collection_jobs\(request_ref,scheduled_date,window_start,window_end,status\)/);
  assert.doesNotMatch(transaction, /INSERT INTO collection_jobs[\s\S]*?if\(method==="visit"\)/);
});

test('booking parent, diagnostic order, schedule and collection job commit in one D1 batch', () => {
  const transaction = between(worker, 'const requestRef=ref();', 'return json({ok:true,reference:requestRef');
  assert.match(transaction, /INSERT INTO service_requests/);
  assert.match(transaction, /INSERT INTO diagnostic_orders/);
  assert.match(transaction, /UPDATE diagnostic_orders SET schedule_publication_id/);
  assert.match(transaction, /UPDATE diagnostic_orders SET price_paise_snapshot/);
  assert.match(transaction, /await env\.DB\.batch\(statements\)/);
  assert.match(transaction, /results\[0\]\?\.meta\?\.changes>0/);
  assert.match(transaction, /no partial booking was saved/);
});

test('booking idempotency resolves same-patient retries before mutable validation and handles concurrent duplicates', () => {
  const route = between(worker, 'if(p==="/api/v1/requests"&&m==="POST")', 'if(p==="/api/v1/track"&&m==="POST")');
  const retry = route.indexOf('const sessionUser=await userFrom(req);const idempotencyKey=');
  const validation = route.indexOf('if(name.length<2');
  const batch = route.indexOf('await env.DB.batch(statements)');
  assert.ok(retry >= 0 && retry < validation && retry < batch);
  assert.match(route, /SELECT reference,status,patient_user_id FROM service_requests WHERE idempotency_key=\?/);
  assert.match(route, /prior\.patient_user_id\|\|null/);
  assert.match(route, /errorMessage\.includes\("idempotency_key"\)/);
  assert.match(route, /This booking was already received/);
});

test('Admin request status transitions and linked collection cancellation are committed atomically', () => {
  const route = between(worker, 'if(p==="/api/v1/admin/requests/status"&&m==="POST")', 'if(p==="/api/v1/admin/clinic-closures"');
  assert.match(route, /const actor=await requireAdmin\(\)/);
  assert.match(route, /UPDATE service_requests SET status=\?/);
  assert.match(route, /await env\.DB\.batch\(statements\)/);
  assert.match(route, /Booking status and its operational updates could not be committed together/);
  assert.match(route, /UPDATE collection_jobs SET status='cancelled'/);
  assert.match(route, /INSERT INTO diagnostic_status_history/);
});

test('patient tracking returns centre identity, package names and test snapshots only after reference and phone match', () => {
  const route = between(worker, 'if(p==="/api/v1/track"&&m==="POST")', 'if(p==="/api/v1/account/provider/document"');
  assert.match(route, /p\.name diagnostic_lab_name/);
  assert.match(route, /WHERE sr\.reference=\? AND sr\.patient_phone=\?/);
  assert.match(route, /package_id/);
  assert.match(route, /SELECT package_name FROM lab_packages WHERE id=\?/);
  assert.match(route, /r\.tests=\[pkg\.package_name\]/);
  assert.match(route, /SELECT test_name_snapshot FROM diagnostic_order_items/);
});

test('Admin, Agent and cash operations receive a package label when no per-test item snapshots exist', () => {
  assert.match(worker, /COALESCE\(\(SELECT group_concat\(i\.test_name_snapshot, ', '\) FROM diagnostic_order_items i WHERE i\.request_ref=d\.request_ref\),\(SELECT group_concat\(g\.service_name_snapshot, ', '\) FROM diagnostic_order_service_items g WHERE g\.request_ref=d\.request_ref\),\(SELECT package_name FROM lab_packages WHERE id=d\.package_id\),'Diagnostic order'\) test_names/);
  assert.match(worker, /COALESCE\(\(SELECT group_concat\(i\.test_name_snapshot, ', '\) FROM diagnostic_order_items i WHERE i\.request_ref=sr\.reference\),\(SELECT group_concat\(g\.service_name_snapshot, ', '\) FROM diagnostic_order_service_items g WHERE g\.request_ref=sr\.reference\),\(SELECT package_name FROM lab_packages WHERE id=d\.package_id\),'Diagnostic order'\) test_names/);
});

test('laboratory status updates are role-scoped, require Admin acceptance and preserve ordered lifecycle history', () => {
  const route = between(worker, 'if(p==="/api/v1/account/provider/diagnostic-status"&&m==="POST")', '// Admin login is handled');
  assert.match(route, /user\.role!=="laboratory"/);
  assert.match(route, /\["accepted","confirmed"\]\.includes\(order\.request_status\)/);
  assert.match(route, /UPDATE diagnostic_orders SET tracking_status=\?/);
  assert.match(route, /WHERE request_ref=\? AND lab_id=\?/);
  assert.match(route, /INSERT INTO diagnostic_status_history/);
  assert.match(route, /await env\.DB\.batch\(statements\)/);
});

test('successful patient authentication restores the saved mixed-group snapshot and advances directly to review without rerunning form validation', () => {
  const restore = between(app, 'async function restorePendingDiagnosticCheckout()', 'function activateDiagnosticCheckoutPatient');
  assert.match(restore, /pending\.groupSchedules\?\.\[method\]/);
  assert.match(restore, /diagnosticCheckoutReviewSnapshot=\{cart:diagnosticCart\.map/);
  assert.match(restore, /restoredAfterAuthentication:true/);
  const review = between(app, 'async function showDiagnosticCheckoutReview(options={})', 'async function submitDiagnosticBooking()');
  assert.match(review, /!options\.restoredAfterAuthentication/);
  assert.match(review, /setDiagnosticCheckoutPanel\(\$\('#unifiedCheckoutAccess'\),false\)/);
  const login = between(app, "$('#checkoutLogin').addEventListener('submit'", "$('#trackForm').addEventListener('submit'");
  assert.match(login, /await restorePendingDiagnosticCheckout\(\);await showDiagnosticCheckoutReview\(\{restoredAfterAuthentication:true\}\)/);
  assert.match(login, /await showDiagnosticCheckoutReview\(\{restoredAfterAuthentication:true\}\)/);
  const registration = login.slice(login.indexOf("$('#checkoutRegister').addEventListener"));
  assert.match(registration, /await restorePendingDiagnosticCheckout\(\);await showDiagnosticCheckoutReview\(\{restoredAfterAuthentication:true\}\)/);
});
