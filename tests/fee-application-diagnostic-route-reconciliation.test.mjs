import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const adminUi = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");
const doctorUi = readFileSync(new URL("../public/doctor-clinic-workspace.js", import.meta.url), "utf8");
const legacyUi = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const legacyHtml = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");

test("Doctor fee changes are published with the Doctor's revision-checked weekly availability", () => {
  const start = worker.indexOf('if((p==="/api/v1/account/provider/availability/publish"');
  const end = worker.indexOf('if(p==="/api/v1/provider/register"', start);
  const route = worker.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(route, /const expectedVersion=Number\(b\.expectedVersion\)/);
  assert.match(route, /if\(practice==="telemedicine"\)/);
  assert.match(route, /INSERT INTO provider_telemedicine_fees[\s\S]*?last_token=\?/);
  assert.match(route, /UPDATE provider_clinics SET consultation_fee=\?,followup_fee=\?,effective_from=\?,effective_to=\?,practice_type='visiting'[\s\S]*?last_token=\?/);
  assert.match(route, /doctor_telemedicine_fee_updated/);
  assert.match(route, /doctor_clinic_fee_updated/);
  assert.match(route, /publishSharedAvailability\(\{provider:doctor\.id,clinic,days,normalized,replaceAll,expectedVersion,actorId:actor\.id,action:"doctor_weekly_schedule_published",extraStatements\}\)/);
  assert.match(doctorUi, /\/api\/v1\/account\/provider\/availability\/publish/);
});

test("Admin telemedicine and clinic fees share the version-checked availability batch and audit", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/availability/bulk"&&m==="POST"');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/availability"&&(m==="GET"||m==="POST"))', start);
  const route = worker.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(route, /const expectedVersion=Number\(b\.expectedVersion\)/);
  assert.match(route, /INSERT INTO provider_telemedicine_fees[\s\S]*?last_token=\?/);
  assert.match(route, /admin_telemedicine_fee_published/);
  assert.match(route, /UPDATE provider_clinics SET consultation_fee=[\s\S]*?last_token=\?/);
  assert.match(route, /admin_clinic_fee_published/);
  assert.match(route, /publishSharedAvailability\(\{provider,clinic,days,normalized,replaceAll,expectedVersion,actorId:actor\.id,action:isAdmin\?"admin_weekly_schedule_published":"doctor_weekly_schedule_published",extraStatements\}\)/);
  assert.match(adminUi, /\/api\/v1\/admin\/availability\/bulk/);
});

test("legacy Doctor fee writes are guarded and the Admin fee-write handler is fully retired", () => {
  const doctorGuard = worker.indexOf('if(p==="/api/v1/account/provider/config"&&m==="POST")return json');
  const doctorLegacy = worker.indexOf('if(p==="/api/v1/account/provider/config"&&(m==="GET"||m==="POST"))');
  const adminGuard = worker.indexOf('if(p==="/api/v1/admin/provider-telemedicine-fee"&&m==="POST")return json');
  const adminLegacy = worker.indexOf('if(p==="/api/v1/admin/provider-telemedicine-fee"&&m==="POST"){');
  assert.ok(doctorGuard >= 0 && doctorLegacy > doctorGuard);
  assert.ok(adminGuard >= 0);
  assert.equal(adminLegacy, -1, "retired Admin POST handler must not remain");
  assert.match(worker.slice(doctorGuard, doctorLegacy), /AVAILABILITY_V2_REQUIRED/);
  assert.match(worker.slice(adminGuard, adminGuard + 500), /AVAILABILITY_V2_REQUIRED/);
});

test("legacy Admin affiliation form links Doctors without submitting fee values", () => {
  assert.match(legacyHtml, /id="providerClinicForm"/);
  assert.doesNotMatch(legacyHtml, /<input name="fee"/);
  assert.match(legacyUi, /adminForm\('#providerClinicForm','\/api\/v1\/admin\/provider-clinics','#providerClinicMessage'\);/);
  assert.doesNotMatch(legacyUi, /adminForm\('#providerClinicForm'.*fee:/);
  const start = worker.indexOf('if(p==="/api/v1/admin/provider-clinics"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/config"', start);
  const route = worker.slice(start, end);
  assert.match(route, /feeSupplied\|\|followupSupplied\|\|datesSupplied/);
  assert.match(route, /AVAILABILITY_V2_REQUIRED/);
  assert.match(route, /ON CONFLICT\(provider_id,clinic_id\) DO UPDATE SET practice_type=excluded\.practice_type,is_active=excluded\.is_active/);
  assert.doesNotMatch(route, /SET consultation_fee=excluded\.consultation_fee/);
});
