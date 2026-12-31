import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');

test('public, Doctor and Laboratory API wrappers classify mutations and expose explicit outcome states', async () => {
  const [publicApp, doctor, laboratory] = await Promise.all([
    read('../public/app.js'), read('../public/doctor-dashboard.js'), read('../public/laboratory-dashboard.js')
  ]);
  for (const [name, source] of [['public',publicApp],['doctor',doctor],['laboratory',laboratory]]) {
    assert.match(source, /showPending\(null/ , name+' pending feedback');
    assert.match(source, /showSuccess\(null/ , name+' confirmed success');
    assert.match(source, /showFailure\(null/ , name+' explicit failure');
    assert.match(source, /showUnconfirmed\(null/ , name+' ambiguous transport outcome');
  }
});

test('embedded customer and laboratory assets exactly match their public source files', async () => {
  const [assets, publicApp, laboratory] = await Promise.all([
    read('../src/client-assets.js'), read('../public/app.js'), read('../public/laboratory-dashboard.js')
  ]);
  const appLiteral = assets.match(/^export const APP_JS = (.*);$/m)?.[1];
  const labLiteral = assets.match(/^export const LABORATORY_DASHBOARD_JS = (.*);$/m)?.[1];
  assert.ok(appLiteral && labLiteral, 'embedded exports exist');
  assert.equal(JSON.parse(appLiteral), publicApp);
  assert.equal(JSON.parse(labLiteral), laboratory);
});
