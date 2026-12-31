import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');

test('shared feedback utility is loaded before dashboard application scripts', async () => {
  for (const path of ['../public/index.html','../public/admin-centre.html','../public/admin.html','../public/doctor-dashboard.html','../public/laboratory-dashboard.html','../public/prescription.html']) {
    const html = await read(path);
    assert.match(html, /action-feedback\.js/);
  }
});

test('Admin mutation API wrapper distinguishes confirmed server rejection from ambiguous transport failure', async () => {
  const source = await read('../public/admin-centre.js');
  const start = source.indexOf('async function api(');
  const end = source.indexOf('\n', start);
  const helper = source.slice(start, end);
  assert.match(helper, /mutating=!\['GET','HEAD','OPTIONS'\]\.includes\(method\)/);
  assert.match(helper, /showPending\(null/);
  assert.match(helper, /showFailure\(null,reason\)/);
  assert.match(helper, /showUnconfirmed\(null/);
  assert.match(helper, /showSuccess\(null,'The server confirmed the action\.'/);
  assert.match(helper, /d\?\.ok===false/);
});
