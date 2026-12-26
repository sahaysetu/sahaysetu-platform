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
const doctorWorkspace = readFileSync(new URL("../public/doctor-workspace.js", import.meta.url), "utf8");
const doctorPage = readFileSync(new URL("../public/doctor-dashboard.html", import.meta.url), "utf8");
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
  assert.ok(app.includes("diagnosticHistoryMarkup(r.tracking_history,r.reference,diagnosticCentreName(r))"), "journey must receive the laboratory name");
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

test("rejected agent assignment is recorded by the Worker and rendered as awaiting reassignment", () => {
  assert.match(journey, /agent_assignment_rejected:'agent_assigned'/);
  assert.match(journey, /agent_assignment_rejected:'Agent declined assignment — awaiting reassignment'/);
  assert.match(journey, /titleForStatus\[e\.status\]/);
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
  assert.match(html, /styles\\.css\\?v=20261226-provider-workspace-lifecycle-1/);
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

test("Professional sign-in rejects patient accounts and revokes the mismatched session", () => {
  const login = app.slice(app.indexOf("$('#providerLoginForm').addEventListener('submit'"), app.indexOf("$('#providerForgotForm').addEventListener('submit'"));
  assert.match(login, /!\['doctor','laboratory'\]\.includes\(d\.user\?\.role\)/);
  assert.match(login, /\/api\/v1\/auth\/logout/);
  assert.match(login, /Authorization:'Bearer '\+d\.token/);
  assert.ok(login.indexOf("!['doctor','laboratory'].includes(d.user?.role)") < login.indexOf("sessionStorage.setItem('ss_account_token'"));
  assert.ok(login.includes("sessionStorage.setItem('ss_account_user'"));
  assert.ok(login.indexOf("sessionStorage.setItem('ss_account_user'") < login.indexOf("if(d.user.role==='doctor'){location.replace('/doctor-dashboard.html')"));
  assert.doesNotMatch(login, /if\(d\.user\.role==='doctor'\)\{const loaded=await loadAccount/);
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
  assert.match(html, /app\\.js\\?v=20261226-provider-workspace-lifecycle-1/);
});

test("Guest diagnostic checkout bypasses premature native validation and opens in-modal patient access", () => {
  assert.ok(app.includes("$"+"('#requestForm').noValidate=true"));
  assert.ok(app.includes("showDiagnosticCheckoutAuth()"));
  assert.ok(app.includes("diagnosticSubmitButton.addEventListener('click'"));
  assert.ok(app.includes("diagnosticSubmitButton.type='button'"));
  assert.ok(app.includes("Enter a valid 6-digit PIN code"));
  assert.ok(app.includes("const pinValue=String(pin.value||'').replace(/[^0-9]/g,'')"), "PIN validation must normalize digits before checking length");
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

test("Doctor logout clears the shared role identity and explicitly tears down the Doctor workspace", () => {
  const logout = app.slice(app.indexOf("const accountLogoutHandler="), app.indexOf("$('#accountLogout').addEventListener"));
  assert.match(logout, /window\.sahaysetuAccountUser=null/);
  assert.match(logout, /window\.deactivateDoctorPortal\?\.\(\)/);
  assert.ok(logout.indexOf("window.sahaysetuAccountUser=null") < logout.indexOf("window.deactivateDoctorPortal?.()"));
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
  assert.match(doctorWorkspace, /document\.querySelector\('#accountLogout'\)\?\.click\(\)/);
});


test("obsolete standalone Doctor role router is removed from runtime assets", () => {
  assert.equal(existsSync(new URL("../public/doctor-role-router.js", import.meta.url)), false);
  assert.ok(existsSync(new URL("../recovery/live-preview-reference-2026-12-21/assets/doctor-role-router.js", import.meta.url)),
    "preserve the recovered historical reference copy for audit only");
  assert.doesNotMatch(html, /doctor-role-router\.js/);
  assert.match(html, /doctor-workspace\.js/);
});

test("Doctor workspace has one controller for entry, shell ownership and teardown", () => {
  assert.ok(html.includes('doctor-workspace.js?v=20261226-provider-workspace-lifecycle-1'));
  assert.ok(!html.includes('doctor-role-router.js'));
  assert.ok(doctorWorkspace.includes('window.activateDoctorPortal=function()'));
  assert.ok(doctorWorkspace.includes('window.deactivateDoctorPortal=function()'));
  assert.ok(doctorWorkspace.includes("shell.querySelector('#doctorWorkspaceLogout')"));
  assert.ok(doctorWorkspace.includes("body> *:not(#doctorWorkspaceShell)"));
  assert.ok(doctorWorkspace.includes("data-doctor-hidden"));
  assert.ok(!doctorWorkspace.includes("document.body.replaceChildren(shell)"));
  assert.ok(!doctorWorkspace.includes("originalBodyNodes"));
  assert.ok(doctorPage.includes("<title>SAHAYSETU | Doctor Dashboard</title>"));
  assert.ok(doctorPage.includes('class="doctor-standalone"'));
  assert.ok(doctorPage.includes('id="doctorBootStatus"'));
  assert.ok(doctorPage.includes("window.loadAccount()"));
  assert.ok(doctorPage.includes("user?.role==='doctor'"));
  assert.ok(doctorPage.includes("Doctor sign-in required"));
  const bookingSource = app;
  assert.match(html, /<option value="diagnostic">Diagnostic service<\/option>/);assert.doesNotMatch(html, /<option value="in_person">In-person doctor appointment<\/option>/);assert.doesNotMatch(html, /<option value="video">WhatsApp video consultation request<\/option>/);assert.ok(bookingSource.includes("function openDoctorBooking(index)"));assert.ok(bookingSource.includes("DOCTOR APPOINTMENT"));assert.ok(bookingSource.includes("if(b.dataset.type==='doctor')"));
  assert.ok(bookingSource.includes("dateInput.required=diagnostic"));
  assert.ok(bookingSource.includes("timeSelect.required=diagnostic"));
  assert.ok(bookingSource.includes("clinicSelect.required=false"));
  assert.ok(bookingSource.includes("diagnostic-availability"));
  assert.ok(doctorPage.indexOf('doctor-workspace.js') < doctorPage.indexOf('app.js'));
  assert.ok(doctorPage.includes('app.js?v=20261226-provider-workspace-lifecycle-1'));
  assert.ok(html.indexOf('doctor-workspace.js') < html.indexOf('app.js'));
  assert.ok(!doctorPage.includes("setTimeout(()=>{if(!document.body.classList.contains('doctor-dashboard-mode'))location.replace('/#join')"));
  assert.ok(app.includes("location.replace('/doctor-dashboard.html')"));
  assert.ok(app.includes("isDoctorDashboardPath()&&accountUser.role!=='doctor'"));
});

test("Doctor successful login snapshot is consumed before the fallback auth-me bootstrap", () => {
  assert.ok(app.includes("sessionStorage.setItem('ss_account_user'"));
  assert.ok(app.includes("window.bootstrapDoctorWorkspaceFromLogin=function(identity)"));
  assert.ok(doctorPage.includes("window.bootstrapDoctorWorkspaceFromLogin(cachedIdentity)"));
  assert.ok(doctorPage.indexOf("window.bootstrapDoctorWorkspaceFromLogin(cachedIdentity)") < doctorPage.indexOf("window.loadAccount()"));
});


test("professional workspace handoff is immediate and approval-gated", () => {
  assert.ok(app.includes("openLaboratoryWorkspace();const loaded=await loadAccount(d.user)"));
  assert.ok(app.includes("labRefreshTimer=setInterval(()=>{if(accountToken&&accountUser?.role==='laboratory'&&document.visibilityState==='visible')loadLaboratoryOrders().catch(()=>{})},30000)"));
  assert.ok(!app.includes("setInterval(()=>{if(accountToken&&accountUser?.role==='laboratory'&&document.visibilityState==='visible')loadAccount().catch(()=>{})},5000)"));
  assert.ok(app.includes("if(accountUser.role==='doctor'&&isDoctorDashboardPath()){document.body.classList.add('doctor-dashboard-mode');}"));
  assert.ok(app.includes("window.loadAccount?.(identity)"));
  assert.ok(app.includes("if(appPanel)appPanel.hidden=providerApproved"));
  assert.ok(app.includes("doctorOps.hidden=accountUser.role!=='doctor'"));
  assert.ok(css.includes("body.doctor-dashboard-mode #doctorOperations[hidden]"));
  assert.ok(doctorPage.includes("app.js?v=20261226-provider-workspace-lifecycle-1"));
  assert.ok(html.includes("doctor-workspace.js?v=20261226-provider-workspace-lifecycle-1"));
  assert.ok(doctorPage.includes("styles.css?v=20261226-provider-workspace-lifecycle-1"));
  assert.ok(html.includes("app.js?v=20261226-provider-workspace-lifecycle-1"));
});

test("provider registration opens the correct dedicated professional workspace", () => {
  assert.ok(app.includes("if((d.user?.role||b.role)==='doctor'){location.replace('/doctor-dashboard.html');return;}"));
  assert.ok(app.includes("openLaboratoryWorkspace();accountMsg('#providerRegisterMessage'"));
  assert.ok(app.includes("sessionStorage.setItem('ss_account_user'"));
});

test("laboratory polling refreshes orders without reloading the full account every five seconds", () => {
  assert.ok(app.includes("async function loadLaboratoryOrders(){\n if(!accountToken||accountUser?.role!=='laboratory')return;\n const data=await api('/api/v1/account/provider'"));
  assert.ok(app.includes("loadLaboratoryScheduleReadOnly().catch(()=>{})"));
  assert.ok(!app.includes("loadAccount().catch(()=>{})},5000)"));
});
