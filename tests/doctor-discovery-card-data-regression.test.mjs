import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const admin = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");

test("doctor directory exposes the active Admin-managed teleconsultation fee and clinic fees", () => {
  const start = worker.indexOf('if(p==="/api/v1/doctors"&&m==="GET"){');
  const end = worker.indexOf('if(p==="/api/v1/featured-diagnostics"&&m==="GET"){', start);
  assert.ok(start >= 0 && end > start, "Doctor directory route must exist");
  const route = worker.slice(start, end);
  assert.ok(route.includes("telemedicine_fee_paise"));
  assert.ok(route.includes("telemedicine_enabled"));
  assert.ok(route.includes("LEFT JOIN provider_telemedicine_fees"));
  assert.ok(route.includes("pc.consultation_fee"));
});

test("Doctor discovery cards show selected-date availability without exposing consultation fees or booking controls", () => {
  const start = app.indexOf("function renderDoctorCard(x,index){");
  const end = app.indexOf("function openDoctorBooking(", start);
  assert.ok(start >= 0 && end > start, "Doctor card renderer must exist");
  const card = app.slice(start, end);
  assert.ok(!card.includes("telemedicine_fee_paise"));
  assert.ok(!card.includes("Clinic Consultation"));
  assert.ok(!card.includes("doctor-card-fees"));
  assert.ok(card.includes("Available on selected date:"));
  assert.ok(card.includes("Teleconsultation"));
  assert.ok(card.includes("In-clinic"));
  assert.ok(card.includes("In-clinic"));
  assert.ok(card.includes("Book appointment"));
  assert.ok(card.includes("Special interests"));
  assert.ok(!card.includes("doctor-card-clinic-count"));
});

test("Super Admin can enter special interests when creating a Doctor profile", () => {
  assert.ok(admin.includes('name="description" maxlength="600" placeholder="e.g. Interventional Cardiology"'));
});
