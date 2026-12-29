import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const doctor = readFileSync(new URL("../public/doctor-workspace.js", import.meta.url), "utf8");
const telemedicine = readFileSync(new URL("../public/telemedicine.js", import.meta.url), "utf8");
const admin = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");

test("only Admin and Staff Admin can reschedule an appointment", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/appointment-coordination/reschedule"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/admin/requests"&&m==="GET"){', start);
  assert.ok(start >= 0 && end > start, "Admin reschedule endpoint must exist");
  const route = worker.slice(start, end);
  assert.ok(route.includes('adminActor(req)'));
  assert.ok(route.includes('["super_admin","staff_admin"]'));
  assert.ok(route.includes("Appointment Rescheduled"));
  assert.ok(route.includes("explanationNote:reason"));
  assert.ok(route.includes("status='accepted'"));
  assert.ok(route.includes("availability_verified=0"));
  assert.ok(route.includes("patient_contact_status='not_attempted'"));
  assert.ok(route.includes("doctor_contact_status='not_attempted'"));
});

test("Doctor appointment journey endpoint rejects reschedule actions", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider/appointment-journey"&&m==="POST"){');
  const end = worker.indexOf("// Admin controls refunds", start);
  assert.ok(start >= 0 && end > start);
  const route = worker.slice(start, end);
  assert.ok(route.includes('if(action==="reschedule")return json'));
  assert.ok(route.includes("handled only by SAHAYSETU Admin"));
});

test("Doctor appointment API returns required patient details with contact privacy gates", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider"&&m==="GET"){');
  const end = worker.indexOf('if(p==="/api/v1/lab-packages"&&m==="GET"){', start);
  const route = worker.slice(start, end);
  for (const field of ["patient_age","patient_sex","patient_height_cm","patient_weight_kg","patient_address","service_lifecycle_events"]) {
    assert.ok(route.includes(field), "Missing Doctor workspace field/history: " + field);
  }
  assert.ok(route.includes("sr.status='confirmed' AND (sr.care_type='in_person' OR e.doctor_acknowledged_at IS NOT NULL)"));
});

test("Clinic Consultation workspace displays patient details without Doctor rescheduling controls", () => {
  assert.ok(doctor.includes("Clinic Consultation"));
  for (const field of ["patient_age","patient_sex","patient_weight_kg","patient_height_cm","patient_address"]) {
    assert.ok(doctor.includes(field), "Missing Doctor card detail: " + field);
  }
  assert.ok(doctor.includes("data-doctor-appointment-done"));
  assert.ok(!doctor.includes("data-doctor-reschedule"));
});

test("Teleconsultation workspace displays patient details and pre-fills the consultation profile", () => {
  assert.ok(telemedicine.includes("patientDetails"));
  assert.ok(telemedicine.includes("patientAddress"));
  assert.ok(telemedicine.includes("consultationEditor(r.reference,r)"));
  assert.ok(telemedicine.includes("patient.patient_age"));
  assert.ok(telemedicine.includes("patient.patient_sex"));
});

test("Admin appointment cards expose the Admin-only reschedule action", () => {
  assert.ok(admin.includes("data-admin-reschedule"));
  assert.ok(admin.includes("/api/v1/admin/appointment-coordination/reschedule"));
  assert.ok(admin.includes("Explanation note"));
});

test("Admin request list reloads saved coordination and patient tracking includes reschedule notes", () => {
  const adminStart = worker.indexOf('if(p==="/api/v1/admin/requests"&&m==="GET"){');
  const adminEnd = worker.indexOf('if(p==="/api/v1/admin/requests/status"&&m==="POST"){', adminStart);
  const adminRoute = worker.slice(adminStart, adminEnd);
  assert.ok(adminRoute.includes("LEFT JOIN appointment_coordination ac"));
  for (const field of ["ac.patient_contact_status","ac.doctor_contact_status","ac.availability_verified","ac.coordination_note"]) {
    assert.ok(adminRoute.includes(field));
  }
  const patientStart = worker.indexOf('if(p==="/api/v1/account/requests"&&m==="GET"){');
  const patientEnd = worker.indexOf('if(p==="/api/v1/account/applications"', patientStart);
  assert.ok(worker.slice(patientStart, patientEnd).includes("SELECT event_key,journey_label,note,created_at FROM service_lifecycle_events"));
});
