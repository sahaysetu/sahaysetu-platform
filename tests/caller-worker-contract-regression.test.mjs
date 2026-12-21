import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const doctorAvailability = readFileSync(new URL("../public/doctor-clinic-workspace.js", import.meta.url), "utf8");
const telemedicine = readFileSync(new URL("../public/telemedicine.js", import.meta.url), "utf8");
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
  assert.match(route, /actor\.role!=="collection_agent"/);
  assert.match(route, /job\.assignment_response!=="accepted"/);
  assert.match(route, /en_route:"assigned",arrived:"en_route",collected:"arrived"/);
  assert.match(route, /"sample_collected"/);
});

test("Patient saved-address callers match patient-only, owner-scoped Worker methods", () => {
  assert.match(app, /api\('\/api\/v1\/account\/addresses',\{method:'POST'/);
  assert.match(app, /api\('\/api\/v1\/account\/addresses'/);
  assert.match(bookingOption, /api\("\/api\/v1\/account\/addresses"\)/);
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
  const start = worker.indexOf('if(p==="/api/v1/account/diagnostic-cart"');
  const end = worker.indexOf('if(p==="/api/v1/requests"', start);
  const route = worker.slice(start, end);
  assert.match(route, /cartUser\.role!=="patient"/);
  assert.match(route, /t\.lab_id=\?/);
  assert.match(route, /p\.verification_status='verified'/);
  assert.match(route, /A cart can contain up to 20 unique tests from one laboratory/);
  assert.match(app, /api\('\/api\/v1\/account\/diagnostic-cart',\{method:'DELETE'/);
});

test("Doctor consultation callers and laboratory diagnostic transitions match role-specific Worker contracts", () => {
  for (const path of [
    "/api/v1/account/provider/consultation/acknowledge",
    "/api/v1/account/provider/consultation/start",
    "/api/v1/account/provider/consultation?reference=",
    "/api/v1/account/provider/consultation/complete",
  ]) assert.ok(telemedicine.includes(path), path);
  assert.match(telemedicine, /Authorization:'Bearer '/);
  assert.match(worker, /if\(user\.role!=="doctor"\)return json\(\{ok:false,message:"Doctor accounts only\."/);
  assert.match(app, /data-diagnostic-status=/);
  const start = worker.indexOf('if(p==="/api/v1/account/provider/diagnostic-status"&&m==="POST")');
  const end = worker.indexOf('// Admin login is handled', start);
  const route = worker.slice(start, end);
  assert.match(route, /user\.role!=="laboratory"/);
  for (const status of ["sample_received", "sampling_done", "processing", "test_done", "report_ready"]) {
    assert.ok(route.includes(status), status);
    assert.ok(app.includes(status), "laboratory UI missing " + status);
  }
});
