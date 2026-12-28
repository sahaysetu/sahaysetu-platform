import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const adminUi = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");
const adminHtml = readFileSync(new URL("../public/admin-centre.html", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");

function route(startMarker, endMarker) {
  const start = worker.indexOf(startMarker);
  assert.notEqual(start, -1, "missing route " + startMarker);
  const end = worker.indexOf(endMarker, start);
  assert.notEqual(end, -1, "missing route boundary " + endMarker);
  return worker.slice(start, end);
}

test("Admin clinic appointment operations returns only Doctor appointments, never diagnostic bookings", () => {
  const operations = route('if(p==="/api/v1/admin/appointment-operations"&&m==="GET")', 'if(p==="/api/v1/admin/appointment-operations/clinic"&&m==="PATCH")');
  assert.match(operations, /sr\.provider_id IS NOT NULL/);
  assert.match(operations, /sr\.care_type IN \('telemedicine','in_person'\)/);
  assert.match(operations, /LEFT JOIN providers p ON p\.id=sr\.provider_id/);
});

test("Obsolete Clinic OPD sessions table is not rendered in Admin clinic workspace", () => {
  assert.doesNotMatch(adminUi, /table\('Clinic OPD sessions'/);
  assert.match(adminUi, /table\('Saved clinic closures'/);
});

test("Admin Doctor availability opens the same shared Doctor availability engine for a selected Doctor", () => {
  assert.match(adminUi, /id="adminAvailabilityDoctor"/);
  assert.match(adminUi, /window\.DoctorAvailabilityAdminContext/);
  assert.match(adminUi, /window\.loadDoctorClinicWorkspace\(\)/);
  assert.match(adminHtml, /doctor-clinic-workspace\.js/);
  assert.match(adminUi, /\/api\/v1\/admin\/availability\/bulk/);
  assert.match(adminUi, /\/api\/v1\/admin\/doctor-availability\/config/);
  assert.match(worker, /if\(p==="\/api\/v1\/admin\/doctor-availability\/config"&&m==="GET"\)/);
  assert.match(worker, /if\(p==="\/api\/v1\/admin\/doctor-availability\/exceptions\/delete"&&m==="POST"\)/);
  assert.match(worker, /admin_doctor_schedule_exception_deleted/);
});

test("Admin clinic workspace loads and renders sessions, closures and Doctor exceptions", () => {
  for (const endpoint of [
    "/api/v1/admin/clinic-sessions",
    "/api/v1/admin/clinic-closures",
    "/api/v1/admin/doctor-exceptions"
  ]) assert.ok(adminUi.includes(endpoint), "missing Admin data endpoint " + endpoint);

  for (const control of [
    "data-session-edit", "data-session-deactivate",
    "data-closure-edit", "data-closure-remove"
  ]) assert.ok(adminUi.includes(control), "missing lifecycle control " + control);
});

test("Staff Admin is not shown Super Admin-only closure and Doctor-exception mutations", () => {
  assert.match(adminUi, /role==='super_admin'\?'<button type="button" data-closure-edit=/);
  assert.doesNotMatch(adminUi, /data-exception-edit=/);
  assert.doesNotMatch(adminUi, /data-exception-remove=/);
  const closureUpdate = route('if(p==="/api/v1/admin/clinic-closures/update"', 'if(p==="/api/v1/admin/clinic-closures/deactivate"');
  const exceptionUpdate = route('if(p==="/api/v1/admin/doctor-exceptions/update"', 'if(p==="/api/v1/admin/doctor-exceptions/deactivate"');
  assert.match(closureUpdate, /requireAdmin\(true\)/);
  assert.match(exceptionUpdate, /requireAdmin\(true\)/);
});

test("Clinic OPD session edit and deactivation are appointment-conflict guarded and audited", () => {
  const update = route('if(p==="/api/v1/admin/clinic-sessions"&&m==="PATCH")', 'if(p==="/api/v1/admin/clinic-sessions/deactivate"');
  const deactivate = route('if(p==="/api/v1/admin/clinic-sessions/deactivate"', 'if(p==="/api/v1/admin/clinic-closures"&&m==="GET")');
  assert.match(update, /requireAdmin\(true\)/);
  assert.match(update, /EXISTS\(SELECT 1 FROM service_requests/);
  assert.match(update, /NOT \(\(/);
  assert.match(update, /clinic_opd_session_updated/);
  assert.match(update, /await env\.DB\.batch\(/);
  assert.match(deactivate, /NOT EXISTS\(SELECT 1 FROM service_requests/);
  assert.match(deactivate, /clinic_opd_session_deactivated/);
  assert.match(deactivate, /await env\.DB\.batch\(/);
  assert.match(adminUi, /\/api\/v1\/admin\/clinic-sessions['"],\{method:'PATCH'/);
  assert.match(adminUi, /\/api\/v1\/admin\/clinic-sessions\/deactivate/);
});

test("Creating a clinic closure or Doctor exception refreshes the saved-record list", () => {
  const closureCreate = adminUi.slice(adminUi.indexOf("const form=e.target.closest('#clinicClosureForm')"), adminUi.indexOf("const form=e.target.closest('#doctorExceptionForm')"));
  const exceptionCreate = adminUi.slice(adminUi.indexOf("const form=e.target.closest('#doctorExceptionForm')"), adminUi.indexOf("const form=e.target.closest('#newStaffForm')"));
  assert.match(closureCreate, /form\.reset\(\);await load\(\);\$\('#dashboardStatus'\)\.textContent='Clinic closure saved/);
  assert.match(exceptionCreate, /form\.reset\(\);await load\(\);\$\('#dashboardStatus'\)\.textContent='Doctor exception saved/);
});

test("Clinic closure edit and removal are protected, appointment-conflict guarded and audited", () => {
  const update = route('if(p==="/api/v1/admin/clinic-closures/update"', 'if(p==="/api/v1/admin/clinic-closures/deactivate"');
  const remove = route('if(p==="/api/v1/admin/clinic-closures/deactivate"', 'if(p==="/api/v1/admin/doctor-exceptions"&&m==="GET")');
  assert.match(update, /requireAdmin\(true\)/);
  assert.match(update, /NOT EXISTS\(SELECT 1 FROM service_requests/);
  assert.match(update, /clinic_opd_closure_updated/);
  assert.match(update, /await env\.DB\.batch\(/);
  assert.match(remove, /requireAdmin\(true\)/);
  assert.match(remove, /clinic_opd_closure_removed/);
  assert.match(remove, /await env\.DB\.batch\(/);
  assert.match(adminUi, /\/api\/v1\/admin\/clinic-closures\/update/);
  assert.match(adminUi, /\/api\/v1\/admin\/clinic-closures\/deactivate/);
});

test("Doctor exception edit and removal are protected, appointment-conflict guarded and audited", () => {
  const update = route('if(p==="/api/v1/admin/doctor-exceptions/update"', 'if(p==="/api/v1/admin/doctor-exceptions/deactivate"');
  const remove = route('if(p==="/api/v1/admin/doctor-exceptions/deactivate"', 'if(p==="/api/v1/admin/availability"');
  assert.match(update, /requireAdmin\(true\)/);
  assert.match(update, /NOT EXISTS\(SELECT 1 FROM service_requests/);
  assert.match(update, /doctor_opd_exception_updated/);
  assert.match(update, /await env\.DB\.batch\(/);
  assert.match(remove, /requireAdmin\(true\)/);
  assert.match(remove, /doctor_opd_exception_removed/);
  assert.match(remove, /await env\.DB\.batch\(/);
  assert.match(adminUi, /\/api\/v1\/admin\/doctor-exceptions\/update/);
  assert.match(adminUi, /\/api\/v1\/admin\/doctor-exceptions\/deactivate/);
});

test("Patient create-account, sign-in, forgot-password and reset-password forms are wired end to end", () => {
  for (const id of ["registerForm", "loginForm", "forgotPasswordForm", "resetPasswordForm", "showLoginForm", "showForgotPasswordForm"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing patient auth control " + id);
  }
  assert.match(html, /src="\/app\.js/);
  for (const endpoint of ["/api/v1/auth/register", "/api/v1/auth/login", "/api/v1/auth/forgot-password", "/api/v1/auth/reset-password"]) {
    assert.ok(app.includes(endpoint), "missing frontend auth handler " + endpoint);
    assert.ok(worker.includes('if(p==="' + endpoint + '"'), "missing Worker auth route " + endpoint);
  }
});

test("Collection Agent application is separate from sign-in and requires Admin approval before login", () => {
  assert.match(html, /id="agentApplyForm"/);
  assert.match(html, /Create collection-agent account/);
  assert.match(html, /id="showAgentRegister"/);
  assert.match(html, /id="agentLoginForm"/);
  assert.match(app, /#agentApplyForm['"]\)\.addEventListener\('submit'/);
  assert.match(app, /\/api\/v1\/agent\/apply/);
  const apply = route('if(p==="/api/v1/agent/apply"&&m==="POST")', 'if(p==="/api/v1/admin/agent-applications"');
  assert.match(apply, /INSERT INTO collection_agent_applications/);
  assert.match(apply, /status:"pending"/);
  const login = route('if(p==="/api/v1/staff/login"&&m==="POST")', 'if(p==="/api/v1/staff/logout"');
  assert.match(login, /FROM staff_accounts WHERE email=\? AND is_active=1/);
  assert.match(worker, /if\(p==="\/api\/v1\/admin\/agent-applications\/review"&&m==="POST"\)/);
});

test("Admin clinic lifecycle UI payloads match the Worker update contracts", () => {
  const clickHandlers = adminUi.slice(
    adminUi.indexOf("const closureEdit=e.target.closest('[data-closure-edit]')"),
    adminUi.indexOf("const photoButton=e.target.closest")
  );
  const sessionEdit = clickHandlers.slice(
    clickHandlers.indexOf("const edit=e.target.closest('[data-session-edit]')"),
    clickHandlers.indexOf("const photoButton=e.target.closest")
  );
  assert.match(sessionEdit, /clinicId:item\.clinic_id/);
  assert.match(sessionEdit, /weekday:Number\(weekday\)/);
  assert.match(sessionEdit, /sessionName,startTime,endTime,slotCapacity:Number\(slotCapacity\)/);

  const closureEdit = clickHandlers.slice(
    clickHandlers.indexOf("const closureEdit=e.target.closest"),
    clickHandlers.indexOf("const closureRemove=e.target.closest")
  );
  assert.match(closureEdit, /clinicId,closureDate,startTime,endTime,note/);

  const exceptionEdit = clickHandlers.slice(
    clickHandlers.indexOf("const exceptionEdit=e.target.closest"),
    clickHandlers.indexOf("const exceptionRemove=e.target.closest")
  );
  assert.match(exceptionEdit, /providerId,clinicId,exceptionDate,exceptionType,startTime,endTime,note/);

  const sessionRoute = route('if(p==="/api/v1/admin/clinic-sessions"&&m==="PATCH")', 'if(p==="/api/v1/admin/clinic-sessions/deactivate"');
  const closureRoute = route('if(p==="/api/v1/admin/clinic-closures/update"', 'if(p==="/api/v1/admin/clinic-closures/deactivate"');
  const exceptionRoute = route('if(p==="/api/v1/admin/doctor-exceptions/update"', 'if(p==="/api/v1/admin/doctor-exceptions/deactivate"');
  for (const field of ["clinicId", "weekday", "startTime", "endTime", "sessionName", "slotCapacity"]) {
    assert.ok(sessionRoute.includes("b." + field[0].toLowerCase() + field.slice(1)), "Worker session contract missing " + field);
  }
  for (const field of ["clinicId", "closureDate", "startTime", "endTime", "note"]) {
    assert.ok(closureRoute.includes("b." + field[0].toLowerCase() + field.slice(1)), "Worker closure contract missing " + field);
  }
  for (const field of ["providerId", "clinicId", "exceptionDate", "exceptionType", "startTime", "endTime", "note"]) {
    assert.ok(exceptionRoute.includes("b." + field[0].toLowerCase() + field.slice(1)), "Worker exception contract missing " + field);
  }
});
