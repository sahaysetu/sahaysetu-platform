import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const dashboard = readFileSync(new URL("../public/doctor-dashboard.html", import.meta.url), "utf8");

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
  assert.match(dashboard, /typeof window\.loadAccount\s*!==\s*'function'/);
  assert.match(dashboard, /await window\.loadAccount\(\)/);
  assert.match(app, /if\(d\.user\.role==='doctor'\)\{location\.replace\('\/doctor-dashboard\.html'\);return;\}/);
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


test("Doctor dashboard is excluded from the shared automatic account bootstrap", () => {
  assert.match(app, /location\.pathname!=='\/doctor-dashboard\.html'\)loadAccount\(\)/);
  assert.match(app, /Doctor workspace request timed out/);
  assert.match(dashboard, /window\.addEventListener\('load',async\(\)=>/);
  assert.match(dashboard, /await window\.loadAccount\(\)/);
});
