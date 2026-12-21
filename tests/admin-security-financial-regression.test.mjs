import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const adminUi = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");

test("privacy request list and review require Super Admin at the API boundary", () => {
  const list = worker.match(/if\(p==="\/api\/v1\/admin\/privacy-requests"&&m==="GET"\)\{([^}]+)/)?.[1] ?? "";
  const review = worker.match(/if\(p==="\/api\/v1\/admin\/privacy-requests\/review"&&m==="POST"\)\{([^}]+)/)?.[1] ?? "";
  assert.match(list, /actor\.role!=="super_admin"/);
  assert.match(review, /actor\.role!=="super_admin"/);
});

test("patient anonymisation, request completion and audit are committed in one D1 batch", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/privacy-requests/review"');
  const end = worker.indexOf('if(p==="/api/v1/admin/telemedicine/session"', start);
  const route = worker.slice(start, end);
  assert.match(route, /if\(!user\)return json/);
  assert.match(route, /statements\.push\(env\.DB\.prepare\("UPDATE service_requests/);
  assert.match(route, /UPDATE privacy_requests SET status=.*WHERE id=\? AND status='pending'/);
  assert.match(route, /await env\.DB\.batch\(statements\)/);
  assert.match(route, /bind\(actor\.id,"patient_account_anonymised"/);
  assert.match(route, /bind\(actor\.id,"privacy_request_"/);
});

test("provider document reviewer and audit rows retain the authenticated actor", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/provider-documents/review"');
  const end = worker.indexOf('if(p.startsWith("/api/v1/admin/provider-documents/")', start);
  const route = worker.slice(start, end);
  assert.match(route, /reviewed_by=\?,reviewed_at/);
  assert.match(route, /bind\(status,note\|\|null,actor\.id,id\)/);
  assert.match(route, /VALUES\(\?,\?,\?,\?\)\)\.bind\(actor\.id,"provider_document_"/);
});

test("cash analytics rejects impossible dates and reports duplicate receipt orders", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/diagnostic-cash-analytics"');
  const end = worker.indexOf('if(p==="/api/v1/client-errors"', start);
  const route = worker.slice(start, end);
  assert.match(route, /!validCalendarDate\(from\)\|\|!validCalendarDate\(to\)/);
  assert.match(route, /GROUP BY request_ref HAVING COUNT\(\)>1/);
  assert.match(route, /duplicate_receipt_orders/);
  assert.match(adminUi, /Orders with duplicate receipts/);
});

test("Staff Admin retains package maintenance and OPD session creation; sensitive clinic master changes remain Super Admin-only", () => {
  const packageRoute = worker.slice(worker.indexOf('if(p==="/api/v1/admin/lab-packages/update"'), worker.indexOf('if(p==="/api/v1/admin/appointment-operations"', worker.indexOf('if(p==="/api/v1/admin/lab-packages/update"')));
  const sessionRoute = worker.slice(worker.indexOf('if(p==="/api/v1/admin/clinic-sessions"&&m==="POST")'), worker.indexOf('if(p==="/api/v1/admin/clinic-closures"&&m==="GET")'));
  const clinicCreate = worker.slice(worker.indexOf('if(p==="/api/v1/admin/clinics"&&m==="POST")'), worker.indexOf('if(p==="/api/v1/admin/clinics"&&m==="PATCH")'));
  assert.doesNotMatch(packageRoute, /requireAdmin\(true\)/);
  assert.match(sessionRoute, /requireAdmin\(\)/);
  assert.match(clinicCreate, /requireAdmin\(true\)/);
});
