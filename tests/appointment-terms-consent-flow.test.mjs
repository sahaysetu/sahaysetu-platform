import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const booking = readFileSync(new URL("../public/consumer-booking.js", import.meta.url), "utf8");

test("public appointment terms endpoint returns only the active requested consultation type", () => {
  const start = worker.indexOf('if(p==="/api/v1/appointment-terms"&&m==="GET"){');
  const end = worker.indexOf('if(p==="/api/v1/telemedicine/fee"&&m==="GET"){', start);
  assert.ok(start >= 0 && end > start);
  const route = worker.slice(start, end);
  assert.ok(route.includes('["teleconsultation","clinic_consultation"]'));
  assert.ok(route.includes("AND is_active=1"));
  assert.ok(route.includes("termsKey:terms.terms_key"));
  assert.ok(route.includes("version:terms.version"));
  assert.ok(route.includes("body:terms.body"));
});

test("Teleconsultation and Clinic Consultation require only their own published, versioned consent", () => {
  const start = worker.indexOf('let appointmentTerms=null;if(care==="video"||care==="in_person"){');
  const end = worker.indexOf('if(sessionUser&&(name!==sessionUser.display_name', start);
  assert.ok(start >= 0 && end > start);
  const route = worker.slice(start, end);
  assert.ok(route.includes('care==="video"?"teleconsultation":"clinic_consultation"'));
  assert.ok(route.includes('care==="video"?"teleconsultation_terms":"clinic_consultation_terms"'));
  assert.ok(route.includes("b.teleconsultationTermsAccepted===true"));
  assert.ok(route.includes("b.clinicConsultationTermsAccepted===true"));
  assert.ok(route.includes("submittedVersion!==published.version"));
  assert.ok(!route.includes("b.telemedicineConsent"));
});

test("booking stores the accepted terms snapshot atomically with the appointment and preserves Doctor workflow compatibility", () => {
  assert.ok(worker.includes("INSERT INTO appointment_consents(request_ref,consent_type,terms_version,terms_text_snapshot,consented,source)"));
  assert.ok(worker.includes("appointmentTerms.version,appointmentTerms.text,requestRef"));
  assert.ok(worker.includes('if(care==="video")statements.push(env.DB.prepare("INSERT INTO telemedicine_consents'));
  assert.ok(worker.includes("SAHAYSETU-TELEMED-PATIENT-2026-11-v1"));
  assert.ok(!worker.includes('if(["video","audio"].includes(care))statements.push(env.DB.prepare("INSERT INTO telemedicine_consents'));
});

test("patient booking renders one consultation-specific terms checkbox and no separate video-consent checkbox", () => {
  assert.ok(booking.includes("/api/v1/appointment-terms?type="));
  assert.ok(booking.includes('name="termsAccepted"'));
  assert.ok(booking.includes("checkbox.checked=false"));
  assert.ok(booking.includes("appointmentTerms.body"));
  assert.ok(booking.includes("teleconsultationTermsAccepted:mode==='video'"));
  assert.ok(booking.includes("clinicConsultationTermsAccepted:mode==='in_person'"));
  assert.ok(!booking.includes('name="consent"'));
  assert.ok(!booking.includes('name="consent"'));
  assert.ok(booking.includes("Teleconsultation"));
  assert.ok(booking.includes("Clinic Consultation"));
});

test("appointment requests submit directly through the appointment API rather than the diagnostic checkout form", () => {
  assert.ok(booking.includes("fetch('/api/v1/requests'"));
  assert.ok(booking.includes("idempotencyKey:crypto.randomUUID()"));
  assert.ok(booking.includes("Thank you for choosing us, Admin will Coordinate appointment and get back to you soon"));
  assert.ok(!booking.includes("f.requestSubmit()"));
});
