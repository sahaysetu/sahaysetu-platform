import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../recovery/migrations/0061_doctor_specialty_catalogue.sql", import.meta.url), "utf8");\nconst iconMigration = readFileSync(new URL("../recovery/migrations/0062_doctor_specialty_icons.sql", import.meta.url), "utf8");
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const admin = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");

test("Doctor specialty migration is additive, seeds the approved catalogue and preserves legacy text", () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS doctor_specialties/);\n  assert.match(iconMigration, /ALTER TABLE doctor_specialties ADD COLUMN icon_data_url TEXT/);
  assert.match(migration, /ALTER TABLE providers ADD COLUMN specialty_id/);
  assert.match(migration, /ALTER TABLE provider_applications ADD COLUMN specialty_id/);
  for (const name of [
    "General Physician", "Internal Medicine", "Paediatrics",
    "Obstetrics and Gynecology", "General Surgery", "Cardiology",
    "Neurology", "Neurology Surgery", "Rheumatology", "Endocrinology",
    "Cardiothoracic and Vascular Surgery (CTVS)"
  ]) assert.ok(migration.includes(name), "missing seeded specialty: " + name);
  assert.match(migration, /UPDATE providers SET specialty_id=/);
  assert.match(migration, /UPDATE provider_applications SET specialty_id=/);
  assert.doesNotMatch(migration, /DROP TABLE|DELETE FROM providers|DELETE FROM provider_applications/i);
});

test("public Doctor specialty catalogue exposes published specialties only", () => {
  const start = worker.indexOf('if(p==="/api/v1/doctor-specialties"&&m==="GET"){');
  const end = worker.indexOf('if(p==="/api/v1/doctors"&&m==="GET"){', start);
  assert.ok(start >= 0 && end > start);
  assert.match(worker.slice(start, end), /WHERE is_published=1/);
});

