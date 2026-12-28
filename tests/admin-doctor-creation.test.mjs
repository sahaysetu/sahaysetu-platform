import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const admin = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");
const adminPage = readFileSync(new URL("../public/admin-centre.html", import.meta.url), "utf8");

test("Admin Doctor creation is Super Admin-only and creates an unpublished account", () => {
  const route = worker.slice(worker.indexOf('if(p==="/api/v1/admin/doctors"'), worker.indexOf('if(p==="/api/v1/admin/providers"&&m==="GET")'));
  assert.match(route, /requireAdmin\(true\)/);
  assert.match(route, /INSERT INTO users[\s\S]*?'doctor'/);
  assert.match(route, /INSERT INTO providers[\s\S]*?'doctor'[\s\S]*?'pending',0/);
  assert.match(route, /initialPassword/);
  assert.match(route, /doctor_account_created_by_admin/);
  assert.match(route, /DOCTOR_EMAIL_EXISTS/);
});

test("Admin Doctor form captures required professional details and calls the protected endpoint", () => {
  assert.match(adminPage, /src="\/admin-centre\.js/);
  assert.match(admin, /id="newDoctorForm"/);
  for (const field of ["name", "email", "phone", "locality", "specialty", "qualification", "registration", "experienceYears"]) {
    assert.match(admin, new RegExp('name="'+field+'"'));
  }
  assert.match(admin, /\/api\/v1\/admin\/doctors/);
  assert.match(admin, /Initial sign-in details · shown once/);
  assert.match(admin, /verified private channel/);
});

test("Admin Control Centre loads its current standalone JavaScript asset, not the legacy embedded bundle", () => {
  const routeStart = worker.indexOf('if((m==="GET"||m==="HEAD")');
  const routeEnd = worker.indexOf('if(req.headers.has("Origin")', routeStart);
  const staticRoute = worker.slice(routeStart, routeEnd);
  assert.doesNotMatch(staticRoute, /p==="\/admin-centre\.js"/);
});
