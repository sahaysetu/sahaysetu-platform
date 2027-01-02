import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const deployedV112 = readFileSync(new URL("../recovery/deployed-worker-v112/worker.js", import.meta.url), "utf8");
const lifecycleTests = readFileSync(new URL("./admin-clinic-agent-lifecycle-regression.test.mjs", import.meta.url), "utf8");
const securityTests = readFileSync(new URL("./admin-security-financial-regression.test.mjs", import.meta.url), "utf8");
const feeTests = readFileSync(new URL("./fee-application-diagnostic-route-reconciliation.test.mjs", import.meta.url), "utf8");

function routeKeys(source) {
  const pattern = /if\s*\(\s*p\s*={1,3}\s*["']([^"']+)["']\s*&&\s*m\s*={1,3}\s*["']([^"']+)["']/g;
  return new Set([...source.matchAll(pattern)].map((match) => match[2] + " " + match[1]));
}

function allTestTitles(source) {
  return [...source.matchAll(/test\(["'`]([^"'`]+)["'`]/g)].map((match) => match[1]);
}

const baselineRoutes = routeKeys(deployedV112);
const candidateRoutes = routeKeys(worker);
const addedRoutes = [...candidateRoutes].filter((route) => !baselineRoutes.has(route)).sort();

test("candidate Worker retains every explicit v112 route/method condition", () => {
  const intentionallyRetired = new Set([
    "GET /api/v1/admin/clinic-sessions",
    "POST /api/v1/admin/clinic-sessions",
    "PATCH /api/v1/admin/clinic-sessions",
    "POST /api/v1/admin/clinic-sessions/deactivate",
    "PATCH /api/v1/admin/appointment-operations/clinic",
  ]);
  const missing = [...baselineRoutes].filter((route) => !candidateRoutes.has(route) && !intentionallyRetired.has(route));
  assert.deepEqual(missing, [], "Only the explicitly retired Clinic OPD session routes may disappear.");
});

test("candidate-only route conditions are limited to the documented V2 lifecycle additions", () => {
  assert.deepEqual(addedRoutes, [
    "DELETE /api/v1/admin/diagnostic-centre-foundation/branches",
    "DELETE /api/v1/admin/diagnostic-centre-foundation/service-definitions",
    "DELETE /api/v1/admin/diagnostic-centre-foundation/services",
    "GET /api/v1/account/provider/config",
    "GET /api/v1/account/provider/diagnostic-centre-workspace",
    "GET /api/v1/account/provider/diagnostic-schedule",
    "GET /api/v1/account/receipts",
    "GET /api/v1/admin/appointment-terms",
    "GET /api/v1/admin/diagnostic-centre-foundation",
    "GET /api/v1/admin/diagnostic-schedules",
    "GET /api/v1/admin/doctor-availability/config",
    "GET /api/v1/admin/doctor-specialties",
    "GET /api/v1/admin/service-receipts",
    "GET /api/v1/admin/staff/permissions",
    "GET /api/v1/agent/account/export",
    "GET /api/v1/appointment-terms",
    "GET /api/v1/diagnostic-departments",
    "GET /api/v1/diagnostic-departments/tests",
    "GET /api/v1/diagnostic-services/availability",
    "GET /api/v1/diagnostic-services/search",
    "GET /api/v1/doctor-clinic-directory",
    "GET /api/v1/doctor-specialties",
    "GET /api/v1/location/reverse",
    "PATCH /api/v1/admin/diagnostic-centre-foundation/service-definitions",
    "PATCH /api/v1/admin/doctor-specialties",
    "POST /api/v1/account/diagnostic-group-clarification",
    "POST /api/v1/account/provider/appointment-journey",
    "POST /api/v1/account/provider/config",
    "POST /api/v1/account/provider/consultation/end",
    "POST /api/v1/account/provider/diagnostic-complete",
    "POST /api/v1/account/provider/diagnostic-group-status",
    "POST /api/v1/account/provider/service-not-completed",
    "POST /api/v1/admin/account-recovery-requests/delete",
    "POST /api/v1/admin/account-recovery-requests/reject",
    "POST /api/v1/admin/appointment-coordination/reschedule",
    "POST /api/v1/admin/appointment-terms",
    "POST /api/v1/admin/clinic-closures/deactivate",
    "POST /api/v1/admin/clinic-closures/update",
    "POST /api/v1/admin/diagnostic-centre-foundation/branches",
    "POST /api/v1/admin/diagnostic-centre-foundation/departments",
    "POST /api/v1/admin/diagnostic-centre-foundation/equipment",
    "POST /api/v1/admin/diagnostic-centre-foundation/requirements",
    "POST /api/v1/admin/diagnostic-centre-foundation/review",
    "POST /api/v1/admin/diagnostic-centre-foundation/service-definitions",
    "POST /api/v1/admin/diagnostic-centre-foundation/services",
    "POST /api/v1/admin/diagnostic-exceptions/resolve",
    "POST /api/v1/admin/diagnostic-groups/exception",
    "POST /api/v1/admin/diagnostic-groups/state",
    "POST /api/v1/admin/diagnostic-schedules/publish",
    "POST /api/v1/admin/diagnostic-schedules/withdraw",
    "POST /api/v1/admin/doctor-availability/exceptions/delete",
    "POST /api/v1/admin/doctor-exceptions/deactivate",
    "POST /api/v1/admin/doctor-exceptions/update",
    "POST /api/v1/admin/doctor-specialties",
    "POST /api/v1/admin/doctors",
    "POST /api/v1/admin/payments/confirm",
    "POST /api/v1/admin/service-refunds",
    "POST /api/v1/admin/staff/permissions",
    "POST /api/v1/agent/account/closure-request",
    "POST /api/v1/diagnostic-fulfilment-group/complete",
    "POST /api/v1/diagnostic-services/book",
    "PUT /api/v1/admin/diagnostic-centre-foundation/branches",
    "PUT /api/v1/admin/diagnostic-centre-foundation/services"
 ]);
  for (const route of addedRoutes) {
    const [method, path] = route.split(" ");
    assert.ok(worker.includes('p==="' + path + '"') && worker.includes('m==="' + method + '"'), route);
  }
});

test("changed Admin and Doctor lifecycle route families have named regression coverage", () => {
  const titles = [...allTestTitles(lifecycleTests), ...allTestTitles(securityTests), ...allTestTitles(feeTests)];
  const required = [
    "retired Clinic OPD session creation route and table writes are absent",
    "Admin clinic workspace has no obsolete OPD session editing controls or PATCH caller",
    "in-person appointment safety is enforced by Doctor availability and clinic closures",
    "clinic closures and Doctor exceptions remain appointment-safe scheduling safeguards",
    "clinic closure update and removal are Admin-gated, audited and appointment-safe",
    "Doctor exception update and removal are Admin-gated and protect existing appointments",
    "clinic closures and Doctor exceptions validate future calendar dates and valid time ranges",
    "clinic update checks the conditional write and only audits a changed clinic",
    "clinic verification and audit are atomic and only record a new verification",
    "clinic slots use Doctor-published clinic schedules and Doctor capacity",
    "privacy request list and review require Super Admin at the API boundary",
    "patient anonymisation, request completion and audit are committed in one D1 batch",
    "provider document decision and audit are atomic and conditional on pending status",
    "staff deactivation, session revocation and audit are one conditional batch",
    "staff deactivation audit is recorded even when there are no active sessions",
    "staff account creation and audit are atomic",
    "provider application approval and rejection are atomic, conditional and actor-attributed",
    "collection-agent approval and rejection are conditional on the pending application transition",
    "diagnostic test offer creation inserts catalogue, offer and actor audit in one D1 batch",
    "diagnostic package creation validates distinct active same-lab tests and commits all links with audit",
    "lab offer update audit is conditional on the offer row changing",
    "diagnostic package update and audit are conditional in one batch",
    "legacy Admin telemedicine fee writes are retired in favour of versioned availability publication",
    "legacy provider-clinic affiliation cannot bypass versioned fee publication",
  ];
  const missing = required.filter((title) => !titles.includes(title));
  assert.deepEqual(missing, [], "Changed route family lacks a named regression test.");
});

test("fee route reconciliation tests cover the version-checked Doctor and Admin publication boundaries", () => {
  const titles = allTestTitles(feeTests);
  assert.ok(titles.includes("Doctor fee changes are published with the Doctor"));
  assert.ok(titles.includes("Admin telemedicine and clinic fees share the version-checked availability batch and audit"));
  assert.ok(titles.includes("legacy Doctor fee writes are guarded and the Admin fee-write handler is fully retired"));
  assert.ok(titles.includes("legacy Admin affiliation form links Doctors without submitting fee values"));
});

test("remaining v112 semantic route deltas map to dedicated regression coverage", () => {
  const titles = allTestTitles(securityTests);
  assert.ok(titles.includes("clinic-wide Doctor exceptions apply to every affiliated clinic and are loaded by both slot paths"));
  assert.ok(titles.includes("telemedicine stale version rejection cannot revoke the previously valid prescription link"));
  assert.ok(titles.includes("provider home-collection cancellation reconciles the diagnostic order even without a collection-job row"));
  assert.ok(titles.includes("Admin home-collection cancellation reconciles diagnostic tracking when the optional job row is missing"));
  assert.ok(worker.includes("AND (clinic_id=? OR clinic_id IS NULL)"));
  assert.ok(worker.includes("UPDATE telemedicine_record_versions SET revoked_at=COALESCE(revoked_at,datetime('now')) WHERE request_ref IN (SELECT reference FROM service_requests WHERE patient_user_id=?)"));
  assert.ok(worker.includes("AND NOT EXISTS(SELECT 1 FROM collection_jobs WHERE request_ref=? AND status NOT IN ('cancelled'))"));
});

test("diagnostic schedule withdrawal is Super Admin-only, audited and preserves existing bookings", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/diagnostic-schedules/withdraw"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/admin/diagnostic-schedules/publish"&&m==="POST"){', start);
  assert.ok(start >= 0 && end > start, "withdrawal route must be dispatched before schedule publication");
  const route = worker.slice(start, end);
  assert.ok(route.includes("requireAdmin(true)"), "withdrawal must require Super Admin");
  assert.ok(route.includes("['visit','home','all']") || route.includes('["visit","home","all"]'), "withdrawal must support one or both methods");
  assert.ok(route.includes("status='superseded'"), "withdrawal must preserve historical revisions");
  assert.ok(route.includes("diagnostic_schedule_withdrawn"), "withdrawal must be audited");
  assert.ok(!/DELETE\s+FROM\s+(service_requests|diagnostic_orders)/i.test(route), "withdrawal must not delete or cancel existing bookings");
});

test("Admin diagnostic schedule UI exposes edit and scoped/all withdrawal controls", () => {
  const admin = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");
  assert.ok(admin.includes("data-schedule-edit"), "published schedules must expose an edit action");
  assert.ok(admin.includes("data-schedule-remove"), "published schedules must expose withdrawal actions");
  assert.ok(admin.includes("data-schedule-remove=\"all\""), "Admin must be able to withdraw all availability");
  assert.ok(admin.includes("/api/v1/admin/diagnostic-schedules/withdraw"), "withdrawal UI must call the guarded Worker endpoint");
  assert.ok(admin.includes("Loaded current published settings"), "editing must load the current published schedules into the form");
});

test("diagnostic checkout keeps fulfilment, availability and patient authentication inside one dialog", () => {
  const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  const formStart = html.indexOf('<form id="requestForm"');
  const form = html.slice(formStart, html.indexOf("</form>", formStart));
  assert.ok(form.indexOf('id="collectionMethodWrap"') < form.indexOf('id="preferredDateWrap"'), "collection method must appear before date/time availability");
  assert.ok(app.includes("collectionSelect.addEventListener('change',toggleConsent)"), "changing fulfilment method must run the shared checkout refresh");
  const consent = app.slice(app.indexOf("function toggleConsent()"), app.indexOf("let genericAvailabilityByService"));
  assert.ok(consent.includes("if(diagnostic)refreshSlots()"), "the shared checkout refresh must run after the fulfilment method changes");
  const availability = app.slice(app.indexOf("async function refreshSlots()"), app.indexOf("careSelect.addEventListener('change',toggleConsent"));
  assert.ok(availability.includes("if(isGenericDiagnosticCart())") && availability.includes("await refreshGenericAvailability()") && availability.includes("refreshGenericServiceDates()"), "generic services reload method-specific availability while legacy tests retain their published schedule path");
  const submitHandler = app.slice(app.indexOf("function continueDiagnosticCheckout()"), app.indexOf("$('#checkoutLogin').addEventListener('submit'"));
  assert.ok(submitHandler.includes("if(accountToken&&accountUser?.role==='patient'){showDiagnosticCheckoutReview();return}showDiagnosticCheckoutAuth()"), "signed-in patients skip login; guests see in-dialog login/register immediately after Submit");
  assert.ok(submitHandler.includes("diagnosticSubmitButton.addEventListener('click'"), "visible Submit button directly invokes the checkout transition");
  const booking = app.slice(app.indexOf("async function submitDiagnosticBooking()"), app.indexOf("$('#requestForm').addEventListener('submit'"));
  assert.ok(booking.includes("showDiagnosticCheckoutAuth();return"), "guest patients must authenticate inside checkout before booking submission");
  assert.ok(booking.includes("guest:'+b.patientPhone"), "guest bookings must have a stable phone-scoped retry key");
  assert.ok(booking.includes("if(accountToken&&accountUser?.role==='patient'"), "profile matching remains enforced for signed-in patients");
  const login = app.slice(app.indexOf("$('#checkoutLogin').addEventListener('submit'"), app.indexOf("$('#checkoutRegister').addEventListener('submit'"));
  const register = app.slice(app.indexOf("$('#checkoutRegister').addEventListener('submit'"), app.indexOf("$('#trackForm').addEventListener('submit'"));
  assert.ok(login.includes("activateDiagnosticCheckoutPatient(d.user,d.token)") && !login.includes("loadAccount("), "login must restore the patient session without opening the background dashboard");
  assert.ok(register.includes("activateDiagnosticCheckoutPatient(d.user,d.token)") && !register.includes("loadAccount("), "registration must continue within checkout without opening the background dashboard");
  assert.ok(app.includes("diagnosticCheckoutShell.append($('#unifiedCheckoutAccess'))"), "login and registration must be rendered inside the checkout dialog");
  assert.ok(app.includes("function keepDiagnosticCheckoutModalOpen()"), "auth transition must explicitly reparent the patient account section into the modal");
  assert.ok(app.includes("position:fixed;inset:0;z-index:2147483000"), "checkout and account steps must use a fixed top-layer overlay");
  assert.ok(app.includes("display:none;align-items:center;justify-content:center"), "checkout overlay must be hidden with explicit display:none before opening");
  assert.ok(app.includes("node.style.display=visible?display:'none'"), "each checkout step must use explicit display state as well as hidden attributes");
  assert.ok(app.includes("setDiagnosticCheckoutPanel($('#unifiedCheckoutAccess'),true,'block')"), "guest login and registration must be explicitly shown inside the overlay");
  assert.ok(app.includes("setDiagnosticCheckoutOpen(false)"), "closing checkout must hide the overlay and restore background scrolling");
  assert.ok(!app.includes("diagnosticCheckoutDialog.close()"), "checkout is a fixed div overlay and must not call the native dialog close method");
});


test("Admin appointment rescheduling converts slot-capacity and overlap trigger failures into clear conflicts", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/appointment-coordination/reschedule"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/admin/requests"&&m==="GET"){', start);
  const route = worker.slice(start, end);
  assert.ok(start >= 0 && end > start, "Admin reschedule route must be present");
  assert.match(route, /detail\.includes\("OPD appointment slot capacity reached"\)/);
  assert.match(route, /code:"APPOINTMENT_SLOT_CAPACITY_REACHED"/);
  assert.match(route, /detail\.includes\("Appointment time overlaps an existing booking"\)/);
  assert.match(route, /code:"APPOINTMENT_SLOT_CONFLICT"/);
  assert.match(route, /No appointment changes were saved/);
});


test("Doctor consultation completion is terminal and requires an Admin-confirmed appointment", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider/appointment-journey"&&m==="POST"){');
  const end = worker.indexOf('// Admin controls refunds', start);
  const route = worker.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(route, /booking\.status!=="confirmed"/);
  assert.match(route, /UPDATE service_requests SET status='completed'/);
  assert.match(route, /event_key IN \('appointment_done','consultation_completed'\)/);
  assert.match(route, /Completed appointments cannot be reopened or rescheduled/);
});

test("Admin rescheduling rejects completed consultation events, including stale request statuses", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/appointment-coordination/reschedule"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/admin/requests"&&m==="GET"){', start);
  const route = worker.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(route, /const completedEvent=await env\.DB\.prepare/);
  assert.match(route, /event_key IN \('appointment_done','consultation_completed'\)/);
  assert.match(route, /AND NOT EXISTS\(SELECT 1 FROM service_lifecycle_events/);
});

test("Customer appointment timeline does not let a later reschedule override consultation completion", () => {
  const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
  assert.match(app, /rescheduledAfterCompletion/);
  assert.match(app, /const rescheduled=done\?null/);
  assert.match(app, /label:'Appointment Rescheduled'/);
  assert.match(app, /rescheduleEvents\.length\?/);
  assert.match(app, /Original appointment:/);
  assert.match(app, /Replacement appointment:/);
  assert.match(app, /rescheduleData\.previousDate/);
  assert.match(app, /rescheduleData\.newDate/);
});


test("Video consultation end is not treated as final completion until the clinical record is issued", () => {
  const endStart = worker.indexOf('if(p==="/api/v1/account/provider/consultation/end"&&m==="POST"){');
  const completeStart = worker.indexOf('if(p==="/api/v1/account/provider/consultation/complete"&&m==="POST"){');
  const endRoute = worker.slice(endStart, completeStart);
  const completeEnd = worker.indexOf('if(p==="/api/v1/account/provider/request-status"&&m==="POST"){', completeStart);
  const completeRoute = worker.slice(completeStart, completeEnd);
  assert.ok(endStart >= 0 && completeStart > endStart && completeEnd > completeStart);
  assert.match(endRoute, /"consultation_ended","Consultation Ended"/);
  assert.doesNotMatch(endRoute, /"consultation_completed","Consultation Completed"/);
  assert.match(completeRoute, /consultation_ended_at/);
  assert.match(completeRoute, /UPDATE service_requests SET status='completed'/);
  assert.match(completeRoute, /"consultation_completed","Consultation Completed"/);
  assert.match(completeRoute, /results\[7\].*meta\?\.changes/);
});

test("Doctor and Laboratory dashboard asset handlers request canonical extensionless static paths", () => {
  assert.ok(worker.includes('doctorAssetUrl.pathname="/doctor-dashboard"'), "Doctor route must fetch the canonical extensionless asset path");
  assert.ok(worker.includes('laboratoryAssetUrl.pathname="/laboratory-dashboard"'), "Laboratory route must fetch the canonical extensionless asset path");
});
