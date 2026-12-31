import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");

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

test("Diagnostic Centre location filters are optional and combine PIN and locality", () => {
  assert.match(app, /function activeLabDirectoryFilters\(\)/);
  assert.match(app, /function filterDiagnosticCentreLocalityRows\(rows,locality\)/);
  assert.match(app, /return pinMatch&&localityMatch/);
  assert.match(app, /group\.pincodes\.some\(pin=>pin\.startsWith\(filters\.pincode\)\)/);
  assert.match(app, /group\.localities\.some\(locality=>locality\.includes\(filters\.locality\)\)/);
  assert.match(app, /applyNearestDiagnosticPinFallback\(services,filters\.pincode\)/);
});

test("Diagnostic Centre filters validate PIN, apply, clear and keep search independent", () => {
  assert.match(app, /labFilterToggle.*addEventListener\('click'/);
  assert.match(app, /labFilterApply.*addEventListener\('click'/);
  assert.match(app, /!\/\^\[0-9\]\{6\}\$\//);
  assert.match(app, /labFilterClear.*addEventListener\('click'/);
  assert.match(app, /\$\('#labFilterPincode'\)\.value='';\$\('#labFilterLocality'\)\.value=''/);
  assert.match(app, /q=\$\('#labSearch'\)\.value\.trim\(\),filters=activeLabDirectoryFilters\(\)/);
});

test("Diagnostic Centre cards collect branch PIN and locality and filter styling is responsive", () => {
  assert.match(app, /service\.branch_locality\|\|service\.locality/);
  assert.match(app, /service\.branch_pincode/);
  assert.match(css, /\.lab-filter-fields\{display:grid;grid-template-columns:1fr 1fr/);
  assert.match(css, /@media\(max-width:560px\)\{\.lab-directory-search/);
  assert.match(css, /\.lab-filter-fields\{grid-template-columns:1fr\}/);
});

test("test price comparison uses optional PIN and locality filters instead of geolocation", () => {
  const search = html.slice(html.indexOf('class="search test-offer-search"'), html.indexOf('id="featuredTestOffers"'));
  assert.match(search, /id="testOfferFilterToggle"/);
  assert.match(search, /id="testOfferFilterPanel" hidden/);
  assert.match(search, /id="testOfferFilterPincode"[^>]*maxlength="6"/);
  assert.match(search, /id="testOfferFilterLocality"/);
  assert.match(search, /id="testOfferFilterClear"/);
  assert.match(search, /id="testOfferFilterApply"/);
  assert.match(app, /function filterTestOfferResults\(items\)/);
  assert.match(app, /item\.branch_pincode/);
  assert.match(app, /item\.branch_locality\|\|item\.locality/);
  assert.match(app, /testOfferFilterApply.*addEventListener\('click'/);
  assert.match(app, /testOfferFilterClear.*addEventListener\('click'/);
  assert.doesNotMatch(app, /navigator\.geolocation/);
  assert.doesNotMatch(app, /diagnosticLocationPanel/);
  assert.match(app, /if\(q.length<2&&!testOfferFilters.pincode&&!testOfferFilters.locality\)/);
  assert.match(app, /testOfferFilterMessage.*compareTests\(\);/);
});

test("department offer filters accept a real six-digit PIN and compare exact branch PIN", () => {
  const start = app.indexOf("async function applyDepartmentOfferFilters()");
  const end = app.indexOf("async function selectDiagnosticDepartmentTest", start);
  assert.ok(start >= 0 && end > start);
  const handler = app.slice(start, end);
  assert.ok(handler.includes(String.raw`if(pin&&!/^\d{6}$/.test(pin))`));
  assert.match(handler, /if\(pin&&pincode!==pin\)return false/);
});

test("all diagnostic PIN filters fall back to nearest eligible branches within 100 km", () => {
  assert.match(app, /const NEARBY_PIN_RADIUS_KM=100/);
  assert.match(app, /async function lookupDiagnosticPinCoordinates\(pin\)/);
  assert.match(app, /https:\/\/pincodeindia\.net\.in\/api\/pincode\//);
  assert.match(app, /function diagnosticHaversineKm\(a,b\)/);
  assert.match(app, /distance<=NEARBY_PIN_RADIUS_KM/);
  assert.match(app, /sort\(\(x,y\)=>x\._distance-y\._distance\)/);
  assert.match(app, /async function filterTestOfferResults\(items\)/);
  assert.match(app, /const pinResult=await filterTestOfferResults\(services\)/);
  assert.match(app, /const pinResult=await applyNearestDiagnosticPinFallback\(rows,pin\)/);
  assert.match(app, /Nearby Diagnostic Centres within 100 km/);
  assert.match(app, /Nearby test offers within 100 km/);
  assert.match(app, /nearest eligible branch/);
});
