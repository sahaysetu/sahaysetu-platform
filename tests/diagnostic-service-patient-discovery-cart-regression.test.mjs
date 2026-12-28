import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');

test('patient discovery returns only verified, active, published centre offers at active branches', () => {
  const start = worker.indexOf('/api/v1/diagnostic-services/search');
  const end = worker.indexOf('if(p==="/api/v1/diagnostic-services/availability"', start);
  assert.ok(start > 0 && end > start);
  const block = worker.slice(start, end);
  for (const condition of ["p.verification_status='verified'","p.is_active=1","s.verification_status='verified'","s.publication_status='published'","s.is_active=1","s.branch_id IS NOT NULL","b.verification_status='verified'","b.is_active=1"]) assert.ok(block.includes(condition), condition);
  assert.match(block, /centre_visit_available/);
  assert.match(block, /home_collection_available/);
  assert.match(block, /final_price_paise/);
  assert.match(block, /branch_opening_time/);
  assert.match(block, /branch_operating_days/);
});

test('date availability is scoped to the selected centre service and branch operating hours', () => {
  const start = worker.indexOf('/api/v1/diagnostic-services/availability');
  const end = worker.indexOf('if(p==="/api/v1/labs"', start);
  assert.ok(start > 0 && end > start);
  const block = worker.slice(start, end);
  assert.match(block, /s\.branch_id=\?/);
  assert.match(block, /b\.provider_id=s\.provider_id/);
  assert.match(block, /centre_visit_operating_days/);
  assert.match(block, /home_collection_operating_days/);
  assert.match(block, /centre_visit_opening_time/);
  assert.match(block, /home_collection_opening_time/);
  assert.match(block, /branch_operating_hours/);
  assert.match(block, /Asia\/Kolkata/);
  assert.doesNotMatch(block, /diagnostic_service_schedule_exceptions|scheduleWindowId|scheduleExceptionId/);
  assert.doesNotMatch(block, /remaining:Math\.max\(0,capacity-count\)/);
});

test('generic cart is patient-only, one-centre and validates every service against the selected centre', () => {
  const start = worker.indexOf('/api/v1/account/diagnostic-service-cart');
  const end = worker.indexOf('if(p==="/api/v1/account/diagnostic-cart"', start);
  assert.ok(start > 0 && end > start);
  const block = worker.slice(start, end);
  assert.match(block, /cartUser\.role!=="patient"/);
  assert.match(block, /s\.provider_id=\?/);
  assert.match(block, /ids\.length>20/);
  assert.match(block, /diagnostic_cart_service_items/);
  assert.match(block, /diagnostic_carts\(user_id,lab_id,updated_at\)/);
});

test('legacy and generic diagnostic carts clear each other to prevent mixed-centre or mixed-model carts', () => {
  const genericStart = worker.indexOf('/api/v1/account/diagnostic-service-cart');
  const legacyStart = worker.indexOf('/api/v1/account/diagnostic-cart', genericStart);
  const requestsStart = worker.indexOf('if(p==="/api/v1/requests"', legacyStart);
  assert.ok(genericStart > 0 && legacyStart > genericStart && requestsStart > legacyStart);
  const generic = worker.slice(genericStart, legacyStart);
  const legacy = worker.slice(legacyStart, requestsStart);
  assert.match(generic, /DELETE FROM diagnostic_cart_items WHERE user_id=\?/);
  assert.match(legacy, /DELETE FROM diagnostic_cart_service_items WHERE user_id=\?/);
});

test('public department discovery reads active Admin departments and only exposes departments with eligible published centre offers', () => {
  const start = worker.indexOf('if(p==="/api/v1/diagnostic-departments"&&m==="GET")');
  const end = worker.indexOf('if(p==="/api/v1/diagnostic-departments/tests"&&m==="GET")', start);
  assert.ok(start > 0 && end > start);
  const block = worker.slice(start, end);
  assert.match(block, /diagnostic_departments dp WHERE dp\.is_active=1/);
  assert.match(block, /dp\.sort_order,dp\.display_name/);
  assert.match(block, /s\.publication_status='published'/);
  assert.match(block, /b\.verification_status='verified'/);
  assert.match(block, /b\.is_active=1/);
  assert.match(block, /ORDER BY dp\.sort_order,dp\.display_name/);
});
test('department test picker returns unique active published tests alphabetically and is read-only', () => {
  const start = worker.indexOf('if(p==="/api/v1/diagnostic-departments/tests"&&m==="GET")');
  const end = worker.indexOf('// Patient-facing generic Diagnostic Centre catalogue', start);
  assert.ok(start > 0 && end > start);
  const block = worker.slice(start, end);
  assert.match(block, /SELECT DISTINCT d\.id service_definition_id,d\.display_name service_name/);
  assert.match(block, /d\.department_id=\?/);
  assert.match(block, /d\.is_active=1/);
  assert.match(block, /s\.publication_status='published'/);
  assert.match(block, /ORDER BY d\.display_name COLLATE NOCASE,d\.service_code/);
  assert.doesNotMatch(block, /INSERT INTO|UPDATE |DELETE FROM/);
});


test('department Available Centres offers have optional independent locality, PIN, price, discount, mode and operating-date filters', async () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(html, /diagnosticDepartmentFiltersToggle/);
  assert.match(html, /departmentFilterLocality/);
  assert.match(html, /departmentFilterPin/);
  assert.match(html, /departmentFilterMinPrice/);
  assert.match(html, /departmentFilterMaxPrice/);
  assert.match(html, /departmentFilterMode/);
  assert.match(html, /departmentFilterDate/);
  assert.match(app, /async function applyDepartmentOfferFilters\(/);
  assert.match(app, /diagnostic-services\/availability\?/);
  assert.match(app, /branch_pincode/);
  assert.match(app, /final_price_paise/);
  assert.match(app, /departmentFilterSort/);
  assert.match(css, /department-offer-filters/);
});
