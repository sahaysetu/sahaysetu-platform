import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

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

test('Search Tests combines legacy tests and generic Diagnostic Centre services', () => {
  assert.match(app, /api\('\/api\/v1\/diagnostic-tests\/search\?q=/);
  assert.match(app, /api\('\/api\/v1\/diagnostic-services\/search\?q=/);
  assert.match(app, /data-service-add/);
});

test('generic service cart uses one centre and submits through generic availability and booking APIs', () => {
  assert.match(app, /api\('\/api\/v1\/account\/diagnostic-service-cart/);
  assert.match(app, /api\('\/api\/v1\/diagnostic-services\/availability/);
  assert.match(app, /api\(generic\?'\/api\/v1\/diagnostic-services\/book'/);
  assert.match(app, /isGenericDiagnosticCart/);
});

test('generic checkout uses a plain time input rather than generated patient-facing slots', () => {
  assert.match(index, /id="genericPreferredTime" name="preferredTimeGeneric" type="time"/);
  assert.match(app, /Common available hours:/);
  assert.match(app, /Choose any time within these ranges/);
});
