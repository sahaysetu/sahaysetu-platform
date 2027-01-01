import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const laboratoryApp = readFileSync(new URL("../public/laboratory-dashboard.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const doctorAvailability = readFileSync(new URL("../public/doctor-clinic-workspace.js", import.meta.url), "utf8");
const telemedicine = readFileSync(new URL("../public/doctor-dashboard.js", import.meta.url), "utf8");
const consumerBooking = readFileSync(new URL("../public/consumer-booking.js", import.meta.url), "utf8");
const bookingOption = readFileSync(new URL("../public/booking-option-b.js", import.meta.url), "utf8");

test("Doctor schedule UI has no caller for retired single-session endpoints", () => {
  assert.doesNotMatch(app, /\/api\/v1\/account\/provider\/schedule(?:\/remove)?/);
  assert.doesNotMatch(html, /doctorScheduleForm|data-remove-schedule/);
  assert.match(doctorAvailability, /api\('\/api\/v1\/account\/provider\/config'\)/);
  assert.match(doctorAvailability, /api\('\/api\/v1\/account\/provider\/availability\/publish'/);
  assert.match(worker, /if\(p==="\/api\/v1\/account\/provider\/config"&&m==="POST"\)return json\([\s\S]*?AVAILABILITY_V2_REQUIRED/);
  assert.match(worker, /p==="\/api\/v1\/account\/provider\/availability\/publish"\|\|p==="\/api\/v1\/account\/provider\/availability"/);
});

test("Collection Agent can accept or reject a pending assigned job through the guarded API", () => {
  assert.match(app, /data-agent-decision="accept"/);
  assert.match(app, /data-agent-decision="reject"/);
  assert.match(app, /api\('\/api\/v1\/agent\/job\/respond'/);
  assert.match(app, /Your decision required|Awaiting your response/);
  const start = worker.indexOf('if(p==="/api/v1/agent/job/respond"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/admin/staff"', start);
  const route = worker.slice(start, end);
  assert.match(route, /actor\.role!=="collection_agent"/);
  assert.match(route, /j\.agent_staff_id=\?/) ;
  assert.match(route, /job\.status!=="assigned"\|\|\(job\.assignment_response\|\|"pending"\)!=="pending"/);
  assert.match(route, /assignment_response='accepted'/);
  assert.match(route, /assignment_response='rejected'/);
  assert.match(route, /agent_assignment_accepted/);
  assert.match(route, /agent_assignment_rejected/);
});

test("Collection Agent progress UI is gated on accepted assignment and matches Worker transitions", () => {
  assert.match(app, /j\.assignment_response==='accepted'&&next/);
  assert.match(app, /api\('\/api\/v1\/agent\/job\/update'/);
  const start = worker.indexOf('if(p==="/api/v1/agent/job/update"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/diagnostics/cash-payment/confirm"', start);
  const route = worker.slice(start, end);
  assert.match(route, /a\.role!=="collection_agent"/);
  assert.match(route, /job\.assignment_response!=="accepted"/);
  assert.match(route, /en_route:"assigned",arrived:"en_route",collected:"arrived"/);
  assert.match(route, /"sample_collected"/);
});

test("Patient saved-address callers match patient-only, owner-scoped Worker methods", () => {
  assert.match(app, /api\('\/api\/v1\/account\/addresses',\{method:'POST'/);
  assert.match(app, /api\('\/api\/v1\/account\/addresses'/);
  assert.match(bookingOption, /api\("\/api\/v1\/account\/addresses",\{headers:auth\(\)\}\)/);
  assert.match(bookingOption, /api\("\/api\/v1\/account\/addresses\/item",\{method:"DELETE"/);
  const start = worker.indexOf('if(p==="/api/v1/account/addresses"');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/profile-photo"', start);
  const routes = worker.slice(start, end);
  assert.match(routes, /user\.role!=="patient"/);
  assert.match(routes, /WHERE user_id=\?/);
  assert.match(routes, /m==="PATCH"\|\|m==="DELETE"/);
  assert.match(routes, /WHERE id=\? AND user_id=\?/);
});

test("Patient diagnostic cart enforces one verified laboratory and the client clears it after booking", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/diagnostic-service-cart"');
  const end = worker.indexOf('if(p==="/api/v1/account/diagnostic-cart"', start);
  const route = worker.slice(start, end);
  assert.match(route, /cartUser\.role!=="patient"/);
  assert.match(route, /s\.provider_id=\?/);
  assert.match(route, /p\.verification_status='verified'/);
  assert.match(route, /Choose up to 20 unique services from one Diagnostic Centre/);
  assert.match(app, /api\(generic\?'\/api\/v1\/account\/diagnostic-service-cart':'\/api\/v1\/account\/diagnostic-cart',\{method:'DELETE'/);
});

test("Doctor consultation callers and laboratory diagnostic transitions match role-specific Worker contracts", () => {
  for (const path of [
    "/api/v1/account/provider/consultation/acknowledge",
    "/api/v1/account/provider/consultation/start",
    "/api/v1/account/provider/consultation?reference=",
    "/api/v1/account/provider/consultation/complete",
  ]) assert.ok(telemedicine.includes(path), path);
  assert.match(telemedicine, /window\.DoctorAPI\.post/);
  assert.match(telemedicine, /window\.DoctorAPI\.get/);
  assert.match(worker, /if\(user\.role!=="doctor"\)return json\(\{ok:false,message:"Doctor accounts only\."/);
  assert.match(laboratoryApp, /data-diagnostic-status=/);
  const start = worker.indexOf('if(p==="/api/v1/account/provider/diagnostic-status"&&m==="POST")');
  const end = worker.indexOf('// Admin login is handled', start);
  const route = worker.slice(start, end);
  assert.match(route, /user\.role!=="laboratory"/);
  for (const status of ["sample_received", "sampling_done", "processing", "test_done", "report_ready"]) {
    assert.ok(route.includes(status), status);
    assert.ok(laboratoryApp.includes(status), "laboratory UI missing " + status);
  }
});

test("Patient booking idempotency resolves an accepted retry before mutable availability, price and address checks", () => {
  const start = worker.indexOf('if(p==="/api/v1/requests"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/track"', start);
  const route = worker.slice(start, end);
  const retry = route.indexOf('const sessionUser=await userFrom(req);const idempotencyKey=');
  const basicValidation = route.indexOf('if(name.length<2');
  const providerValidation = route.indexOf('if(providerId){');
  const slotCheck = route.indexOf('let appointmentSlotCapacity=1;');
  const addressCheck = route.indexOf('const savedAddressId=');
  assert.ok(retry > 0 && retry < basicValidation && retry < providerValidation && retry < slotCheck && retry < addressCheck);
  assert.match(route, /prior\.patient_user_id\|\|null\)===\(sessionUser\?\.id\|\|null/);
  assert.match(route, /idempotency_key=\?/);
  assert.match(route, /This submission key has already been used/);
  assert.match(route, /UNIQUE constraint failed|idempotency_key/);
});

test("Patient password-reset token claim, password update and session revocation are one conditional batch", () => {
  const start = worker.indexOf('if(p==="/api/v1/auth/reset-password"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/', start + 20);
  const route = worker.slice(start, end);
  assert.match(route, /env\.DB\.batch\(\[/);
  assert.match(route, /password_reset_tokens SET used_at=.*changes\(\)=1/s);
  assert.match(route, /DELETE FROM auth_sessions WHERE user_id=\?/);
  assert.match(route, /results\[1\]\?\.meta\?\.changes>0/);
  assert.match(route, /staff_password_reset_tokens SET used_at=.*changes\(\)=1/s);
  assert.match(route, /DELETE FROM staff_sessions WHERE staff_id=\?/);
});

test("Laboratory cancellation remains scoped to its verified provider and reconciles missing or existing home-collection jobs", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider/request-status"&&m==="POST")');
  const end = worker.indexOf('if(/^\\/api\\/v1\\/doctors', start);
  const route = worker.slice(start, end);
  assert.match(route, /!\["doctor","laboratory"\]\.includes\(user\.role\)/);
  assert.match(route, /if\(user\.role==="doctor"\)/);
  assert.match(route, /provider_type='laboratory'[\s\S]*\(user_id=\? OR lower\(email\)=lower\(\?\)\)/);
  assert.match(route, /WHERE sr\.reference=\? AND sr\.provider_id=\?/);
  assert.match(route, /d\.collection_method='home'/);
  assert.match(route, /NOT EXISTS\(SELECT 1 FROM collection_jobs/);
  assert.match(route, /collection_job_history\(request_ref,actor_id,old_status,new_status,note\)/);
  assert.match(route, /diagnostic_status_history/);
  assert.match(route, /await env\.DB\.batch\(statements\)/);
  const status = worker.slice(worker.indexOf('if(p==="/api/v1/account/provider/diagnostic-status"&&m==="POST")'), worker.indexOf('// Admin login is handled'));
  assert.match(status, /WHERE request_ref=\? AND lab_id=\?/);
});

test("Agent and Admin assignment rejection clear ownership, record patient-visible history and keep Admin decision atomic", () => {
  const agentStart = worker.indexOf('if(p==="/api/v1/agent/job/respond"&&m==="POST")');
  const agentEnd = worker.indexOf('if(p==="/api/v1/admin/staff"', agentStart);
  const agent = worker.slice(agentStart, agentEnd);
  assert.match(agent, /agent_assignment_rejected/);
  assert.match(agent, /status='unassigned',agent_staff_id=NULL/);
  assert.match(agent, /diagnostic_status_history\(id,request_ref,status,actor_id,actor_role,note\)/);
  const adminStart = worker.indexOf('if(p==="/api/v1/admin/collection-jobs/decision"&&m==="POST")');
  const adminEnd = worker.indexOf('if(p==="/api/v1/admin/provider-documents"', adminStart);
  const admin = worker.slice(adminStart, adminEnd);
  assert.match(admin, /await env\.DB\.batch\(statements\)/);
  assert.match(admin, /"admin_agent_assignment_"\+decision/);
  assert.match(admin, /agent_assignment_rejected/);
  assert.match(admin, /WHERE request_ref=\? AND status='assigned' AND agent_staff_id=\?/);
  assert.match(app, /Admin: Reject assignment/);
  assert.match(app, /Admin: Accept assignment/);
  assert.match(app, /reject it with a reason so Admin can reassign it/);
});

test("Collection Agent reassignment requires the current assigned identity and resets the new response to pending", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/collection-jobs/update"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/admin/collection-jobs/decision"', start);
  const route = worker.slice(start, end);
  assert.match(route, /selectedAgent\.role!=="collection_agent"/);
  assert.match(route, /a\.is_active/);
  assert.match(route, /p\.is_available/);
  assert.match(route, /training_acknowledged_at/);
  assert.match(route, /assignment_response=CASE WHEN \?=1 THEN 'pending'/);
  assert.match(route, /WHERE request_ref=\? AND status=\? AND agent_staff_id IS \?/);
  assert.match(worker.slice(worker.indexOf('if(p==="/api/v1/agent/job/respond"'), worker.indexOf('if(p==="/api/v1/admin/staff"')), /j\.agent_staff_id=\?/);
});
