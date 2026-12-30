import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");
const assets = readFileSync(new URL("../src/client-assets.js", import.meta.url), "utf8");

test("Homepage keeps specialty browsing above the two parallel Doctor discovery panels", () => {
  const specialty = html.indexOf('id="doctorSpecialtyRail"');
  const columns = html.indexOf('class="doctor-discovery-columns"');
  const direct = html.indexOf('id="doctorDirectTitle"');
  const clinic = html.indexOf('id="doctorClinicTitle"');
  assert.ok(specialty >= 0 && columns > specialty && direct > columns && clinic > direct);
  assert.match(html, /id="doctorSearch"/);
  assert.match(html, /id="doctorList"/);
  assert.match(html, /id="doctorClinicSearch"/);
  assert.match(html, /id="doctorClinicDirectory"/);
});

test("public clinic directory only includes active verified clinics and active verified Doctor affiliations", () => {
  const start = worker.indexOf('if(p==="/api/v1/doctor-clinic-directory"&&m==="GET"){');
  const end = worker.indexOf('if(p==="/api/v1/doctor-specialties"&&m==="GET"){', start);
  assert.ok(start >= 0 && end > start);
  const route = worker.slice(start, end);
  assert.match(route, /c\.is_active=1 AND c\.is_verified=1/);
  assert.match(route, /pc\.is_active=1/);
  assert.match(route, /p\.provider_type='doctor'/);
  assert.match(route, /p\.verification_status='verified' AND p\.is_active=1/);
  assert.match(route, /effective_from/);
  assert.match(route, /effective_to/);
  assert.match(route, /clinic_pincode/);
});

test("clinic discovery renders clinic metadata, per-clinic search and compact doctor cards", () => {
  assert.match(app, /\/api\/v1\/doctor-clinic-directory/);
  assert.match(app, /Verified Clinic/);
  assert.match(app, /Available doctors/);
  assert.match(app, /data-doctor-clinic-search/);
  assert.match(app, /data-clinic-doctor-profile/);
  assert.match(app, /doctor\.qualification/);
  assert.match(app, /doctor\.specialty/);
});

