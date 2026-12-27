import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

test('diagnostic checkout auth screen forcibly hides the complete booking form', () => {
  assert.match(app, /function setDiagnosticCheckoutPanel\\(node,visible,display='block'\\)[\\s\\S]{0,300}setProperty\\('display','none','important'\\)/);
  assert.match(app, /function showDiagnosticCheckoutAuth\\(\\)[\\s\\S]{0,260}setDiagnosticCheckoutPanel\\(\\$\\('#requestForm'\\),false,'grid'\\);setDiagnosticCheckoutPanel\\(\\$\\('#unifiedCheckoutAccess'\\),true,'block'\\);setDiagnosticCheckoutPanel\\(diagnosticCheckoutReview,false\\)/);
});

test('patient auth screen uses one full-width form at a time and preserves the modal close control', () => {
  assert.match(app, /data-checkout-auth-mode/);
  assert.match(app, /setDiagnosticCheckoutPanel\\(login,!create,'block'\\);setDiagnosticCheckoutPanel\\(register,create,'block'\\)/);
  assert.ok(app.includes("setProperty('width','min(680px, calc(100vw - 24px))','important')"));
  assert.ok(app.includes('#closeDiagnosticCheckout'));
  assert.match(index, /id="checkoutLogin"/);
  assert.match(index, /id="checkoutRegister"/);
});

test('diagnostic patient details omit the redundant service type and inline price review while preserving final price review', () => {
  assert.ok(index.includes('<input type="hidden" name="careType" value="diagnostic">'));
  assert.ok(!index.includes('<label>Service type<select name="careType"'));
  assert.ok(!index.includes('id="bookingPriceReview"'));
  assert.ok(app.includes('Payable amount:'));
  assert.ok(app.includes('bookingPriceEstimateFromSnapshot'));
});
