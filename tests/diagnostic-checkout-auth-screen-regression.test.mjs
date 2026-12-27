import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

test('diagnostic checkout auth screen forcibly hides the complete booking form', () => {
  assert.ok(app.includes("function setDiagnosticCheckoutPanel(node,visible,display='block')"));
  assert.ok(app.includes("node.style.setProperty('display','none','important')"));
  assert.ok(app.includes("function showDiagnosticCheckoutAuth()"));
  assert.ok(app.includes("setDiagnosticCheckoutPanel($('#requestForm'),false,'grid')"));
  assert.ok(app.includes("setDiagnosticCheckoutPanel($('#unifiedCheckoutAccess'),true,'block')"));
  assert.ok(app.includes("setDiagnosticCheckoutPanel(diagnosticCheckoutReview,false)"));
});

test('patient auth screen uses one full-width form at a time and preserves the modal close control', () => {
  assert.ok(app.includes('data-checkout-auth-mode="login"'));
  assert.ok(app.includes("setDiagnosticCheckoutPanel(login,!create,'block')"));
  assert.ok(app.includes("setDiagnosticCheckoutPanel(register,create,'block')"));
  assert.ok(app.includes("setProperty('width','min(680px, calc(100vw - 24px))','important')"));
  assert.ok(app.includes('#closeDiagnosticCheckout'));
  assert.ok(index.includes('id="checkoutLogin"'));
  assert.ok(index.includes('id="checkoutRegister"'));
});

test('diagnostic patient details omit the redundant service type and inline price review while preserving final price review', () => {
  assert.ok(index.includes('<input type="hidden" name="careType" value="diagnostic">'));
  assert.ok(!index.includes('<label>Service type<select name="careType"'));
  assert.ok(!index.includes('id="bookingPriceReview"'));
  assert.ok(app.includes('Payable amount:'));
  assert.ok(app.includes('bookingPriceEstimateFromSnapshot'));
});
