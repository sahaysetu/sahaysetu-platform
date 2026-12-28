import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../public/doctor-dashboard.html", import.meta.url), "utf8");
const controller = readFileSync(new URL("../public/doctor-dashboard-bootstrap.js", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../public/doctor-workspace.js", import.meta.url), "utf8");
const clinic = readFileSync(new URL("../public/doctor-clinic-workspace.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");

test("Doctor dashboard is an isolated page, not a cloned patient/Admin homepage", () => {
  assert.match(page, /id="doctorWorkspaceRoot"/);
  assert.match(page, /id="doctorOperations"/);
  assert.match(page, /doctor-dashboard-bootstrap\.js/);
  assert.match(page, /doctor-workspace\.js/);
  assert.match(page, /doctor-clinic-workspace\.js/);
  assert.doesNotMatch(page, /src="\/app\.js/);
  assert.doesNotMatch(page, /src="\/diagnostics\.js/);
  assert.doesNotMatch(page, /src="\/admin-login\.js/);
  assert.doesNotMatch(page, /id="siteNavigation"|id="myCartDrawer"|id="adminPanel"/);
});

test("Doctor sign-in entry uses one explicit role-checked redirect", () => {
  assert.match(app, /d\.user\.role!==activeProfessionalRole/);
  assert.match(app, /sessionStorage\.setItem\('ss_account_token',accountToken\)/);
  assert.match(app, /if\(d\.user\.role==='doctor'\)[\s\S]{0,500}location\.replace\('\/doctor-dashboard\.html'\)/);
  assert.doesNotMatch(app, /isDoctorDashboardPath|identityFallback|bootstrapDoctorWorkspaceFromLogin/);
});

test("Dedicated Doctor controller validates server session and role before exposing workspace", () => {
  assert.match(controller, /sessionStorage\.getItem\(TOKEN_KEY\)/);
  assert.match(controller, /request\('\/api\/v1\/auth\/me'\)/);
  assert.match(controller, /auth\.user\?\.role!=='doctor'/);
  assert.ok(controller.indexOf("request('/api/v1/auth/me')") < controller.indexOf("window.activateDoctorPortal?.()"));
  assert.match(controller, /window\.activateDoctorPortal\?\.\(\)/);
  assert.match(controller, /window\.doctorSignOut=signOut/);
  assert.match(controller, /\/api\/v1\/auth\/logout/);
  assert.match(controller, /\/api\/v1\/account\/provider/);
});

test("Doctor workspace controller has no legacy shared-loader interception or competing bootstrap", () => {
  assert.match(workspace, /window\.activateDoctorPortal=function/);
  assert.match(workspace, /window\.deactivateDoctorPortal=function/);
  assert.doesNotMatch(workspace, /bootstrapDoctorWorkspaceFromLogin|window\.loadAccount|MutationObserver|setInterval/);
});

test("Doctor availability uses the authenticated session and its dedicated API", () => {
  assert.match(clinic, /window\.DoctorAPI\.request/);
  assert.match(clinic, /\/api\/v1\/account\/provider\/config/);
  assert.match(clinic, /\/api\/v1\/account\/provider\/availability/);
});

test("Doctor page contains no second authentication submit flow", () => {
  assert.equal((controller.match(/\/api\/v1\/auth\/me/g)||[]).length, 1);
  assert.match(controller, /DOMContentLoaded/);
  assert.match(controller, /if\(document\.readyState==='loading'\)document\.addEventListener\('DOMContentLoaded',boot/);
});


test("Pending Doctor applicants retain sign-in access without receiving operational provider access", () => {
  assert.match(worker, /Provider accounts may sign in before approval so they can track onboarding/);
  assert.doesNotMatch(worker, /Your provider application is awaiting Super Admin approval and activation/);
  assert.match(worker, /verification_status='verified' AND is_active=1/);
  assert.match(controller, /Public Doctor features stay locked until Admin approval and activation/);
  assert.match(controller, /const ops=\$\(\x27#doctorOperations\x27\);if\(ops\)ops\.hidden=!approved/);
  assert.match(workspace, /#doctorOperations\[hidden\]\{display:none!important/);
});

test("Submitting a Doctor application preserves the session and shows the application status", () => {
  assert.match(controller, /Application submitted successfully[\s\S]{0,300}await refresh\(\)/);
  assert.doesNotMatch(controller, /Application submitted successfully[\s\S]{0,300}await signOut\(\)/);
  assert.match(controller, /form\.hidden=!!provider\|\|!!application/);
});
