import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");

test("doctor appointments require a patient account only at final submission", () => {
  const start = worker.indexOf('if(p==="/api/v1/requests"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/account/addresses"', start);
  assert.ok(start >= 0 && end > start);
  const route = worker.slice(start, end);
  assert.ok(route.includes('code:"PATIENT_AUTH_REQUIRED"'));
  assert.ok(route.includes('sessionUser.role!=="patient"'));
  const booking = app.slice(app.indexOf("function openDoctorBooking("), app.indexOf("function openClinicDoctorProfile("));
  assert.ok(booking.indexOf("showAuth()") > booking.indexOf("state.payload="));
  assert.ok(booking.includes("showSummary()"));
});

test("appointment form requires customer-entered demographics and address without height or weight", () => {
  const start = worker.indexOf('if(p==="/api/v1/requests"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/account/addresses"', start);
  const route = worker.slice(start, end);
  for (const field of ["patient_age", "patient_sex", "service_address_snapshot"]) {
    assert.ok(route.includes(field), "Missing booking persistence field: " + field);
  }
  assert.ok(route.includes("patientAge"));
  assert.ok(route.includes("patientSex"));
  assert.ok(route.includes("patientAddress"));
  assert.ok(route.includes("addressSnapshot.length<5"));
  assert.ok(!route.includes("patientHeightCm<30"));
  assert.ok(!route.includes("patientWeightKg<1"));
  assert.ok(!route.includes('if(sessionUser&&(name!==sessionUser.display_name||phone!==sessionUser.phone))'));
});

test("booking draft remains in the same popup while customers sign in or create an account", () => {
  const booking = app.slice(app.indexOf("function openDoctorBooking("), app.indexOf("function openClinicDoctorProfile("));
  assert.ok(booking.includes("/api/v1/auth/login"));
  assert.ok(booking.includes("/api/v1/auth/register"));
  assert.ok(booking.includes("state.payload"));
  assert.ok(booking.includes("doctorBookingAuth"));
  assert.ok(booking.includes("showSummary()"));
});

test("appointment form includes required name, age, sex, phone and address with optional reason", () => {
  const booking = app.slice(app.indexOf("function openDoctorBooking("), app.indexOf("function openClinicDoctorProfile("));
  assert.match(booking, /name="patientName" required/);
  assert.match(booking, /name="patientAge" type="number"[^>]*required/);
  assert.match(booking, /name="patientSex" required/);
  assert.match(booking, /name="patientPhone"[^>]*required/);
  assert.match(booking, /name="patientAddress" required/);
  assert.match(booking, /Reason for consultation <span class="muted">\(optional\)<\/span>/);
});
