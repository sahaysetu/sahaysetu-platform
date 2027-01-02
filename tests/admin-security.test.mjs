import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const worker = await readFile(new URL("../src/worker.js", import.meta.url), "utf8");

test("Staff Admin permissions are checked against explicit database grants", () => {
  assert.match(worker, /const requireAdminPermission=async\(permission\)=>/);
  assert.match(worker, /FROM staff_admin_permissions WHERE staff_id=\? AND permission_key=\?/);
  assert.match(worker, /code:"STAFF_PERMISSION_REQUIRED"/);
});

test("all Admin API routes pass through the central authentication and permission gate", () => {
  assert.ok(worker.includes('if(p.startsWith("/api/v1/admin/")){const innerPermissionRoutes=new Set('));
  assert.ok(worker.includes('innerPermissionRoutes.has(p)?await requireAdmin():await requireAdminPermission(adminPermissionFor(p,m))'));
});

test("payment confirmation and exception resolution use separate permissions", () => {
  assert.match(worker, /requireAdminPermission\("payments\.confirm"\)/);
  assert.match(worker, /requireAdminPermission\("exceptions\.manage"\)/);
});

test("refund initiation and completion use different permissions", () => {
  assert.match(worker, /action==="initiate"\?"refunds\.initiate":action==="complete"\?"refunds\.complete":null/);
});

test("clinical prescription access remains Super Admin only", () => {
  assert.match(worker, /if\(p==="\/api\/v1\/admin\/prescription"&&m==="GET"\)\{\s*const actor=await requireAdmin\(true\)/);
  assert.match(worker, /if\(p==="\/api\/v1\/admin\/prescription\/revoke"&&m==="POST"\)\{\s*const actor=await requireAdmin\(true\)/);
});

test("booking list and overview APIs retain explicit authentication", () => {
  assert.match(worker, /if\(p==="\/api\/v1\/admin\/requests"&&m==="GET"\)\{const actor=await requireAdmin\(\)/);
  assert.match(worker, /if\(p==="\/api\/v1\/admin\/overview"&&m==="GET"\)\{const actor=await requireAdmin\(\)/);
});

test("sensitive Admin routes authenticate centrally and enforce their exact handler permission", () => {
  assert.ok(worker.includes('innerPermissionRoutes=new Set(["/api/v1/admin/payments/confirm","/api/v1/admin/diagnostic-exceptions/resolve","/api/v1/admin/diagnostic-groups/state","/api/v1/admin/diagnostic-groups/exception","/api/v1/admin/service-refunds"])'));
  assert.ok(worker.includes('innerPermissionRoutes.has(p)?await requireAdmin():await requireAdminPermission(adminPermissionFor(p,m))'));
  assert.ok(worker.includes('requireAdminPermission("payments.confirm")'));
  assert.ok(worker.includes('requireAdminPermission("exceptions.manage")'));
  assert.ok(worker.includes('action==="initiate"?"refunds.initiate":action==="complete"?"refunds.complete":null'));
});

test("unmapped Admin routes remain Super Admin only", () => {
  assert.ok(worker.includes('if(!permission)return json({ok:false,message:"This operation is reserved for Super Admin."},403)'));
  assert.ok(worker.includes('return null\n};\nconst requireUser'));
});
