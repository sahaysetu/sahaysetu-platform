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
  const handler = between(app, "document.addEventListener('click',e=>{const add=e.target.closest('[data-cart-add]')", "$('#drawerProceed').addEventListener");
  assert.match(handler, /diagnosticCartLab&&diagnosticCartLab!==add\.dataset\.lab/);
  assert.match(handler, /confirm\('Your cart contains tests from another laboratory\. Clear it and add this test from the new laboratory\?'\)/);
  assert.match(handler, /if\(!confirm\([\s\S]*?\)\)return;diagnosticCart=\[\]/);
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
  assert.match(app, /diagnosticCart=pending\.cart\|\|\[\]/);
  assert.match(app, /diagnosticCartLab=pending\.lab\|\|null/);
  assert.match(app, /restorePendingDiagnosticCheckout/);
});

test('successful diagnostic booking clears both local and account carts only after the booking is received', () => {
  const route = between(app, "async function submitDiagnosticBooking()", "function continueDiagnosticCheckout()");
  assert.match(route, /BOOKING SUBMITTED/);
  assert.match(route, /diagnosticCart=\[\];diagnosticCartLab=null/);
  assert.match(route, /api\('\/api\/v1\/account\/diagnostic-cart',\{method:'DELETE'/);
  assert.ok(route.indexOf('BOOKING SUBMITTED') < route.indexOf('diagnosticCart=[]'), 'cart clear must follow successful booking response');
});
