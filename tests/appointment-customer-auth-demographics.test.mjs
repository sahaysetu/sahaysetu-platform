import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const booking = readFileSync(new URL("../public/consumer-booking.js", import.meta.url), "utf8");

test("doctor appointments require an authenticated patient account", () => {
  const start = worker.indexOf('if(p==="/api/v1/requests"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/account/addresses"', start);
  assert.ok(start >= 0 && end > start);
  const route = worker.slice(start, end);
  assert.ok(route.includes('code:"PATIENT_AUTH_REQUIRED"'));
  assert.ok(route.includes('sessionUser.role!=="patient"'));
});

test("doctor appointment booking validates and persists all requested patient demographics", () => {
  const start = worker.indexOf('if(p==="/api/v1/requests"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/account/addresses"', start);
  const route = worker.slice(start, end);
  for (const field of ["patient_age", "patient_sex", "patient_height_cm", "patient_weight_kg", "service_address_snapshot"]) {
    assert.ok(route.includes(field), "Missing booking persistence field: " + field);
  }
  assert.ok(route.includes("patientHeightCm"));
  assert.ok(route.includes("patientWeightKg"));
  assert.ok(route.includes("PATIENT_AUTH_REQUIRED"));
  assert.ok(route.includes("appointment address with a valid 6-digit PIN code"));
});

test("booking draft remains available while customers sign in or create an account", () => {
  assert.ok(booking.includes("/api/v1/auth/login"));
  assert.ok(booking.includes("/api/v1/auth/register"));
  assert.ok(booking.includes("pendingPayload"));
  assert.ok(booking.includes("Authorization':'Bearer '+token"));
  assert.ok(booking.includes("Your appointment details stay saved during authentication."));
});

test("the single consultation-specific terms checkbox is presented in appointment review", () => {
  const review = booking.indexOf('id="cb-step4"');
  const auth = booking.indexOf('id="cb-step5"');
  assert.ok(review >= 0 && auth > review);
  const section = booking.slice(review, auth);
  assert.ok(section.includes('id="cb-terms"'));
  assert.ok(section.includes('name="termsAccepted"'));
  assert.ok(!section.includes('name="consent"'));
});
