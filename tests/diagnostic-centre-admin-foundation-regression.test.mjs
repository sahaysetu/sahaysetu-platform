import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const adminJs = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');
const adminHtml = readFileSync(new URL('../public/admin-centre.html', import.meta.url), 'utf8');

test('Diagnostic Centre foundation APIs are available only to central Admin roles', () => {
  assert.match(worker, /diagnostic-centre-foundation[\s\S]*?requireAdmin\(\)/);
  for (const route of ['service-definitions','branches','services','equipment']) {
    const routeAt = worker.indexOf('/api/v1/admin/diagnostic-centre-foundation/' + route);
    assert.notEqual(routeAt, -1, route + ' endpoint is missing');
    const routeSource = worker.slice(routeAt, routeAt + 900);
    assert.match(routeSource, /requireAdmin\(true\)/, route + ' mutation must be Super Admin controlled');
  }
});

test('Centre branch and offer writes preserve centre-to-branch integrity', () => {
  assert.match(worker, /SELECT id FROM providers WHERE id=\? AND provider_type='laboratory'/);
  assert.match(worker, /SELECT id FROM diagnostic_centre_branches WHERE id=\? AND provider_id=\?/);
  assert.match(worker, /publication_status,verification_status,is_active\) VALUES\(\?,\?,\?,\?,\?,\?,\?,\?, 'draft','pending',0\)/);
  assert.match(worker, /VALUES\\(\\?,\\?,\\?,\\?,\\?,\\?,\\?,\\?, 'draft','pending',0\\)/);\n  assert.match(worker, /publication_status='published'/);\n  assert.match(worker, /verification_status='verified'/);
  assert.match(worker, /diagnostic-centre-foundation\/review/);
  assert.match(worker, /verified_by=\?,verified_at=CASE WHEN \?='verified'/);
});

test('Admin workspace exposes departments, branches, offers and equipment without publishing generic checkout items', () => {
  assert.match(adminHtml, /data-section="centrePlatform"/);
  assert.match(adminJs, /centrePlatform:\['Diagnostic Centre platform','centrePlatform'\]/);
  assert.match(adminJs, /diagnostic-centre-foundation/);
  for (const form of ['service-definitions','branches','services','equipment']) {
    assert.match(adminJs, new RegExp('data-centre-platform="' + form + '"'));
  }
  assert.match(adminJs, /Draft only/);
  assert.match(adminJs, /data-centre-review="branch"/);
  assert.match(adminJs, /data-centre-review="equipment"/);
  assert.match(adminJs, /diagnostic-centre-foundation\/review/);
});

test('Diagnostic Centre offers preserve explicit price-on-request without coercing a blank price to zero', () => {
  assert.ok(adminJs.includes('data-price-on-request'));
  assert.ok(adminJs.includes('priceOnRequest:form.elements.priceOnRequest.checked'));
  assert.ok(adminJs.includes('priceRupees:form.elements.priceOnRequest.checked?null:Number(v.priceRupees)'));
  assert.ok(adminJs.includes("v===null?'Price on request'"));
  assert.ok(worker.includes('priceOnRequest=b.priceOnRequest===true'));
  assert.ok(worker.includes('pricePaise=price===null?null:Math.round(price*100)'));
  assert.ok(worker.includes("b.priceRupees===''?NaN:Number(b.priceRupees)"));
  assert.ok(worker.includes('pricePaise,discount,visit?1:0,home?1:0'));
});
