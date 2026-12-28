import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const admin = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");
const adminPage = readFileSync(new URL("../public/admin-centre.html", import.meta.url), "utf8");

test("Admin Doctor creation uses Admin-entered credentials and remains unpublished", () => {
  const route = worker.slice(worker.indexOf('if(p==="/api/v1/admin/doctors"'), worker.indexOf('if(p==="/api/v1/admin/providers"&&m==="GET")'));
  assert.match(route, /requireAdmin\(true\)/);
  assert.match(route, /INSERT INTO users[\s\S]*?'doctor'/);
  assert.match(route, /INSERT INTO providers[\s\S]*?'doctor'[\s\S]*?'pending',0/);
  assert.match(route, /validPassword\(password\)/);
  assert.match(route, /passwordHash\(password,salt\)/);
  assert.match(route, /loginId:email/);
  assert.doesNotMatch(route, /initialPassword/);
  assert.match(route, /doctor_account_created_by_admin/);
});

test("Admin Diagnostic Centre creation creates a linked laboratory login with Admin-entered credentials", () => {
  const route = worker.slice(worker.indexOf('if(p==="/api/v1/admin/laboratories"'), worker.indexOf('if(p==="/api/v1/admin/providers/status"'));
  assert.match(route, /requireAdmin|actor\.role!==\"super_admin\"/);
  assert.match(route, /INSERT INTO users[\s\S]*?'laboratory'/);
  assert.match(route, /INSERT INTO providers[\s\S]*?'laboratory'[\s\S]*?userId/);
  assert.match(route, /validPassword\(password\)/);
  assert.match(route, /passwordHash\(password,salt\)/);
  assert.match(route, /laboratory_account_created_by_admin/);
  assert.match(route, /loginId:email/);
});

test("Admin forms capture Login ID and initial password for both provider types", () => {
  assert.match(adminPage, /src="\/admin-centre\.js/);
  assert.match(admin, /id="newDoctorForm"/);
  assert.match(admin, /id="newLabForm"/);
  for (const field of ["name", "email", "password", "phone"]) {
    assert.match(admin, new RegExp('name="'+field+'"'));
  }
  assert.match(admin, /Login ID \(email address\)/);
  assert.match(admin, /password you entered/);
  assert.match(admin, /\/api\/v1\/admin\/doctors/);
  assert.match(admin, /\/api\/v1\/admin\/laboratories/);
  assert.doesNotMatch(admin, /createdDoctorCredentials\.initialPassword/);
});

test("Admin Control Centre loads its current standalone JavaScript asset, not the legacy embedded bundle", () => {
  const routeStart = worker.indexOf('if((m==="GET"||m==="HEAD")');
  const routeEnd = worker.indexOf('if(req.headers.has("Origin")', routeStart);
  const staticRoute = worker.slice(routeStart, routeEnd);
  assert.doesNotMatch(staticRoute, /p==="\/admin-centre\.js"/);
});