test("public Doctor search filters verified active doctors by the selected published specialty", () => {
  const start = worker.indexOf('if(p==="/api/v1/doctors"&&m==="GET"){');
  const end = worker.indexOf("\n", worker.indexOf("return json", start));
  const route = worker.slice(start, end > start ? end + 400 : start + 2200);
  assert.match(route, /specialtyId=clean\(u\.searchParams\.get\("specialtyId"\)/);
  assert.match(route, /ds\.is_published=1/);
  assert.match(route, /verification_status='verified'/);
  assert.match(route, /is_active=1/);
});

test("Admin specialty management is Super Admin-only and supports create, edit, publish and reorder", () => {
  for (const method of ["GET", "POST", "PATCH"]) {
    const route = worker.includes('if(p==="/api/v1/admin/doctor-specialties"&&m==="' + method + '"){');
    assert.ok(route, "missing Admin specialty " + method + " route");
  }
  const start = worker.indexOf('if(p==="/api/v1/admin/doctor-specialties"&&m==="GET"){');
  const end = worker.indexOf('if(p==="/api/v1/admin/applications"&&m==="GET"){', start);
  const routes = worker.slice(start, end);
  assert.ok((routes.match(/requireAdmin\(true\)/g) || []).length >= 3);
  assert.match(routes, /actor\.role!=="super_admin"/);
  assert.match(routes, /display_order/);
  assert.match(routes, /is_published/);
  assert.ok(admin.includes("newDoctorSpecialtyForm"));
  assert.ok(admin.includes("data-doctor-specialty-form"));
});

test("Doctor self-registration and Admin-created Doctor accounts persist specialty IDs", () => {
  const regStart = worker.indexOf('if(p==="/api/v1/provider/register"&&m==="POST"){');
  const regEnd = worker.indexOf('if(p==="/api/v1/auth/register"&&m==="POST"){', regStart);
  const registration = worker.slice(regStart, regEnd);
  assert.match(registration, /specialtyId=clean\(b\.specialtyId,100\)/);
  assert.match(registration, /WHERE id=\? AND is_published=1/);
  assert.match(registration, /provider_applications\([^"]*specialty_id/);
  assert.match(registration, /id,specialtyId\)/);

  const adminStart = worker.indexOf('if(p==="/api/v1/admin/doctors"&&m==="POST"){');
  const adminEnd = worker.indexOf('if(p==="/api/v1/admin/laboratories"&&m==="POST"){', adminStart);
  const adminCreate = worker.slice(adminStart, adminEnd);
  assert.match(adminCreate, /specialtyId=clean\(b\.specialtyId,100\)/);
  assert.match(adminCreate, /specialty_id/);
  assert.match(adminCreate, /id=\? AND is_published=1/);
});

test("Doctor application approval carries specialty_id into the provider profile", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/applications/review"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/admin/doctors"&&m==="POST"){', start);
  const route = worker.slice(start, end);
  assert.match(route, /app\.specialty_id/);
  assert.match(route, /user_id,specialty_id/);
});

test("patient and Doctor registration interfaces use catalogue dropdowns and specialty chips", () => {
  assert.match(html, /id="doctorSpecialtyRail"/);
  assert.match(html, /name="specialtyId" id="doctorRegistrationSpecialty"/);
  assert.ok(app.includes("loadDoctorSpecialties"));
  assert.ok(app.includes("selectedDoctorSpecialty"));
  assert.ok(app.includes("params.set('specialtyId',selectedDoctorSpecialty)"));
  assert.ok(admin.includes('name="specialtyId" id="adminDoctorSpecialty"'));
});

test("doctor specialty chips render recognizable SVG medical icons and future specialties get a safe fallback", () => {
  const start = app.indexOf("function doctorSpecialtyIcon(name){");
  const end = app.indexOf("\nasync function loadDoctorSpecialties()", start);
  assert.ok(start >= 0 && end > start, "specialty icon resolver must exist");
  const resolver = app.slice(start, end);
  assert.match(resolver, /<svg viewBox="0 0 64 64"/);
  assert.match(resolver, /linearGradient id="medIconInk"/);
  for (const keyword of [
    "cardio", "neuro", "paedi", "obstet", "ortho",
    "ophthalm", "dermat", "dental", "urolog", "gastro",
    "pulmon", "endocrin", "rheumat", "patholog", "radiolog"
  ]) assert.ok(resolver.includes(keyword), "missing medical icon mapping for " + keyword);
  assert.match(resolver, /const drawing=match\?match\[1\]:/);
  assert.doesNotMatch(resolver, /[🫀🧠👶🤰🦴👁️🧴👂🦷🫘🫃🫁🧬🎗️🩺🔬🩻🚑]/u);
  assert.match(app, /doctorSpecialtyIcon\(x\.name\)/);
});
test("Doctor discovery uses responsive app-ready hero, specialty grid and doctor profile grid", () => {
  assert.match(html, /doctor-discovery-hero/);
  assert.match(html, /doctor-specialty-section-head/);
  assert.match(html, /id="doctorSpecialtyRail"/);
  assert.match(html, /id="doctorSearch"/);
  assert.match(html, /id="doctorList"/);
  assert.match(css, /Doctor Discovery 2\.0/);
  assert.match(css, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(css, /@media\(max-width:680px\)/);
  assert.match(css, /@media\(max-width:390px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /touch-action:manipulation/);
  assert.match(app, /doctorSpecialtyIcon\(x\.name\)/);
  assert.match(app, /data-doctor-book-index/);
});
test("the eleven published doctor specialties have distinct anatomy-specific icon artwork", () => {
  const start = app.indexOf("function doctorSpecialtyIcon(name){");
  const end = app.indexOf("\\nasync function loadDoctorSpecialties()", start);
  const resolver = app.slice(start, end);
  for (const label of [
    "general physician", "internal medicine", "paediatrics",
    "obstetrics and gynecology", "general surgery", "cardiology",
    "neurology", "neurology surgery", "rheumatology",
    "endocrinology", "cardiothoracic and vascular surgery"
  ]) assert.ok(resolver.includes(label), "missing dedicated clinical icon for " + label);
  assert.match(resolver, /catalogue\.find/);
  assert.match(resolver, /stroke-width="1\.65"/);
  assert.match(resolver, /<svg viewBox="0 0 64 64"/);
  assert.match(resolver, /aria-hidden="true" focusable="false"/);
  assert.match(resolver, /const selected=catalogue\.find/);
});
test("Admin can crop, position, compress, save and remove custom specialty artwork", () => {
  assert.match(worker, /icon_data_url/);
  assert.match(worker, /iconDataUrl/);
  assert.match(worker, /data:image\\\\\/(?:webp|jpeg|png)/);
  assert.match(admin, /data-specialty-icon-file/);
  assert.match(admin, /data-specialty-icon-zoom/);
  assert.match(admin, /data-specialty-icon-x/);
  assert.match(admin, /data-specialty-icon-y/);
  assert.match(admin, /renderSpecialtyIconCrop/);
  assert.match(admin, /toDataURL\\('image\\/webp'/);
  assert.match(admin, /data-specialty-icon-clear/);
  assert.match(css, /specialty-icon-crop-window/);
});
