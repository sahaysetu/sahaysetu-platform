import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const admin = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");
const bundle = readFileSync(new URL("../src/client-assets.js", import.meta.url), "utf8");

const forgotStart = worker.indexOf('if(p==="/api/v1/auth/forgot-password"&&m==="POST")');
const forgotEnd = worker.indexOf('if(p==="/api/v1/auth/reset-password"&&m==="POST")', forgotStart);
const forgot = worker.slice(forgotStart, forgotEnd);
const issueStart = worker.indexOf('if(p==="/api/v1/admin/account-recovery-requests/issue"');
const issueEnd = worker.indexOf('if(p==="/api/v1/admin/account-recovery-requests/reject"', issueStart);
const issue = worker.slice(issueStart, issueEnd);

test("public recovery only creates requests for active supported accounts", () => {
  assert.match(forgot, /SELECT id FROM users WHERE email=\? AND is_active=1 AND role IN \('patient','doctor','laboratory'\)/);
  assert.match(forgot, /if\(user\)\{[\s\S]*?INSERT INTO account_recovery_requests/);
});

test("public recovery response does not reveal whether an account exists", () => {
  assert.match(forgot, /If an active SAHAYSETU account matches this email/);
  assert.doesNotMatch(forgot, /account (?:was|was not) found/i);
});

test("recovery issuance revalidates the exact active account server-side", () => {
  assert.match(issue, /SELECT id,role FROM users WHERE id=\? AND email=\? AND is_active=1/);
  assert.match(issue, /if\(!account\)/);
});

test("Admin UI disables link generation for unknown or unsupported accounts", () => {
  assert.match(admin, /const canIssue=Number\(x\.account_exists\)===1&&\['doctor','laboratory','collection_agent','staff_admin','patient'\]\.includes\(x\.account_type\)/);
  assert.match(admin, /!canIssue\?'disabled aria-disabled="true"/);
});

test("generated Admin Centre bundle contains the guarded recovery UI", () => {
  assert.match(bundle, /No active matching account; link generation is blocked\./);
});

test("staff recovery only creates requests for active Collection Agent or Staff Admin accounts", () => {
  const start = worker.indexOf('if(p==="/api/v1/staff/forgot-password"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/agent/apply"&&m==="POST")', start);
  const staffForgot = worker.slice(start, end);
  assert.match(staffForgot, /SELECT id,role FROM staff_accounts WHERE email=\? AND is_active=1 AND role IN \('collection_agent','staff_admin'\)/);
  assert.match(staffForgot, /if\(!existing&&staff\)\{[\s\S]*?INSERT INTO account_recovery_requests/);
  assert.match(staffForgot, /If an active Collection Agent or Staff Admin account matches this email/);
});
