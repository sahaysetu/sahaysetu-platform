import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");

test("Diagnostic Centre directory keeps PIN and locality filters behind the Filter button", () => {
  const search = html.slice(html.indexOf('class="search lab-directory-search"'), html.indexOf('id="featuredLabCards"'));
  assert.ok(search.indexOf('id="labSearch"') < search.indexOf('id="labSearchBtn"'));
  assert.ok(search.indexOf('id="labSearchBtn"') < search.indexOf('id="labFilterToggle"'));
  assert.match(search, /id="labFilterPanel" hidden/);
  assert.match(search, /id="labFilterPincode"[^>]*maxlength="6"/);
  assert.match(search, /id="labFilterLocality"/);
  assert.match(search, /id="labFilterClear"/);
  assert.match(search, /id="labFilterApply"/);
});

test("Diagnostic Centre locality filters remain optional and independent", () => {
  assert.match(app, /function activeLabDirectoryFilters\(\)/);
  assert.match(app, /function filterDiagnosticCentreLocalityRows\(rows,locality\)/);
  assert.match(app, /filterDiagnosticCentreLocalityRows\(q\?\(response\.items\|\|\[\]\):featured\.offers\|\|\[\],filters\.locality\)/);
});

test("Diagnostic Centre filters validate PIN, apply, clear and keep search independent", () => {
  assert.match(app, /labFilterToggle.*addEventListener\('click'/);
  assert.match(app, /labFilterApply.*addEventListener\('click'/);
  assert.match(app, /!\/\^\[0-9\]\{6\}\$\//);
  assert.match(app, /labFilterClear.*addEventListener\('click'/);
  assert.match(app, /\$\('#labFilterPincode'\)\.value='';\$\('#labFilterLocality'\)\.value=''/);
});

test("Diagnostic Centre cards retain branch PIN, locality and responsive filter styling", () => {
  assert.match(app, /service\.branch_locality\|\|service\.locality/);
  assert.match(app, /service\.branch_pincode/);
  assert.match(css, /\.lab-filter-fields\{display:grid;grid-template-columns:1fr 1fr/);
  assert.match(css, /@media\(max-width:560px\)\{\.lab-directory-search/);
  assert.match(css, /\.lab-filter-fields\{grid-template-columns:1fr\}/);
});

test("test price comparison keeps optional PIN and locality filters", () => {
  const search = html.slice(html.indexOf('class="search test-offer-search"'), html.indexOf('id="featuredTestOffers"'));
  assert.match(search, /id="testOfferFilterToggle"/);
  assert.match(search, /id="testOfferFilterPanel" hidden/);
  assert.match(search, /id="testOfferFilterPincode"[^>]*maxlength="6"/);
  assert.match(search, /id="testOfferFilterLocality"/);
  assert.match(search, /id="testOfferFilterClear"/);
  assert.match(search, /id="testOfferFilterApply"/);
  assert.match(app, /async function filterTestOfferResults\(items\)/);
  assert.match(app, /testOfferFilterApply.*addEventListener\('click'/);
  assert.match(app, /testOfferFilterClear.*addEventListener\('click'/);
  assert.doesNotMatch(app, /diagnosticLocationPanel/);
});

test("department offer PIN filter keeps six-digit validation and uses shared nearest fallback", () => {
  const start = app.indexOf("async function applyDepartmentOfferFilters()");
  const end = app.indexOf("async function selectDiagnosticDepartmentTest", start);
  assert.ok(start >= 0 && end > start);
  const handler = app.slice(start, end);
  assert.ok(handler.includes('Enter a valid 6-digit PIN code.'));
  assert.match(handler, /applyNearestDiagnosticPinFallback\(rows,pin\)/);
});

test("all diagnostic PIN filters use geographic distance and a 100 km radius", () => {
  assert.match(app, /const NEARBY_PIN_RADIUS_KM=100/);
  assert.match(app, /async function lookupDiagnosticPinCoordinates\(pin\)/);
  assert.match(app, /fetch\('\/api\/v1\/location\/pincode\/'\+encodeURIComponent\(key\)/);
  assert.match(app, /function diagnosticHaversineKm\(a,b\)/);
  assert.match(app, /nearest<=NEARBY_PIN_RADIUS_KM/);
  assert.match(app, /sort\(\(x,y\)=>x\._distance-y\._distance\)/);
  assert.match(app, /applyNearestDiagnosticPinFallback\(services,filters\.pincode\)/);
  assert.match(app, /const pinResult=await filterTestOfferResults\(services\)/);
  assert.match(app, /const pinResult=await applyNearestDiagnosticPinFallback\(rows,pin\)/);
  assert.match(app, /nearby branches first; all other eligible branches follow/);
  assert.match(app, /nearby branches first; all other eligible branches follow/);
  assert.match(app, /all other eligible branches follow/);
});

test("nearest PIN lookup uses a same-origin Worker proxy compatible with the site's connect-src policy", () => {
  assert.match(app, /fetch\('\/api\/v1\/location\/pincode\/'\+encodeURIComponent\(key\)/);
  assert.doesNotMatch(app, /fetch\('https:\/\/pincodeindia\.net\.in/);
  assert.match(worker, /if\(p\.startsWith\("\/api\/v1\/location\/pincode\/"\)&&m==="GET"\)/);
  assert.match(worker, /https:\/\/pincodeindia\.net\.in\/api\/pincode\//);
  assert.match(worker, /https:\/\/api\.pincodeapi\.in\/api\/v1\/pincode\//);
  assert.match(worker, /Cache-Control":"public, max-age=86400/);
});

test("nearby fallback geocodes candidate branch PINs when branch coordinates are not stored", () => {
  assert.match(app, /async function applyNearestDiagnosticPinFallback\(rows,pin,getCandidatePins=row=>\[row\.branch_pincode\]\)/);
  assert.match(app, /for\(const candidatePin of candidate\.pins\)/);
  assert.match(app, /nearest<=NEARBY_PIN_RADIUS_KM/);
});

test("doctor search and clinic directory use the same 100 km nearest PIN fallback", () => {
  assert.match(app, /pinResult=await applyNearestDiagnosticPinFallback\(d\.items\|\|\[\],filters\.pincode,doctor=>Array\.isArray\(doctor\.clinics\)/);
  assert.match(app, /applyNearestDiagnosticPinFallback\(localityRows,filters\.pincode,clinic=>\[clinic\.pincode\]\)/);
  assert.match(app, /nearest clinic/);
  assert.match(app, /Other doctors beyond 100 km are included afterwards/);
});

test("patient GPS discovery is permitted by the Worker and remains opt-in in the homepage", () => {
  assert.ok(worker.includes('geolocation=(self)'));
  assert.ok(!worker.includes('geolocation=()'));
  assert.ok(html.includes('id="sahaysetuUseLocation"'));
  assert.ok(app.includes('navigator.geolocation.getCurrentPosition'));
  assert.ok(app.includes('sahaysetu_discovery_location_v1'));
  assert.ok(app.includes('sessionStorage'));
});

test("PIN coordinate route validates six digits and shared discovery puts exact matches before nearby alternatives", () => {
  assert.ok(worker.includes('if(!/^\\d{6}$/.test(pin))'));
  assert.match(app, /const NEARBY_PIN_RADIUS_KM=100/);
  assert.match(app, /_location_match:'exact'/);
  assert.match(app, /_location_match:'nearby'/);
  assert.ok(app.includes('const rowsOut=effectivePin?[...exactRows,...nearbyRows,...remoteRows,...outsideRows,...unmappedRows]'));
  assert.match(app, /currentSahaysetuDiscoveryLocation/);
});

test("location selector is injected when Preview's static HTML is still on its previous asset version", () => {
  assert.ok(app.includes('function ensureSahaysetuLocationBar()'));
  assert.ok(app.includes("header.insertAdjacentHTML('afterend'"));
  assert.ok(app.includes("sahaysetuLocationStyles"));
});

test("location ranking preserves remote teleconsultation doctors outside the physical 100 km radius", () => {
  assert.ok(app.includes("if(candidate.row.telemedicine_enabled)return"));
  assert.ok(app.includes("_location_match:'remote'"));
  assert.ok(app.includes("Teleconsultation · available remotely"));
});


test("location-aware discovery never hides otherwise available services outside 100 km or without coordinates", () => {
  assert.match(app, /_location_match:Number\.isFinite\(nearest\)\?'outside_radius':'location_unmapped'/);
  assert.match(app, /const outsideRows=scored\.filter\(x=>x&&x\._location_match==='outside_radius'\)/);
  assert.match(app, /const unmappedRows=scored\.filter\(x=>x&&x\._location_match==='location_unmapped'\)/);
  assert.match(app, /\.\.\.outsideRows,\.\.\.unmappedRows/);
});


test("unresolved location lookup retains every otherwise eligible result after exact matches", () => {
  assert.match(app, /if\(!origin\)\{const exactRows=exact\.map/);
  assert.match(app, /\.\.\.exactRows,\.\.\.remaining\.map/);
  assert.match(app, /Location lookup is unavailable\. Exact matches appear first, followed by all other eligible clinics\./);
});
