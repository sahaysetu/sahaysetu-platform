import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const doctor = readFileSync(new URL("../public/doctor-dashboard.js", import.meta.url), "utf8");
const telemedicine = readFileSync(new URL("../public/doctor-dashboard.js", import.meta.url), "utf8");
const admin = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");
const patient = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");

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
  assert.ok(worker.slice(patientStart, patientEnd).includes("SELECT event_key,journey_label,note,event_data_json,created_at FROM service_lifecycle_events"));
});

test("Admin appointment decisions are added to the patient service journey", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/requests/status"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/admin/clinic-closures"', start);
  const route = worker.slice(start, end);
  assert.ok(route.includes('current.care_type!=="diagnostic"'));
  assert.ok(route.includes('["accepted","confirmed","rejected"].includes(st)'));
  assert.ok(route.includes('label=({accepted:"Accepted",confirmed:"Confirmed",rejected:"Rejected"})[st]'));
  assert.ok(route.includes("INSERT INTO service_lifecycle_events"));
  assert.ok(route.includes('WHERE changes()=1'));
});

test("Prescription issuance is tracked and patient request list exposes the latest version", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider/consultation/complete"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/request-status"', start);
  const route = worker.slice(start, end);
  assert.ok(route.includes("INSERT INTO service_lifecycle_events"));
  assert.ok(route.includes('"Prescription Issued"'));
  assert.ok(route.includes('"Prescription Updated"'));
  const patientStart = worker.indexOf('if(p==="/api/v1/account/requests"&&m==="GET"){');
  const patientEnd = worker.indexOf('if(p==="/api/v1/account/applications"', patientStart);
  assert.ok(worker.slice(patientStart, patientEnd).includes("(SELECT MAX(tv.version) FROM telemedicine_record_versions tv WHERE tv.request_ref=sr.reference) prescription_version"));
});

test("Patient prescription retrieval remains account-owner protected and secure-link revocable", () => {
  const accountStart = worker.indexOf('if(p==="/api/v1/account/prescription"&&m==="GET"){');
  const accountEnd = worker.indexOf('if(p==="/api/v1/prescription/access"&&m==="GET"){', accountStart);
  const accountRoute = worker.slice(accountStart, accountEnd);
  assert.ok(accountRoute.includes("sr.patient_user_id=?"));
  const linkStart = accountEnd;
  const linkEnd = worker.indexOf('if(p==="/api/v1/admin/prescription"', linkStart);
  const linkRoute = worker.slice(linkStart, linkEnd);
  assert.ok(linkRoute.includes("access_token_hash=? AND revoked_at IS NULL"));
});

test("Public booking tracking omits private lifecycle notes while preserving event labels", () => {
  const start = worker.indexOf('if(p==="/api/v1/track"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/document"', start);
  const route = worker.slice(start, end);
  assert.ok(route.includes("SELECT event_key,journey_label,event_data_json,created_at FROM service_lifecycle_events"));
  assert.ok(!route.includes("SELECT event_key,journey_label,note,event_data_json,created_at FROM service_lifecycle_events"));
});

test("Patient appointment updates are announced accessibly in the live dashboard", () => {
  assert.ok(patient.includes('aria-live="polite"'));
});

test("Doctor teleconsultation patient details render as a concatenated card section", () => {
  assert.ok(telemedicine.includes("+'</p>'+(patientDetails?'<p>'+teleEsc(patientDetails)+'</p>':'')+patientAddress"));
  assert.ok(telemedicine.includes("consultationEditor(r.reference,r)"));
});


test("Doctor Clinic Consultation completion records a durable lifecycle event idempotently", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider/appointment-journey"&&m==="POST"){');
  const end = worker.indexOf("// Admin controls refunds", start);
  const route = worker.slice(start, end);
  assert.ok(route.includes('if(action==="arrived")'));
  assert.ok(route.includes("patient_arrived_at_clinic"));
  assert.ok(route.includes('if(action==="done")'));
  assert.ok(route.includes("Mark Customer Arrived at Clinic before completing this in-clinic consultation."));
  assert.ok(route.includes("Only an Admin-confirmed appointment can be marked completed."));
  assert.ok(route.includes("UPDATE service_requests SET status='completed'"));
  assert.ok(route.includes("Completed appointments cannot be reopened or rescheduled."));
  assert.ok(route.includes('const isClinic=booking.care_type==="in_person"'));
  assert.ok(route.includes('isClinic?"consultation_completed":"appointment_done"'));
  assert.ok(route.includes("INSERT INTO service_lifecycle_events"));
  assert.ok(route.includes("AND NOT EXISTS(SELECT 1 FROM service_lifecycle_events"));
  assert.ok(route.includes("saved[0]?.meta?.changes>0"));
  assert.ok(!route.includes("if(exists)"), "completion must not reference an undefined exists variable");
  assert.ok(route.includes('actor.role!=="doctor"'));
  assert.ok(route.includes("booking.provider_id!==provider.id"));
});

test("Doctor Clinic Consultation completion is shown after workspace refresh", () => {
  assert.ok(doctor.includes("e.event_key==='consultation_completed'||e.event_key==='appointment_done'"));
  assert.ok(doctor.includes("await window.sahaysetuDoctorRefresh?.()"));
  assert.ok(doctor.includes("data-doctor-open-details"));
  assert.ok(doctor.includes("Mark Consultation Completed"));
  assert.ok(doctor.includes("Mark Patient Arrived at Clinic"));
  assert.ok(doctor.includes("data-doctor-appointment-arrived"));
  assert.ok(doctor.includes("patient_arrived_at_clinic"));
});

test("Teleconsultation clinical record issuance finalizes only an ended consultation", () => {
  const issueStart = worker.indexOf('if(p==="/api/v1/account/provider/consultation/complete"&&m==="POST"){');
  const issueEnd = worker.indexOf('if(p==="/api/v1/account/provider/request-status"', issueStart);
  const issueRoute = worker.slice(issueStart, issueEnd);
  assert.ok(issueRoute.includes("prescription_issued"));
  assert.ok(issueRoute.includes('"consultation_completed"'), "final clinical record issuance must record consultation completion");
  assert.ok(issueRoute.includes("consultation_ended_at"));
  assert.ok(issueRoute.includes("UPDATE service_requests SET status='completed'"));
  const endStart = worker.indexOf('if(p==="/api/v1/account/provider/consultation/end"&&m==="POST"){');
  const endRoute = worker.slice(endStart, issueStart);
  assert.ok(endRoute.includes("consultation_ended_at=COALESCE"));
  assert.ok(endRoute.includes('"consultation_ended"'));
  assert.ok(endRoute.includes('"consultation_ended","Consultation Ended"'));
  assert.ok(endRoute.includes("consultation_started_at IS NOT NULL"));
});
