import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const dashboardHtml = readFileSync(new URL("../public/doctor-dashboard.html", import.meta.url), "utf8");
const dashboardBootstrap = readFileSync(new URL("../public/doctor-dashboard-bootstrap.js", import.meta.url), "utf8");
const dashboard = dashboardHtml + "\n" + dashboardBootstrap;
const doctorWorkspace = readFileSync(new URL("../public/doctor-workspace.js", import.meta.url), "utf8");

test("shared account state is initialized before startup controllers", () => {
  const tokenDeclaration = app.indexOf("let accountToken=sessionStorage.getItem('ss_account_token');");
  const userDeclaration = app.indexOf("let accountUser=null;");
  const headersDeclaration = app.indexOf("function accountHeaders(){return {'Authorization':'Bearer '+accountToken};}");

  assert.ok(tokenDeclaration >= 0 && tokenDeclaration < 300);
  assert.ok(userDeclaration > tokenDeclaration && userDeclaration < 400);
  assert.ok(headersDeclaration > userDeclaration && headersDeclaration < 500);
  assert.equal(app.indexOf("let accountToken=", tokenDeclaration + 1), -1);
  assert.equal(app.indexOf("let accountUser=", userDeclaration + 1), -1);
});

test("Doctor dashboard bootstrap can call the shared account loader", () => {
  assert.match(app, /window\.loadAccount\s*=\s*loadAccount\s*;/);
  assert.match(dashboard, /fetch\('\/api\/v1\/auth\/me'/);
  assert.match(dashboard, /data\?\.user\?\.role!=='doctor'/);
  assert.match(dashboard, /window\.activateDoctorPortal\(\)/);
  assert.match(dashboard, /window\.loadAccount\(identity\)/);
  assert.match(dashboard, /document\.addEventListener\('DOMContentLoaded',bootDoctorWorkspace/);
  assert.doesNotMatch(dashboard, /window\.addEventListener\('load'/);
  assert.ok(app.includes("if(d.user.role==='doctor'){sessionStorage.setItem('ss_account_user'"));
});

test("professional sign-in rejects cross-role credentials and revokes the rejected session", () => {
  assert.match(app, /d\.user\.role!==activeProfessionalRole/);
  assert.match(app, /await api\('\/api\/v1\/auth\/logout'/);
  assert.match(app, /This is Doctor-only access/);
  assert.match(app, /This is Diagnostic Laboratory-only access/);
});

test("Doctor-only portal activation remains role-gated", () => {
  assert.match(dashboard, /user\?\.role==='doctor'/);
  assert.match(app, /accountUser\.role==='doctor'&&providerApproved/);
});


test("Doctor availability loading cannot block the dedicated dashboard handoff", () => {
  const start = app.indexOf("if(accountUser.role==='doctor'&&providerApproved){document.body.classList.add('doctor-dashboard-mode');if(window.loadDoctorClinicWorkspace");
  assert.ok(start >= 0, "Doctor verified-account bootstrap exists");
  const end = app.indexOf("$('#doctorRequestMetric').textContent", start);
  assert.ok(end > start, "Doctor dashboard operational data setup follows");
  const segment = app.slice(start, end);
  assert.match(segment, /window\.loadDoctorClinicWorkspace\(\)\.catch/);
  assert.doesNotMatch(segment, /await window\.loadDoctorClinicWorkspace\(\)/);
});
test("Doctor route detection covers both extensionless and .html Preview routes", () => {
  assert.ok(app.includes("const isDoctorDashboardPath=()=>/^\\/doctor-dashboard(?:\\.html)?\\/?$/.test(location.pathname);"));
  assert.match(app, /if\(!isDoctorDashboardPath\(\)\)loadAccount\(\)/);
  assert.match(app, /if\(isDoctorDashboardPath\(\)&&accountUser\.role!=='doctor'\)/);
  assert.match(app, /const doctorPage=isDoctorDashboardPath\(\)/);
});

test("Doctor dashboard is excluded from the shared automatic account bootstrap", () => {
  assert.match(app, /if\(!isDoctorDashboardPath\(\)\)loadAccount\(\)/);
  assert.match(app, /Doctor workspace request timed out/);
  assert.match(dashboard, /const bootDoctorWorkspace=async\(\)=>/);
  assert.match(dashboard, /fetch\('\/api\/v1\/auth\/me'/);
  assert.match(dashboard, /window\.activateDoctorPortal\(\)/);
});

test("Doctor sign-in opens the verified role shell before provider operational hydration", () => {
  const start = app.indexOf("if(isDoctorDashboardPath()&&accountUser.role==='doctor'){");
  const end = app.indexOf("const labOps=$('#labOperations')", start);
  assert.ok(start >= 0 && end > start, "Doctor fast handoff exists before shared dashboard hydration");
  const fast = app.slice(start, end);
  assert.match(fast, /window\.activateDoctorPortal\?\.\(\)/);
  assert.match(fast, /return \{ok:true,pending:true\}/);
  assert.match(fast, /window\.__doctorWorkspaceHydration=/);
  assert.doesNotMatch(fast, /await api\('\/api\/v1\/account\/provider\/documents'/);
});

test("Doctor workspace wrapper never waits for clinic availability before returning", () => {
  const start = doctorWorkspace.indexOf("const wrapped=async function(...args)");
  const end = doctorWorkspace.indexOf("wrapped.__doctorDraftSafe=true", start);
  assert.ok(start >= 0 && end > start);
  const wrapped = doctorWorkspace.slice(start, end);
  assert.doesNotMatch(wrapped, /await window\.loadDoctorClinicWorkspace\(\)/);
  assert.match(wrapped, /Promise\.resolve\(\)\.then\(\(\)=>window\.loadDoctorClinicWorkspace\(\)\)/);
});

test("Doctor login persists the server-authenticated identity for immediate workspace handoff", () => {
  assert.match(app, /sessionStorage\.setItem\('ss_account_user',JSON\.stringify\(\{id:d\.user\.id,role:d\.user\.role/);
  assert.match(doctorWorkspace, /window\.bootstrapDoctorWorkspaceFromLogin=function\(cachedIdentity\)/);
  assert.doesNotMatch(app, /window\.bootstrapDoctorWorkspaceFromLogin\s*=/);
  assert.match(doctorWorkspace, /if\(cachedIdentity\?\.role!=='doctor'\)/);
  assert.match(doctorWorkspace, /if\(!sessionStorage\.getItem\('ss_account_token'\)\)/);
  assert.match(doctorWorkspace, /window\.activateDoctorPortal=function\(\)/);
  assert.match(app, /api\('\/api\/v1\/account\/provider'/);
});

test("Doctor page uses the cached role only to enter a session-validated workspace bootstrap", () => {
  assert.match(dashboard, /const token=sessionStorage\.getItem\('ss_account_token'\)/);
  assert.match(dashboard, /const controller=new AbortController\(\)/);
  assert.match(dashboard, /response=await fetch\('\/api\/v1\/auth\/me'/);
  assert.match(dashboard, /data\?\.user\?\.role!=='doctor'/);
  assert.match(dashboard, /window\.activateDoctorPortal\(\)/);
  assert.match(dashboard, /window\.loadAccount\(identity\)/);
});