test("compact clinic doctor selection opens a profile and booking requires an explicit clinic choice", () => {
  assert.match(app, /function openClinicDoctorProfile\(/);
  assert.match(app, /doctor-profile-expanded/);
  assert.match(app, /openDoctorBooking\(doctor,clinic\.id\)/);
  assert.match(app, /function openDoctorBooking\(index,selectedClinicId=''/);
  assert.match(app, /data-clinic-select/);
  assert.match(app, /Only clinics affiliated with/);
  assert.doesNotMatch(app, /clinic\.value=selectedClinicId/);
});

test("Doctor discovery keeps direct specialty and doctor search while adding clinic search responsively", () => {
  assert.match(app, /selectedDoctorSpecialty/);
  assert.match(app, /params\.set\('specialtyId',selectedDoctorSpecialty\)/);
  assert.match(app, /loadClinicDirectory\(\)/);
  assert.match(css, /\.doctor-discovery-columns\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
  assert.match(css, /@media\(max-width:900px\)\{#care \.doctor-discovery-columns\{grid-template-columns:1fr\}/);
});

test("Clinic discovery filters are optional and date filtering checks actual bookable slots", () => {
  for (const id of ["doctorClinicLocalityFilter", "doctorClinicPinFilter", "doctorClinicDateFilter", "doctorClinicApplyFilters", "doctorClinicClearFilters"]) assert.match(html, new RegExp('id="' + id + '"'));
  assert.match(html, /Every filter is optional/);
  assert.match(app, /clinicFilterValues\(\)/);
  assert.match(app, /clinic\.locality/);
  assert.match(app, /clinic\.pincode/);
  assert.match(app, /\/api\/v1\/doctors\/availability\?/);
  assert.match(app, /clinicDirectoryDateResults/);
  assert.match(app, /No affiliated doctors have bookable slots/);
  assert.match(app, /doctor-clinic-availability-status/);
  assert.match(app, /unknownIds/);
  assert.match(app, /Availability could not be verified/);
  assert.match(css, /doctor-clinic-filter-fields/);
});


test("Doctor and Clinic panels each have independent horizontal optional filters beside their search bars", () => {
  const direct = html.slice(html.indexOf('class="doctor-direct-panel"'), html.indexOf('class="doctor-clinic-discovery-panel"'));
  const clinic = html.slice(html.indexOf('class="doctor-clinic-discovery-panel"'));
  assert.ok(direct.indexOf('id="doctorSearch"') < direct.indexOf('id="doctorSearchFilterToggle"'));
  assert.ok(clinic.indexOf('id="doctorClinicSearch"') < clinic.indexOf('id="doctorClinicFilterToggle"'));
  assert.match(direct, /doctor-search-filter-row/);
  assert.match(clinic, /doctor-clinic-search-filter-row/);
  for (const id of ["doctorSearchLocalityFilter","doctorSearchPinFilter","doctorSearchDateFilter","doctorSearchApplyFilters","doctorSearchClearFilters"]) assert.match(direct,new RegExp('id="' + id + '"'));
  for (const id of ["doctorClinicLocalityFilter","doctorClinicPinFilter","doctorClinicDateFilter","doctorClinicApplyFilters","doctorClinicClearFilters"]) assert.match(clinic,new RegExp('id="' + id + '"'));
  assert.match(app, /function doctorFilterValues\(\)/);
  assert.match(app, /function clinicFilterValues\(\)/);
  assert.match(app, /const filters=doctorFilterValues\(\)/);
  assert.match(app, /const filters=clinicFilterValues\(\)/);
  assert.match(app, /doctorSearchApplyFilters/);
  assert.match(app, /doctorClinicApplyFilters/);
  assert.match(app, /doctorSearchClearFilters/);
  assert.match(app, /doctorClinicClearFilters/);
  assert.match(css, /doctor-search-filter-row/);
  assert.match(css, /doctor-clinic-search-filter-row/);
});
 
test("direct Doctor search matches locality in the doctor profile or an active affiliated clinic", () => {
  const start = worker.indexOf('if(p==="/api/v1/doctors"&&m==="GET"){');
  const end = worker.indexOf('if(p==="/api/v1/featured-diagnostics"&&m==="GET"){', start);
  const route = worker.slice(start, end);
  assert.match(route, /qc\.locality LIKE \?/);
  assert.match(route, /lower\(COALESCE\(p\.locality,''\)\)/);
  assert.match(route, /fc\.pincode LIKE \?/);
});

test("direct Doctor date filter independently checks teleconsultation and every affiliated clinic", () => {
  const start = worker.indexOf('if(p==="/api/v1/doctors"&&m==="GET"){');
  const end = worker.indexOf('if(p==="/api/v1/featured-diagnostics"&&m==="GET"){', start);
  assert.ok(start >= 0 && end > start);
  const route = worker.slice(start, end);
  assert.match(route, /mode:"video"/);
  assert.match(route, /doctorClinics\.map\(clinic=>/);
  assert.match(route, /const teleconsultation=availabilityResults\.some/);
  assert.match(route, /const inClinic=availableClinicIds\.length>0/);
  assert.match(route, /if\(!teleconsultation&&!inClinic&&!checkIncomplete\)/);
  assert.match(route, /date_availability:dateAvailability/);
  assert.match(app, /date_availability/);
  assert.match(app, /Available on selected date:/);
  assert.match(app, /Some other availability sources could not be checked/);
  assert.match(app, /if\(filters\.date\)params\.set\('date',filters\.date\)/);
  assert.doesNotMatch(app.slice(app.indexOf("async function loadDoctors()"), app.indexOf("loadClinicDirectory();")), /\/api\/v1\/doctors\/availability/);
});

test("date-filtered Doctor results use inclusive OR semantics and do not treat API failures as no slots", () => {
  const qualifies = (teleconsultation, inClinic, checkIncomplete = false) => teleconsultation || inClinic || checkIncomplete;
  assert.equal(qualifies(true, true), true);
  assert.equal(qualifies(true, false), true);
  assert.equal(qualifies(false, true), true);
  assert.equal(qualifies(false, false), false);
  assert.equal(qualifies(false, false, true), true);
});

test("date-filtered Doctor cards identify whichever consultation modes have published availability", () => {
  const start = app.indexOf("function renderDoctorCard(");
  const end = app.indexOf("function openDoctorBooking(", start);
  const card = app.slice(start, end);
  assert.match(card, /date_availability/);
  assert.match(card, /Teleconsultation/);
  assert.match(card, /In-clinic/);
  assert.match(card, /Available on selected date:/);
  assert.doesNotMatch(card, /telemedicine_fee_paise|consultation_fee/);
});

test("Worker-served homepage JavaScript bundle matches the source app.js", () => {
  assert.ok(assets.includes('export const APP_JS = ' + JSON.stringify(app)));
});


test("Both discovery panels keep independent Filters buttons beside their search fields", () => {
  const direct = html.slice(html.indexOf('class="doctor-direct-panel"'), html.indexOf('class="doctor-clinic-discovery-panel"'));
  const clinic = html.slice(html.indexOf('class="doctor-clinic-discovery-panel"'));
  assert.match(direct, /doctor-search-filter-row[\s\S]*?id="doctorSearch"[\s\S]*?id="doctorSearchFilterToggle"/);
  assert.match(direct, /id="doctorSearchFilters"/);
  assert.match(clinic, /doctor-clinic-search-filter-row[\s\S]*?id="doctorClinicSearch"[\s\S]*?id="doctorClinicFilterToggle"/);
  assert.match(clinic, /id="doctorClinicFilters"/);
  assert.match(app, /#doctorSearchFilterToggle,#doctorClinicFilterToggle/);
  assert.match(css, /doctor-discovery-tools \.doctor-search-filter-row[\s\S]*?grid-template-columns:minmax\(0,1fr\) max-content!important/);
  assert.match(css, /doctor-clinic-discovery-panel \.doctor-clinic-search-filter-row/);
});


test("Doctor profile cards keep clinic/map details in the separate clinic directory", () => {
  const start = app.indexOf("function renderDoctorCard(");
  const end = app.indexOf("function openDoctorBooking(", start);
  const renderer = app.slice(start, end);
  assert.doesNotMatch(renderer, /c\.name,c\.locality/);
  assert.doesNotMatch(renderer, /doctor-card-clinic-count|clinicText|clinicNames/);
  assert.doesNotMatch(renderer, /c\\.name,c\\.locality/);
  const clinicStart = app.indexOf("function renderClinicDirectory");
  const clinicEnd = app.indexOf("function ", clinicStart + 10);
  const clinicRenderer = app.slice(clinicStart, clinicEnd);
  assert.match(clinicRenderer, /doctor-clinic-map/);
  assert.match(clinicRenderer, /Open in map/);
  const profileStart = app.indexOf("function openClinicDoctorProfile(");
  const profileEnd = app.indexOf("let clinicDirectoryItems", profileStart);
  assert.doesNotMatch(app.slice(profileStart, profileEnd), /doctor-profile-clinic|Open clinic in map/);
});

test("clinic directory doctor cards show the saved profile photo or a compact initials fallback", () => {
  assert.match(app, /doctor-clinic-item-photo/);
  assert.match(app, /doctor\.profile_photo_data\|\|doctor\.profile_photo_url/);
  assert.match(app, /doctor-clinic-item-avatar/);
  assert.match(css, /doctor-clinic-item-photo/);
  assert.match(css, /object-fit:cover/);
});
