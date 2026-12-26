import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const adminUi = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');

test('department creation is launched inline beside the existing department selector', () => {
  assert.match(adminUi, /department-select-row/);
  assert.match(adminUi, /data-add-department/);
  assert.match(adminUi, /addDepartmentDialog/);
  assert.match(adminUi, /addDepartmentForm/);
  assert.match(adminUi, /api\('\/api\/v1\/admin\/diagnostic-centre-foundation\/departments'/);
  assert.match(adminUi, /await load\(\)/);
  assert.match(styles, /department-create-dialog/);
});

test('department creation is Super Admin-only, validated, duplicate-safe and audited', () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/diagnostic-centre-foundation/departments"&&m==="POST")');
  assert.ok(start >= 0);
  const route = worker.slice(start, start + 2600);
  assert.match(route, /requireAdmin\(true\)/);
  assert.match(route, /displayName/);
  assert.match(route, /diagnostic_departments/);
  assert.match(route, /UNIQUE constraint failed/);
  assert.match(route, /diagnostic_department_created/);
  assert.match(route, /sort_order/);
});
