import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");

test("patient bookings render as compact closed disclosures with searchable summary fields", () => {
  assert.match(app, /<details class="patient-booking-disclosure">/);
  assert.match(app, /patient-booking-ref/);
  assert.match(app, /patient-booking-meta/);
  assert.match(app, /Booked: /);
  assert.match(app, /data-patient-request-search=/);
  assert.match(app, /id="patientBookingSearch"/);
  assert.match(app, /patientRequestSearch/);
});

test("opening one patient booking closes any other expanded booking", () => {
  assert.match(app, /patient-booking-disclosure\[open\]/);
  assert.match(app, /if\(other!==opened\)other\.open=false/);
  assert.doesNotMatch(app, /patient-booking-disclosure" open/);
});

test("booking list styling adapts to narrow and short landscape viewports", () => {
  assert.match(css, /@media\(max-width:640px\)/);
  assert.match(css, /@media\(orientation:landscape\) and \(max-height:560px\)/);
  assert.match(css, /patient-booking-disclosure>summary:focus-visible/);
});
