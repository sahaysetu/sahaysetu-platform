import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const adminCentre = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");
const journey = readFileSync(new URL("../public/journey-track.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");
const mobileNavigation = readFileSync(new URL("../public/mobile-navigation.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const integratedDoctor = readFileSync(new URL("../public/doctor-dashboard.js", import.meta.url), "utf8");
const doctorClinicWorkspace = readFileSync(new URL("../public/doctor-clinic-workspace.js", import.meta.url), "utf8");
const doctorWorkspace = integratedDoctor.slice(integratedDoctor.indexOf("/* ===== Integrated Doctor Dashboard module: public/doctor-workspace.js ===== */"), integratedDoctor.indexOf("/* ===== Integrated Doctor Dashboard module: public/telemedicine.js ===== */"));
const doctorPageHtml = readFileSync(new URL("../public/doctor-dashboard.html", import.meta.url), "utf8");
const doctorPageBootstrap = integratedDoctor.slice(integratedDoctor.indexOf("/* ===== Integrated Doctor Dashboard module: public/doctor-dashboard-bootstrap.js ===== */"));
const laboratoryPageHtml = readFileSync(new URL("../public/laboratory-dashboard.html", import.meta.url), "utf8");
const laboratoryPageController = readFileSync(new URL("../public/laboratory-dashboard.js", import.meta.url), "utf8");
const laboratoryPage = laboratoryPageHtml + "\\n" + laboratoryPageController;
const doctorPage = doctorPageHtml + "\n" + doctorPageBootstrap;
const prescription = readFileSync(new URL("../public/prescription.js", import.meta.url), "utf8");
const consumerBooking = readFileSync(new URL("../public/consumer-booking.js", import.meta.url), "utf8");

function route(startMarker, endMarker) {
  const start = worker.indexOf(startMarker);
  assert.notEqual(start, -1, "missing Worker route " + startMarker);
  const end = worker.indexOf(endMarker, start);
  assert.notEqual(end, -1, "missing Worker route boundary " + endMarker);
  return worker.slice(start, end);
}

test("all shared website UI assets are free of mojibake and retain UTF-8 document declarations", () => {
  const brokenEncoding = /(?:â€|â–|â™|âŒ|â—|âš|âœ|âž|â†|Ã—|Â·|â„|ï¼|âˆ)/;
  for (const [name, source] of [["homepage", html], ["patient app", app], ["Admin styles", css], ["journey tracker", journey], ["prescription", prescription], ["booking map link", consumerBooking], ["Doctor page", doctorPage]]) {
    assert.doesNotMatch(source, brokenEncoding, name + " contains mojibake");
  }
  for (const [name, source] of [["homepage", html], ["Doctor dashboard", doctorPage]]) {
    assert.match(source, /<meta\s+charset=["']utf-8["']/i, name + " must declare UTF-8");
  }
});

test("diagnostic checkout requires age and sex and returns them to operational dashboards", () => {
  assert.match(html, /name="patientAge" type="number"[^>]*required/);
  assert.match(html, /name="patientSex"[^>]*required/);
  assert.ok(app.includes("Enter a valid patient age between 0 and 120 years."));
  assert.ok(app.includes("Select the patient sex to continue."));
  assert.ok(app.includes("Age:</b>"));
  const booking = route('if(p==="/api/v1/requests"&&m==="POST")', 'if(p==="/api/v1/track"&&m==="POST")');
  assert.ok(booking.includes("patient_age,patient_sex"), "booking INSERT must persist age and sex");
  assert.ok(booking.includes("patientAge<0||patientAge>120"), "Worker must validate age");
  assert.ok(worker.includes("r.patient_age,r.patient_sex"), "laboratory dashboard API must return demographics");
  assert.ok(adminCentre.includes("patient_age") && adminCentre.includes("patient_sex"), "Admin cards must expose demographics");
  assert.ok(app.includes("Patient age"), "Agent card must show age only");
});

test("diagnostic checkout requires age and sex and exposes them only to relevant operational dashboards", () => {
  assert.match(html, /name="patientAge" type="number"[^>]*required/);
  assert.match(html, /name="patientSex"[^>]*required/);
  assert.ok(app.includes("Enter a valid patient age between 0 and 120 years."));
  assert.ok(app.includes("Select the patient sex to continue."));
  assert.ok(app.includes("<b>Age:</b>"));
  const booking = route('if(p==="/api/v1/requests"&&m==="POST")', 'if(p==="/api/v1/track"&&m==="POST")');
  assert.ok(booking.includes("patient_age,patient_sex"));
  assert.ok(booking.includes("patientAge<0||patientAge>120"));
  assert.ok(worker.includes("r.patient_age,r.patient_sex"));
  assert.ok(worker.includes("sr.patient_age,sr.patient_sex"));
  assert.ok(adminCentre.includes("patient_age") && adminCentre.includes("patient_sex"));
  assert.ok(app.includes("Patient age"));
  assert.ok(app.includes("Age / sex"));
});

test("public request tracking returns and renders the diagnostic laboratory name", () => {
  const trackingRoute = route('if(p==="/api/v1/track"&&m==="POST")', 'if(p==="/api/v1/account/provider/document"&&m==="POST")');
  assert.ok(trackingRoute.includes("p.name diagnostic_lab_name"), "public tracking API must return the laboratory name");
  assert.ok(trackingRoute.includes("LEFT JOIN providers p ON p.id=sr.provider_id AND p.provider_type='laboratory'"), "public tracking API must resolve the booked laboratory");
  assert.ok(app.includes("diagnosticCentreName(item)"), "public tracking card must display the booked laboratory");
});
test("patient diagnostic request cards and journey display the selected laboratory name", () => {
  const patientRequests = route('if(p==="/api/v1/account/requests"&&m==="GET")', 'if(p==="/api/v1/account/applications"&&m==="POST")');
  assert.ok(patientRequests.includes("p.name diagnostic_lab_name"), "patient requests API must return the laboratory name");
  assert.ok(patientRequests.includes("LEFT JOIN providers p ON p.id=sr.provider_id AND p.provider_type='laboratory'"), "patient requests API must resolve the selected laboratory");
  assert.ok(app.includes("diagnosticCentreName(r)"), "patient request card must display the laboratory name");
  assert.ok(app.includes("diagnosticHistoryMarkup(g.tracking_history||[],r.reference,diagnosticCentreName(r),method,r.status)"), "each fulfilment journey must receive the selected Diagnostic Centre name");
  assert.ok(app.includes("medical-journey-lab"), "journey must render the laboratory label");
});

test("homepage exposes separate Collection Agent application, sign-in and recovery forms", () => {
  for (const id of ["agentApplyForm", "agentLoginForm", "agentForgotForm"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing Collection Agent form " + id);
  }
  assert.match(html, /Create collection-agent account/);
  assert.match(html, /id="showAgentRegister"/);
  assert.match(html, /data-open-professional="collection_agent"/);
  assert.match(app, /collectionAgentAccessArea/);
  assert.match(html, /id="showAgentForgot"/);
  assert.match(html, /src="\/app\.js/);
  assert.match(css, /#agent-portal/);
  assert.match(css, /#agent-portal #agentLoginForm/);
  assert.match(css, /#agent-portal #agentForgotForm/);
});

test("Collection Agent application, sign-in and forgot-password controls reach matching Worker routes", () => {
  assert.match(app, /#agentApplyForm['"]\)\.addEventListener\('submit'/);
  assert.match(app, /\/api\/v1\/agent\/apply/);
  assert.match(app, /#agentLoginForm['"]\)\.addEventListener\('submit'/);
  assert.match(app, /\/api\/v1\/staff\/login/);
  assert.match(app, /#agentForgotForm['"]\)\.addEventListener\('submit'/);
  assert.match(app, /\/api\/v1\/staff\/forgot-password/);
  assert.match(worker, /if\(p==="\/api\/v1\/agent\/apply"&&m==="POST"\)/);
  assert.match(worker, /if\(p==="\/api\/v1\/staff\/login"&&m==="POST"\)/);
  assert.match(worker, /if\(p==="\/api\/v1\/staff\/forgot-password"&&m==="POST"\)/);
});

test("Agent sign-in revokes a newly issued staff session when the account role is wrong", () => {
  const loginHandler = app.slice(
    app.indexOf("$('#agentLoginForm').addEventListener('submit'"),
    app.indexOf("$('#agentOrderSearch')", app.indexOf("$('#agentLoginForm').addEventListener('submit'"))
  );
  assert.match(loginHandler, /if\(d\.role!=='collection_agent'\)/);
  assert.match(loginHandler, /\/api\/v1\/staff\/logout/);
  assert.match(loginHandler, /Authorization:'Bearer '\+d\.token/);
});

test("rejected agent assignment remains auditable while shared journey uses approved milestone wording", () => {
  assert.match(journey, /agent_assignment_rejected/);
  assert.match(journey, /Agent Assignment/);
  const response = route('if(p==="/api/v1/agent/job/respond"&&m==="POST")', 'if(p==="/api/v1/admin/staff"&&m==="POST")');
  assert.match(response, /UPDATE collection_jobs SET status='unassigned'/);
  assert.match(response, /agent_assignment_rejected/);
  assert.match(response, /INSERT INTO diagnostic_status_history/);
  assert.match(response, /await env\.DB\.batch\(statements\)/);
});

test("Admin cash reconciliation is read-only and connected to the Worker analytics GET route", () => {
  assert.match(adminCentre, /cashAnalytics:'\/api\/v1\/admin\/diagnostic-cash-analytics/);
  assert.match(adminCentre, /Cash analytics & reconciliation/);
  for (const key of ["missing_receipts", "amount_mismatches", "actor_mismatches", "orphan_receipts", "duplicate_receipt_orders"]) {
    assert.ok(adminCentre.includes(key), "missing reconciliation field " + key);
  }
  const analytics = route('if(p==="/api/v1/admin/diagnostic-cash-analytics"', 'if(p==="/api/v1/admin/diagnostic-cash-payments"');
  assert.match(analytics, /m==="GET"/);
  assert.match(analytics, /duplicate_receipt_orders/);
});

test("Admin availability writes use the revision-checked V2 publisher, not the retired legacy form", () => {
  assert.doesNotMatch(html, /id="availabilityForm"/);
  assert.doesNotMatch(app, /adminForm\('#availabilityForm','\/api\/v1\/admin\/availability'/);
  assert.match(adminCentre, /\/api\/v1\/admin\/availability\/bulk/);
  assert.match(adminCentre, /expectedVersion/);
  assert.match(worker, /if\(p==="\/api\/v1\/admin\/availability"&&m==="POST"\)return json\(\{ok:false,code:"AVAILABILITY_V2_REQUIRED"/);
  const guard = worker.indexOf('if(p==="/api/v1/admin/availability"&&m==="POST")return json');
  assert.ok(guard >= 0, "The retired direct-write route must return the V2-required response.");
});


test("public header keeps patient journeys and professional entry points distinct", () => {
  const header = html.slice(html.indexOf('<header class="top site-header">'), html.indexOf('</header>') + 9);
  assert.match(html, /styles\.css\?v=doctor-profile-card-compact-20261229-2/);
  assert.match(html, /mobile-navigation\.js\?v=20261223-stage2-nav-2/);
  assert.match(header, /id="mobileNavToggle"[^>]*aria-expanded="false"[^>]*aria-controls="siteNavigation"/);
  assert.match(header, /class="patient-nav-group"[^>]*role="group"[^>]*aria-label="Patient services"/);
  assert.match(header, /href="#care">Find a Doctor/);
  assert.match(header, /href="#diagnostics">Search Tests/);
  assert.match(header, /href="#account"[^>]*>Patient Account/);
  assert.match(header, /class="professional-nav-group"[^>]*role="group"[^>]*aria-label="Professional access"/);
  assert.match(header, /data-provider-role="doctor"/);
  assert.match(header, /data-provider-role="laboratory"/);
  assert.match(header, /data-provider-role="collection_agent"/);
  assert.match(header, /href="\/admin-centre\.html"/);
});

test("mobile navigation supports keyboard dismissal, focus restoration and route changes", () => {
  assert.match(mobileNavigation, /const isOpen=\(\)=>toggle\.getAttribute\('aria-expanded'\)==='true'/);
  assert.match(mobileNavigation, /firstControl=nav\.querySelector\('a,button'\)/);
  assert.match(mobileNavigation, /close\(\{restoreFocus:true\}\)/);
  assert.match(mobileNavigation, /event\.key==='Escape'/);
  assert.match(mobileNavigation, /addEventListener\('hashchange'/);
  assert.match(mobileNavigation, /addEventListener\('pageshow'/);
  assert.match(mobileNavigation, /matchMedia\('\(min-width: 1051px\)'\)/);
});

test("mobile header provides touch-sized controls and a single-column expandable navigation", () => {
  assert.match(css, /\.mobile-nav-toggle[^}]*width:46px;height:44px/s);
  assert.match(css, /\.site-navigation\.is-open\{display:flex\}/);
  assert.match(css, /\.patient-nav-group>a\{display:flex;align-items:center;min-height:48px/);
  assert.match(css, /\.professional-nav-group\{display:grid;grid-template-columns:1fr 1fr/);
});


test("Patient Account opens its isolated account centre without navigating away from the homepage", () => {
  assert.match(app, /Patient authentication is a separate, keyboard-accessible modal/);
  assert.match(app, /a\[href="#account"\]/);
  assert.match(app, /panel\.hidden=false/);
  assert.match(app, /patient-account-open/);
  assert.match(app, /closePatientAccount/);
});

test("Doctor, Laboratory and Collection Agent access opens separate role-specific journeys", () => {
  assert.match(app, /querySelectorAll\('\[data-provider-role\]'\)/);
  assert.match(app, /openProfessionalAccess\(link\.dataset\.providerRole\)/);
  assert.match(app, /\['doctor','laboratory','collection_agent'\]/);
  assert.match(app, /location\.assign\('\/laboratory-dashboard\.html'\)/);
  assert.match(app, /roleInput\.value=role/);
  assert.match(app, /agentAccessArea\.hidden=role!=='collection_agent'/);
  assert.match(app, /professionalAuthTitle/);
  assert.match(app, /providerLoginForm/);
  assert.match(app, /providerForgotForm/);
});

test("Header cart opens the shared diagnostic cart drawer and reflects the existing cart state", () => {
  assert.match(app, /e\.target\.closest\('#openMyCart'\)\)\{openMyCart\(\);return\}/);
  assert.match(app, /#headerCartCount/);
  assert.match(app, /#drawerCartCount/);
  assert.match(app, /#drawerProceed/);
});

test("Patient sign-in rejects professional accounts and revokes the mismatched session", () => {
  const login = app.slice(app.indexOf("$('#loginForm').addEventListener('submit'"), app.indexOf("$('#forgotPasswordForm').addEventListener('submit'"));
  assert.match(login, /d\.user\?\.role!=='patient'/);
  assert.match(login, /\/api\/v1\/auth\/logout/);
  assert.match(login, /Authorization:'Bearer '\+d\.token/);
  assert.ok(login.indexOf("d.user?.role!=='patient'") < login.indexOf("sessionStorage.setItem('ss_account_token'"));
});

test("Shared professional sign-in is Doctor-only; Laboratory has a separate entry point", () => {
  const login = app.slice(app.indexOf("$('#providerLoginForm').addEventListener('submit'"), app.indexOf("$('#providerForgotForm').addEventListener('submit'"));
  assert.match(login, /d\.user\?\.role!=='doctor'/);
  assert.match(login, /\/api\/v1\/auth\/logout/);
  assert.match(login, /Authorization:'Bearer '\+d\.token/);
  assert.ok(login.indexOf("d.user?.role!=='doctor'") < login.indexOf("sessionStorage.setItem('ss_account_token'"));
  assert.ok(login.includes("if(d.user.role==='doctor'){sessionStorage.setItem('ss_account_user'"));
  assert.doesNotMatch(login, /laboratory-dashboard/);
});

test("Patient Account modal closes on Escape and restores focus to its opener", () => {
  assert.match(html, /id="account"[^>]*role="dialog"[^>]*tabindex="-1"/);
  assert.match(app, /let patientAccountOpener=null/);
  assert.match(app, /if\(e\.key==='Escape'\)\{e\.preventDefault\(\);closePatientAccount\(\)/);
  assert.match(app, /patientAccountOpener\?\.isConnected\)patientAccountOpener\.focus/);
});

test("Patient Account modal traps keyboard focus and supports backdrop dismissal", () => {
  assert.match(app, /if\(e\.key!=='Tab'\)return/);
  assert.match(app, /if\(e\.shiftKey&&\(document\.activeElement===first/);
  assert.match(app, /document\.activeElement===last/);
  assert.match(app, /e\.target===\$\('#account'\)\)closePatientAccount/);
});

test("Homepage cache-busts the updated authentication and account-modal controller", () => {
  assert.match(html, /app\.js\?v=doctor-appointment-tracking-20261229-4/);
});

test("Guest diagnostic checkout bypasses premature native validation and opens in-modal patient access", () => {
  assert.ok(app.includes("$"+"('#requestForm').noValidate=true"));
  assert.ok(app.includes("showDiagnosticCheckoutAuth()"));
  assert.ok(app.includes("diagnosticSubmitButton.addEventListener('click'"));
  assert.ok(app.includes("diagnosticSubmitButton.type='button'"));
  assert.ok(app.includes("Enter a valid 6-digit PIN code"));
  assert.ok(app.includes("genericCart=isGenericDiagnosticCart(),pinValue=String(pin.value||'').replace(/[^0-9]/g,'')"), "PIN validation must normalize digits before checking length");
  assert.ok(app.includes("$('#collectionPincode').addEventListener('input'"), "editing the PIN must clear stale validation and normalize the field");
});

test("Patient dashboard password change ends the old session and returns to sign-in with success feedback", () => {
  const handler = app.slice(app.indexOf("$"+"('#changePasswordForm').addEventListener('submit'"), app.indexOf("document.addEventListener('click',async e=>{const b=e.target.closest('[data-view-encounter]')"));
  assert.ok(handler.includes("api('/api/v1/auth/change-password'"), "patient dashboard must call the authenticated password-change route");
  assert.ok(handler.includes("closePatientDashboard()"), "successful password change must close the stale dashboard shell");
  assert.ok(handler.includes("openAuthPanel('#loginForm')"), "successful password change must reveal the sign-in form");
  assert.ok(handler.includes("accountMsg('#loginMessage'"), "successful password change must show explicit success feedback");
  assert.ok(handler.includes("sessionStorage.removeItem('ss_account_token')"), "old patient session token must be cleared after password change");
});

test("Patient account registration, login, recovery and reset forms are wired to their Worker routes", () => {
  for (const id of ["registerForm", "loginForm", "forgotPasswordForm", "resetPasswordForm"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing patient authentication form " + id);
  }
  assert.match(app, /#registerForm['"]\)\.addEventListener\('submit'[\s\S]*?\/api\/v1\/auth\/register/);
  assert.match(app, /#loginForm['"]\)\.addEventListener\('submit'[\s\S]*?\/api\/v1\/auth\/login/);
  assert.match(app, /#forgotPasswordForm['"]\)\.addEventListener\('submit'[\s\S]*?\/api\/v1\/auth\/forgot-password/);
  assert.match(app, /#resetPasswordForm['"]\)\.addEventListener\('submit'[\s\S]*?\/api\/v1\/auth\/reset-password/);
  for (const route of ["/api/v1/auth/register", "/api/v1/auth/login", "/api/v1/auth/forgot-password", "/api/v1/auth/reset-password"]) {
    assert.ok(worker.includes('if(p==="' + route + '"'), "missing Worker route " + route);
  }
});

test("Professional registration, sign-in and recovery are wired to restricted provider Worker routes", () => {
  for (const id of ["providerRegisterForm", "providerLoginForm", "providerForgotForm"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing professional authentication form " + id);
  }
  assert.match(app, /#providerRegisterForm['"]\)\.addEventListener\('submit'[\s\S]*?\/api\/v1\/provider\/register/);
  assert.match(app, /#providerLoginForm['"]\)\.addEventListener\('submit'[\s\S]*?\/api\/v1\/auth\/login/);
  assert.match(app, /#providerForgotForm['"]\)\.addEventListener\('submit'[\s\S]*?\/api\/v1\/auth\/forgot-password/);
  const registration = worker.slice(worker.indexOf('if(p==="/api/v1/provider/register"'), worker.indexOf('if(p==="/api/v1/auth/register"'));
  assert.match(registration, /!\["doctor","laboratory"\]\.includes\(role\)/);
});

test("Doctor logout is owned by the dedicated Doctor controller and revokes its bearer session", () => {
  assert.match(doctorPageBootstrap, /async function signOut\(\)/);
  assert.match(doctorPageBootstrap, /\/api\/v1\/auth\/logout/);
  assert.match(doctorPageBootstrap, /sessionStorage\.removeItem\(TOKEN_KEY\)/);
  assert.match(doctorPageBootstrap, /location\.replace\('\/#join'\)/);
  assert.match(doctorWorkspace, /window\.deactivateDoctorPortal=function\(\)/);
});

test("A Collection Agent rejected by Staff Admin login has its issued session revoked", () => {
  const login = adminCentre.slice(adminCentre.indexOf("async function login(form,type)"), adminCentre.indexOf("$('#superLoginForm').addEventListener"));
  assert.match(login, /\/api\/v1\/staff\/logout/);
  assert.match(login, /Authorization:'Bearer '\+token/);
  assert.ok(login.indexOf("Authorization:'Bearer '+token") < login.indexOf("token='';role=''"));
});

test("Doctor workspace exposes a visible sign-out action wired to the account logout lifecycle", () => {
  assert.match(doctorWorkspace, /id="doctorWorkspaceLogout"/);
  assert.match(doctorWorkspace, /Sign out of Doctor workspace/);
  assert.match(doctorWorkspace, /window\.doctorSignOut\?\.\(\)/);
});


test("Doctor-only runtime modules are isolated from the patient homepage", () => {
  assert.equal(existsSync(new URL("../public/doctor-role-router.js", import.meta.url)), false);
  assert.ok(existsSync(new URL("../recovery/live-preview-reference-2026-12-21/assets/doctor-role-router.js", import.meta.url)),
    "preserve the recovered historical reference copy for audit only");
  assert.doesNotMatch(html, /doctor-role-router\.js/);
  assert.doesNotMatch(html, /doctor-workspace\.js/);
  assert.doesNotMatch(html, /doctor-clinic-workspace\.js/);
  assert.doesNotMatch(html, /telemedicine\.js/);
  assert.match(doctorPage, /doctor-dashboard\.js\?v=doctor-dashboard-photo-direct-crop-20261229-9/);
});

test("Doctor sidebar sections isolate their own content across all Doctor runtime modules", () => {
  assert.match(doctorWorkspace, /\['profile','#doctorProviderApplication'\]/);
  assert.match(doctorWorkspace, /const target=key==='account'\?document\.querySelector\(selector\):ops\.querySelector\(selector\)/);
  assert.match(doctorWorkspace, /if\(key==='profile'\)[\s\S]*?ops\.querySelector\('#providerStatus'\)/);
  assert.match(doctorWorkspace, /\[data-dw-section\]\[hidden\]\{display:none!important/);
  assert.match(doctorWorkspace, /content\.querySelectorAll\('\[data-dw-section\]'\)\.forEach\(panel=>panel\.hidden=panel\.dataset\.dwSection!==active\)/);
  assert.match(doctorPageBootstrap, /window\.activateDoctorPortal\?\.\(\)/);
  assert.match(doctorPage, /doctor-dashboard\.js\?v=doctor-dashboard-photo-direct-crop-20261229-9/);
  const integratedDoctor = readFileSync(new URL("../public/doctor-dashboard.js", import.meta.url), "utf8");
  for (const moduleName of ["doctor-workspace.js","doctor-api.js","telemedicine.js","profile-photo-upload.js","doctor-dashboard-bootstrap.js"]) assert.ok(integratedDoctor.includes("public/"+moduleName));
  assert.ok(doctorClinicWorkspace.includes("window.loadDoctorClinicWorkspace=async function"));
});

test("Doctor workspace is a standalone application with a single isolated authentication controller", () => {
  assert.ok(doctorPage.includes('id="doctorWorkspaceRoot"'));
  assert.ok(doctorPage.includes('id="doctorOperations"'));
  assert.match(doctorPage, /doctor-dashboard\.js\?v=doctor-dashboard-photo-direct-crop-20261229-9/);
  assert.equal((doctorPage.match(/<script[^>]+src=/g)||[]).length,3);
  assert.ok(doctorPage.indexOf('profile-photo-upload.js') < doctorPage.indexOf('doctor-dashboard.js'));
  assert.ok(doctorPage.indexOf("doctor-clinic-workspace.js") < doctorPage.indexOf("doctor-dashboard.js"));
  const integratedDoctor = readFileSync(new URL("../public/doctor-dashboard.js", import.meta.url), "utf8");
  for (const moduleName of ["doctor-dashboard-bootstrap.js","doctor-workspace.js","doctor-api.js","telemedicine.js","profile-photo-upload.js"]) assert.ok(integratedDoctor.includes("public/"+moduleName));
  assert.ok(doctorClinicWorkspace.includes("window.loadDoctorClinicWorkspace=async function"));
  assert.ok(!doctorPage.includes('src="/app.js'));
  assert.ok(!doctorPage.includes('id="siteNavigation"'));
  assert.ok(!doctorPage.includes('id="myCartDrawer"'));
  assert.ok(doctorWorkspace.includes('window.activateDoctorPortal=function()'));
  assert.ok(doctorWorkspace.includes('window.deactivateDoctorPortal=function()'));
  assert.ok(!doctorWorkspace.includes('bootstrapDoctorWorkspaceFromLogin'));
  assert.ok(!doctorWorkspace.includes('window.loadAccount'));
  assert.ok(app.includes("location.replace('/doctor-dashboard.html')"));
  assert.ok(!app.includes('isDoctorDashboardPath'));
  assert.ok(!app.includes('identityFallback'));
});

test("extensionless and .html Doctor dashboard routes both serve the standalone Doctor HTML asset", () => {
  const routeStart = worker.indexOf('if(p==="/doctor-dashboard"||p==="/doctor-dashboard.html"){');
  const routeEnd = worker.indexOf('if(p==="/admin-centre.html"', routeStart);
  assert.ok(routeStart >= 0 && routeEnd > routeStart, "explicit Doctor dashboard asset route exists before the generic asset fallback");
  const route = worker.slice(routeStart, routeEnd);
  assert.match(route, /doctorAssetUrl\.pathname="\/doctor-dashboard\.html"/);
  assert.match(route, /env\.ASSETS\.fetch\(new Request\(doctorAssetUrl,req\)\)/);
  assert.match(route, /headers\.set\("Cache-Control","no-store"\)/);
});
test("approved or previously submitted laboratory accounts cannot submit duplicate applications", () => {
  const applicationRoute = route('if(p==="/api/v1/account/applications"&&m==="POST")', 'if(p==="/api/v1/track"&&m==="POST")');
  assert.match(applicationRoute, /SELECT id FROM providers WHERE user_id=\? OR lower\(email\)=lower\(\?\)/);
  assert.match(applicationRoute, /SELECT reference,status FROM provider_applications WHERE user_id=\? OR lower\(email\)=lower\(\?\)/);
  assert.match(applicationRoute, /PROVIDER_APPLICATION_EXISTS/);
  assert.match(applicationRoute, /You cannot submit another application/);
  const providerRoute = route('if(p==="/api/v1/account/provider"&&m==="GET")', 'if(p==="/api/v1/lab-packages"&&m==="GET")');
  assert.match(providerRoute, /provider_applications WHERE user_id=\? OR lower\(email\)=lower\(\?\)/);
  assert.match(laboratoryPageController, /\$\('#laboratoryApplyForm'\)\.hidden=!!p\|\|!!a/);
});
test("Laboratory Operations is a standalone application with its own role-checked authentication", () => {
  assert.ok(laboratoryPageController.includes("api('/api/v1/auth/me')"));
  assert.ok(laboratoryPageController.includes("d.user?.role!=='laboratory'"));
  assert.ok(laboratoryPageController.includes("location.replace('/laboratory-dashboard.html')"));
  assert.ok(laboratoryPageController.includes("/api/v1/account/provider/diagnostic-status"));
  assert.ok(laboratoryPageController.includes("/api/v1/account/provider/diagnostic-group-status"));
  assert.ok(laboratoryPageController.includes("/api/v1/account/provider"));
  assert.ok(!laboratoryPageController.includes("/api/v1/diagnostics/cash-payment/confirm"));
  assert.ok(laboratoryPageController.includes("data-diagnostic-status"));
});

test("Extensionless and .html Laboratory dashboard routes serve the standalone application securely", () => {
  const routeStart = worker.indexOf('if(p==="/laboratory-dashboard"||p==="/laboratory-dashboard.html"){');
  const routeEnd = worker.indexOf('if(p==="/admin-centre.html"', routeStart);
  assert.ok(routeStart >= 0 && routeEnd > routeStart);
  const route = worker.slice(routeStart, routeEnd);
  assert.match(route, /laboratoryAssetUrl\.pathname="\/laboratory-dashboard\.html"/);
  assert.match(route, /env\.ASSETS\.fetch\(new Request\(laboratoryAssetUrl,req\)\)/);
  assert.match(route, /headers\.set\("Cache-Control","no-store"\)/);
});
test("Doctor workspace controller validates the real session before revealing the workspace", () => {
  assert.ok(doctorPage.includes("request('/api/v1/auth/me')"));
  assert.ok(doctorPage.includes("auth.user?.role!=='doctor'"));
  assert.ok(doctorPage.indexOf("request('/api/v1/auth/me')") < doctorPage.indexOf("window.activateDoctorPortal?.()"));
  assert.ok(doctorPage.includes("window.doctorSignOut=signOut"));
});


test("patient-facing booking entry points replace the retired generic service-request journey", () => {
  assert.match(html, /href="#care">Find a Doctor/);
  assert.match(html, /href="#diagnostics">Search Tests/);
  assert.match(html, /href="#track">Track Booking/);
  assert.doesNotMatch(html, /href="#request"/);
  assert.match(html, /BOOKING TRACKING/);
  assert.match(html, /Track your booking/);
  assert.ok(html.includes("<b>My Bookings</b>"));
  assert.ok(html.includes("<small>My bookings</small>"));
  assert.ok(app.includes("<h2>Start a booking</h2>"));
  assert.match(app, /data-patient-home-target="care">Find a Doctor/);
  assert.match(app, /data-patient-home-target="diagnostics">Search Tests/);
  assert.doesNotMatch(app, /data-patient-home-target="request"/);
  assert.match(app, /Total bookings/);
  assert.ok(app.includes('<span>▣</span>My Bookings'));
  assert.doesNotMatch(app, /href="#request"|Request diagnostic service|legacy test type/);
});

test("patient diagnostic timelines use only the approved Home Collection and Centre Visit milestones", () => {
  for (const label of ["Service Confirmed", "Agent Assignment", "On the way", "Arrived", "Procedure done", "Test going on at Diagnostic centre", "Report Ready", "Patient Arrived"]) {
    assert.ok(app.includes(label), "missing approved journey label " + label);
  }
  for (const retired of ["Booking received", "Booking confirmed", "Sample collected at centre", "Testing in progress", "Testing completed", "Received at lab", "Agent assigned"]) {
    assert.ok(!app.includes(retired), "retired patient-facing journey wording remains: " + retired);
  }
  assert.match(app, /const diagnosticCentreVisitStages=\[\s*\{status:'confirmed'/);
  assert.match(app, /const diagnosticJourneyStages=\[\s*\{status:'confirmed'/);
  assert.ok(app.includes("medical-journey-list"), "patient tracking must use the vertical milestone timeline");
  const publicTracking=app.slice(app.indexOf("$('#trackForm').addEventListener('submit'"), app.indexOf("function diagnosticProgressLabel"));
  assert.ok(publicTracking.includes("diagnosticHistoryMarkup(events,item.reference,diagnosticCentreName(item),home?'home':'visit',item.status)"), "Track Booking fulfilment groups must render the shared approved vertical milestone journey");
  assert.ok(publicTracking.includes("else if(item.care_type==='diagnostic')"), "diagnostic-only fallback must remain scoped to diagnostic bookings");
  assert.ok(publicTracking.includes("html+=doctorAppointmentJourneyMarkup(item)"), "Doctor appointments must render their own appointment journey");
  assert.ok(!publicTracking.includes("const timeline=events.length?"), "Track Booking must not render the retired grey event-only timeline");
  assert.ok(css.includes("#trackResult .medical-journey-item.complete") && css.includes("#trackResult .medical-journey-item.current") && css.includes("#trackResult .medical-journey-item.upcoming"), "Track Booking completed, current and upcoming stages must have separate visual states");
  assert.ok(!app.includes("medical-journey-ecg"), "patient tracking must not render ECG decoration");
});


test("Doctor booking tracking displays Doctor Appointment, doctor identity and consultation type instead of raw care_type", () => {
  const trackStart = app.indexOf("$('#trackForm').addEventListener('submit'");
  const trackEnd = app.indexOf("function doctorAppointmentJourneyMarkup(", trackStart);
  const tracking = app.slice(trackStart, trackEnd);
  assert.ok(tracking.includes("doctorBooking?'Doctor Appointment'"));
  assert.ok(tracking.includes("String(item.care_type||'').trim().toLowerCase()"), "tracking must normalize care_type before displaying Doctor Appointment");
  assert.ok(tracking.includes("Teleconsultation (Video)"));
  assert.ok(tracking.includes("item.doctor_name"));
  assert.ok(tracking.includes("Teleconsultation (Video)"));
  assert.ok(tracking.includes("In-clinic Consultation"));
  const accountStart = app.indexOf("function renderAccountRequests(");
  const accountEnd = app.indexOf("function formatSavedAddress(", accountStart);
  const account = app.slice(accountStart, accountEnd);
  assert.ok(account.includes("doctorBooking?'Doctor Appointment'"));
  assert.ok(account.includes("r.doctor_name"));
  assert.ok(worker.includes("dp.name doctor_name,dp.specialty doctor_specialty"));
  assert.ok(worker.includes("LEFT JOIN providers dp ON dp.id=sr.provider_id AND dp.provider_type='doctor'"));
});

test("Doctor consultations use a dedicated appointment journey and never show diagnostic milestones or duplicate generic history", () => {
  const start = app.indexOf("function doctorAppointmentJourneyMarkup(");
  const end = app.indexOf("function diagnosticProgressLabel(", start);
  assert.ok(start >= 0 && end > start, "dedicated Doctor appointment journey must exist");
  const renderer = app.slice(start, end);
  for (const label of ["Appointment Requested", "Awaiting decision", "Confirmed", "Rejected", "Rescheduled", "Appointment Completed", "Rescheduling note"]) {
    assert.ok(renderer.includes(label), "Doctor journey missing " + label);
  }
  assert.ok(!renderer.includes("Admin Coordination"), "patient Doctor appointment journey must not expose internal Admin coordination");
  assert.ok(!renderer.includes("coordinates with you"), "patient journey must not describe internal Admin coordination");
  assert.ok(renderer.includes("stages.length+' stages'"), "stage count must reflect the three visible appointment stages");
  assert.ok(renderer.includes("appointment_done"));
  assert.ok(renderer.includes("rescheduled.note"));
  const trackStart = app.indexOf("$('#trackForm').addEventListener('submit'");
  const trackEnd = app.indexOf("function doctorAppointmentJourneyMarkup(", trackStart);
  const tracking = app.slice(trackStart, trackEnd);
  assert.ok(tracking.includes("html+=doctorAppointmentJourneyMarkup(item)"));
  assert.ok(tracking.includes("item.care_type==='diagnostic'&&item.service_journey?.length"), "legacy diagnostic lifecycle history must remain diagnostic-only");
  const accountStart = app.indexOf("function renderAccountRequests(");
  const accountEnd = app.indexOf("function formatSavedAddress(", accountStart);
  const account = app.slice(accountStart, accountEnd);
  assert.ok(account.includes("appointmentJourney"));
  assert.ok(account.includes("!doctorAppointment&&r.service_journey?.length"), "generic duplicate history must not render for Doctor appointments");
  assert.ok(css.includes(".doctor-appointment-journey") && css.includes(".doctor-journey-stage.current"));
});

test("All service dashboards use the shared vertical milestone tracking design", () => {
  assert.ok(journey.includes("ssj-timeline"), "Admin and shared provider journey must be vertical");
  assert.ok(!journey.includes("ssj-rail"), "shared journey must not use the old horizontal rail");
  assert.ok(laboratoryPageController.includes("SahaysetuJourneyTrack?.render"), "Laboratory Operations must render the shared journey");
  assert.ok(adminCentre.includes("SahaysetuJourneyTrack?.render"), "Admin journey detail must render the shared journey");
  assert.ok(doctorWorkspace.includes("doctor-service-journey"), "Doctor appointments must display the vertical service journey when supplied");
  assert.ok(css.includes(".medical-journey-list") && css.includes(".ssj-timeline") && css.includes(".lab-history"), "shared vertical timeline styles must cover patient and provider history");
  assert.ok(css.includes(".diagnostic-history"), "Collection Agent and operational activity histories must use vertical milestones");
  assert.ok(journey.includes("requested:'confirmed'"), "legacy requested event is normalized to Service Confirmed when later operations prove confirmation");
  assert.ok(journey.includes("data-stage-status"), "each stage exposes completed, current or upcoming state");
  assert.ok(journey.includes("<h3>Service Journey</h3>") && journey.includes("Diagnostic Centre: <b>"), "provider journey header must match the clean patient Track Booking design");
  assert.ok(!journey.includes("ssj-stage-detail") && !journey.includes("SERVICE UPDATE DETAILS"), "provider journey must not render the old Details buttons or detail modal");
  assert.ok(css.includes(".ssj-stage,.ssj-stage.done,.ssj-stage.current,.ssj-stage.upcoming") && css.includes("border:0!important") && css.includes("background:transparent!important"), "provider journey must reset the old oversized bordered stage cards");
  assert.ok(css.includes(".ssj-stage.done .ssj-stage-state") && css.includes(".ssj-stage.current .ssj-stage-state"), "provider journey must show compact Completed and Current state pills");
  assert.ok(app.includes("window.SahaysetuJourneyTrack?.render(host,j)"), "Collection Agent assignments must use the same shared journey renderer");
  assert.ok(css.includes(".ssj-stage.done .ssj-marker") && css.includes(".ssj-stage.current .ssj-marker") && css.includes(".ssj-stage.upcoming .ssj-marker"), "completed, current and upcoming milestones have distinct colours");
  assert.ok(!laboratoryPageController.includes("'<ol class=\"lab-history\">'+history"), "Laboratory does not show the retired event-only history list");
});

test("Laboratory and Collection Agent dashboards use the approved operational journey wording", () => {
  for (const label of ["Service Confirmed", "Patient Arrived", "Test going on at Diagnostic centre", "Report Ready"]) {
    assert.ok(laboratoryPageController.includes(label), "missing laboratory label " + label);
  }
  for (const label of ["Agent Assignment", "On the way", "Arrived", "Procedure done"]) {
    assert.ok(app.includes(label), "missing Collection Agent label " + label);
  }
  assert.ok(journey.includes("Centre Visit"));
  assert.ok(journey.includes("Home Collection"));
  assert.ok(journey.includes("Report Ready"));
});

test("Diagnostic Centre catalogues render compact expandable test cards with independent centre search", () => {
  assert.ok(app.includes("function renderCompactDiagnosticServiceCard"));
  assert.ok(app.includes("centre-test-compact"));
  assert.ok(app.includes("centre-test-expanded"));
  assert.ok(app.includes("data-centre-test-search-toggle"));
  assert.ok(app.includes("data-centre-test-search"));
  assert.ok(app.includes("No tests or packages match your search in this centre."));
  assert.ok(app.includes("current.closest('.centre-service-list')"));
  assert.ok(app.includes("if(item!==current)item.open=false"));
  assert.ok(css.includes(".centre-test-compact"));
  assert.ok(css.includes(".centre-test-item[open]"));
});
