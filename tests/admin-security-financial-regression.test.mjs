import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const adminUi = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");
const doctorUi = readFileSync(new URL("../public/doctor-clinic-workspace.js", import.meta.url), "utf8");
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const laboratoryApp = readFileSync(new URL("../public/laboratory-dashboard.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");

test('Admin cancellation rejects diagnostic bookings after any Centre Visit group starts', () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/requests/status"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/admin/clinic-closures"', start);
  const route = worker.slice(start, end);
  assert.match(route, /SELECT id,fulfilment_method FROM diagnostic_service_booking_groups/);
  assert.match(route, /centre_visit:"\+group\.id\+":%"/);
  assert.match(route, /A Centre Visit group has already started/);
});
test("privacy request list and review require Super Admin at the API boundary", () => {
  const list = worker.match(/if\(p==="\/api\/v1\/admin\/privacy-requests"&&m==="GET"\)\{([^}]+)/)?.[1] ?? "";
  const review = worker.match(/if\(p==="\/api\/v1\/admin\/privacy-requests\/review"&&m==="POST"\)\{([^}]+)/)?.[1] ?? "";
  assert.match(list, /actor\.role!=="super_admin"/);
  assert.match(review, /actor\.role!=="super_admin"/);
});

test("patient anonymisation, request completion and audit are committed in one D1 batch", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/privacy-requests/review"');
  const end = worker.indexOf('if(p==="/api/v1/admin/telemedicine/session"', start);
  const route = worker.slice(start, end);
  const userUpdate = route.indexOf('UPDATE users SET email=');
  const bookingUpdate = route.indexOf('UPDATE service_requests SET patient_name=');
  const requestUpdate = route.indexOf('UPDATE privacy_requests SET status=');
  assert.ok(userUpdate >= 0 && bookingUpdate > userUpdate && requestUpdate > bookingUpdate);
  assert.match(route, /UPDATE users SET email=.*WHERE id=\? AND is_active=1 AND EXISTS\(SELECT 1 FROM privacy_requests WHERE id=\? AND user_id=\? AND request_type='deletion' AND status='pending'\)/);
  assert.match(route, /UPDATE service_requests SET patient_name=.*WHERE patient_user_id=\? AND EXISTS\(SELECT 1 FROM users WHERE id=\? AND email=\? AND is_active=0\)/);
  assert.match(route, /DELETE FROM auth_sessions WHERE user_id=\? AND EXISTS\(SELECT 1 FROM users WHERE id=\? AND email=\? AND is_active=0\)/);
  assert.match(route, /UPDATE privacy_requests SET status=.*WHERE id=\? AND status='pending' AND EXISTS\(SELECT 1 FROM users WHERE id=\? AND email=\? AND is_active=0\)/);
  assert.match(route, /INSERT INTO audit_logs\(actor,action,entity_ref,details\) SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.match(route, /await env\.DB\.batch\(statements\)/);
  assert.match(route, /results\[deletion\?5:0\]/);
  assert.match(route, /results\[0\]\?\.meta\?\.changes>0/);
});
test("provider document reviewer and audit rows retain the authenticated actor", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/provider-documents/review"');
  const end = worker.indexOf('if(p.startsWith("/api/v1/admin/provider-documents/")', start);
  const route = worker.slice(start, end);
  assert.match(route, /reviewed_by=\?,reviewed_at/);
  assert.match(route, /bind\(status,note\|\|null,actor\.id,id\)/);
  assert.match(route, /INSERT INTO audit_logs\(actor,action,entity_ref,details\) SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.match(route, /bind\(actor\.id,"provider_document_"\+status/);
});

test("diagnostic payment is Admin-only and the central receipt is immutable and itemised", () => {
  const legacy = worker.slice(worker.indexOf('if(p==="/api/v1/diagnostics/cash-payment/confirm"'), worker.indexOf('if(p==="/doctor-dashboard"'));
  assert.match(legacy, /CENTRAL_PAYMENT_ONLY/);
  assert.match(legacy, /},410\)/);
  const start = worker.indexOf('if(p==="/api/v1/admin/payments/confirm"');
  const end = worker.indexOf('if(p==="/api/v1/admin/service-receipts"', start);
  const route = worker.slice(start, end);
  assert.match(route, /INSERT INTO service_payment_receipts/);
  assert.match(route, /UPDATE diagnostic_orders SET cash_payment_status='paid'/);
  assert.match(route, /service_payment_receipt_issued/);
  assert.match(route, /items:lines/);
  assert.match(route, /totalPaidPaise:amountPaise/);
  assert.match(route, /paymentMethod/);
  assert.match(route, /paymentReference/);
  assert.match(route, /payment_evidence_note/);
  assert.match(route, /PAYMENT_AMOUNT_MISMATCH/);
  assert.match(route, /alreadyRecorded:true/);
});

test("provider request audit follows only the winning status transition", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider/request-status"');
  const end = worker.indexOf('if(/^\\/api\\/v1\\/doctors\\//', start);
  const route = worker.slice(start, end);
  assert.match(route, /UPDATE service_requests SET status=[\s\S]*?status=\?/);
  assert.match(route, /INSERT INTO audit_logs[\s\S]*?WHERE changes\(\)=1/);
  assert.ok(route.indexOf("INSERT INTO audit_logs") < route.indexOf("UPDATE collection_jobs"));
  assert.doesNotMatch(route, /WHERE EXISTS\(SELECT 1 FROM service_requests WHERE reference=\? AND status=\?\)/);
});

test("laboratory diagnostic status audit cannot replay an earlier status event", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider/diagnostic-status"');
  const end = worker.indexOf('if(p==="/api/v1/admin/login"', start);
  const route = worker.slice(start, end);
  assert.match(route, /JOIN service_requests sr ON sr\.reference=d\.request_ref/);
  assert.match(route, /if\(!\["accepted","confirmed"\]\.includes\(order\.request_status\)\)return json/);
  assert.match(route, /AND EXISTS\(SELECT 1 FROM service_requests WHERE reference=\? AND status IN \('accepted','confirmed'\)\)/);
  assert.match(route, /INSERT INTO diagnostic_status_history[\s\S]*?WHERE changes\(\)=1/);
  assert.match(route, /INSERT INTO audit_logs[\s\S]*?WHERE changes\(\)=1/);
});

test("doctor consultation acknowledgement is single-transition under concurrent requests", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider/consultation/acknowledge"');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/consultation/start"', start);
  const route = worker.slice(start, end);
  assert.match(route, /doctor_acknowledged_at IS NULL AND telemedicine_encounters\.consultation_ended_at IS NULL/);
  assert.match(route, /INSERT INTO telemedicine_events[\s\S]*?WHERE changes\(\)=1/);
  assert.match(route, /INSERT INTO audit_logs[\s\S]*?WHERE changes\(\)=1/);
});

test("self-service patient deletion disables one active account and records retention once", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/delete"');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/closure-request"', start);
  const route = worker.slice(start, end);
  assert.match(route, /UPDATE users SET email=[\s\S]*?WHERE id=\? AND is_active=1/);
  assert.match(route, /INSERT INTO retention_events[\s\S]*?SELECT 'self_service','account_deleted',[\s\S]*?WHERE changes\(\)=1/);
  assert.match(route, /results\[13\]\?\.meta\?\.changes>0/);
});

test("Admin cash-payment history chunks the 300-order page into bounded D1 bind lists", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/diagnostic-cash-payments"');
  const end = worker.indexOf('if(p==="/api/v1/admin/', start + 10);
  const route = worker.slice(start, end);
  assert.match(route, /LIMIT 300/);
  assert.match(route, /for\(let offset=0;offset<refs\.length;offset\+=100\)/);
  assert.match(route, /const chunk=refs\.slice\(offset,offset\+100\)/);
  assert.match(route, /WHERE request_ref IN \("\+marks\+"\)[\s\S]*?\.bind\(\.\.\.chunk\)/);
  assert.doesNotMatch(route, /\.bind\(\.\.\.refs\)/);
});

test("cash analytics reconciles all Admin-issued service receipts and excludes paid bookings from pending", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/diagnostic-cash-analytics"');
  const end = worker.indexOf('if(p==="/api/v1/admin/diagnostic-cash-payments"', start);
  const route = worker.slice(start, end);
  assert.match(route, /!validCalendarDate\(from\)\|\|!validCalendarDate\(to\)/);
  assert.match(route, /FROM service_payment_receipts r WHERE /);
  assert.match(route, /COUNT\(DISTINCT r\.request_ref\) orders/);
  assert.match(route, /date\(r\.received_at,'\+5 hours','\+30 minutes'\)/);
  assert.match(route, /JOIN json_each\(r\.snapshot_json,'\$\.items'\)/);
  assert.match(route, /NOT EXISTS\(SELECT 1 FROM service_payment_receipts r WHERE r\.request_ref=sr\.reference\)/);
  assert.match(route, /missing_receipts/);
  assert.match(route, /amount_mismatches/);
  assert.match(route, /actor_mismatches/);
  assert.match(route, /duplicate_receipt_orders/);
  assert.match(route, /Central Admin-issued service receipts are the source of truth/);
  const overviewStart = worker.indexOf('if(p==="/api/v1/admin/overview"');
  const overviewEnd = worker.indexOf('if(p==="/api/v1/admin/doctor-specialties"', overviewStart);
  const overview = worker.slice(overviewStart, overviewEnd);
  assert.match(overview, /FROM service_payment_receipts r LEFT JOIN diagnostic_orders/);
  assert.match(overview, /NOT EXISTS\(SELECT 1 FROM service_payment_receipts r WHERE r\.request_ref=sr\.reference\)/);
  assert.match(adminUi, /Collected totals come from central Admin receipts/);
  assert.match(adminUi, /Paid service bookings/);
});
test("diagnostic package and clinic master mutations remain Super Admin-only after OPD session retirement", () => {
  const packageStart = worker.indexOf('if(p==="/api/v1/admin/lab-packages/update"');
  const packageRoute = worker.slice(packageStart, worker.indexOf('if(p==="/api/v1/admin/appointment-operations"', packageStart));
  const clinicStart = worker.indexOf('if(p==="/api/v1/admin/clinics"&&m==="POST")');
  const clinicCreate = worker.slice(clinicStart, worker.indexOf('if(p==="/api/v1/admin/clinics"&&m==="PATCH")', clinicStart));
  assert.match(packageRoute, /actor\.role!=="super_admin"/);
  assert.match(clinicCreate, /requireAdmin\(true\)/);
  assert.doesNotMatch(worker, /\/api\/v1\/admin\/clinic-sessions/);
});
test("booking status and home-collection cancellation preserve authenticated Admin attribution", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/requests/status"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/admin/clinic-closures"', start);
  const route = worker.slice(start, end);
  assert.match(route, /updated_by=\?,updated_at/);
  assert.match(route, /bind\(actor\.id,rr,rr,st\)/);
  assert.match(route, /actor_role:actor\.role/);
  assert.match(route, /INSERT INTO audit_logs[\s\S]*?WHERE changes\(\)=1/);
  assert.ok(route.indexOf("INSERT INTO audit_logs") < route.indexOf("UPDATE collection_jobs"));
});

test("recovery request claim, token invalidation, token creation and audit are atomic", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/account-recovery-requests/issue"');
  const end = worker.indexOf('if(p==="/api/v1/admin/agent-applications"', start);
  const route = worker.slice(start, end);
  assert.match(route, /UPDATE account_recovery_requests SET status='issued'/);
  assert.match(route, /await env\.DB\.batch\(statements\)/);
  assert.match(route, /SELECT \?,\?,\?,datetime\('now','\+30 minutes'\) WHERE changes\(\)=1/);
  assert.match(route, /if\(!\(issued\?\.meta\?\.changes>0\)\)/);
});

test("clinic master and provider configuration writes include their audit insert in the same D1 batch", () => {
  const clinicStart = worker.indexOf('if(p==="/api/v1/admin/clinics"&&m==="POST")');
  const clinicEnd = worker.indexOf('if(p==="/api/v1/admin/clinics"&&m==="PATCH")', clinicStart);
  const clinicRoute = worker.slice(clinicStart, clinicEnd);
  assert.match(clinicRoute, /const results=await env\.DB\.batch\(\[env\.DB\.prepare\("INSERT INTO clinics/);
  assert.match(clinicRoute, /INSERT INTO audit_logs\(actor,action,entity_ref,details\) SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.match(clinicRoute, /results\[0\]\?\.meta\?\.changes>0/);

  const feeStart = worker.indexOf('if(p==="/api/v1/admin/availability/bulk"&&m==="POST"||');
  const feeEnd = worker.indexOf('if(p==="/api/v1/account/provider/availability"', feeStart);
  const feeRoute = worker.slice(feeStart, feeEnd);
  assert.ok(feeStart >= 0 && feeEnd > feeStart);
  assert.match(feeRoute, /publishSharedAvailability\(\{provider,clinic,days,normalized,replaceAll,expectedVersion,actorId:actor\.id,action:isAdmin\?"admin_weekly_schedule_published":"doctor_weekly_schedule_published",extraStatements\}\)/);
  assert.match(feeRoute, /admin_telemedicine_fee_published/);
  assert.match(feeRoute, /admin_clinic_fee_published/);

  assert.match(worker, /if\(feeSupplied\|\|followupSupplied\|\|datesSupplied\)return json\(\{ok:false,code:"AVAILABILITY_V2_REQUIRED"/);
});

test("Staff Admin clinic UI hides Super Admin-only mutation forms", () => {
  assert.match(adminUi, /role!=='super_admin'&&active==='clinics'/);
  for (const id of ["newClinicForm","providerClinicForm","clinicClosureForm","doctorExceptionForm"]) {
    assert.ok(adminUi.includes('id="'+id+'"'), "missing expected protected form "+id);
  }
});


test("diagnostic cancellation history records the authenticated Admin actor and role", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/requests/status"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/admin/clinic-closures"', start);
  const route = worker.slice(start, end);
  assert.match(route, /diagnostic_status_history[\s\S]*SELECT \?,\?,\?,\?,\?,'Home collection booking cancellation by Admin'/);
  assert.match(route, /bind\("DSH-"\+crypto\.randomUUID\(\),rr,"cancelled",actor\.id,actor\.role\)/);
  assert.doesNotMatch(route, /'cancelled','admin','admin'/);
});

test("provider document decision and audit are atomic and conditional on pending status", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/provider-documents/review"');
  const end = worker.indexOf('if(p.startsWith("/api/v1/admin/provider-documents/")', start);
  const route = worker.slice(start, end);
  assert.match(route, /const statements=\[env\.DB\.prepare\("UPDATE provider_documents/);
  assert.match(route, /INSERT INTO audit_logs\(actor,action,entity_ref,details\) SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.match(route, /await env\.DB\.batch\(statements\)/);
});

test("retired Clinic OPD session creation route and table writes are absent", () => {
  assert.doesNotMatch(worker, /\/api\/v1\/admin\/clinic-sessions/);
  assert.doesNotMatch(worker, /INSERT INTO clinic_sessions/);
});
test("closing an invalid recovery request and recording its audit are atomic", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/account-recovery-requests/issue"');
  const end = worker.indexOf('if(p==="/api/v1/admin/agent-applications"', start);
  const route = worker.slice(start, end);
  assert.match(route, /const closed=await env\.DB\.batch\(\[/);
  assert.match(route, /account_recovery_closed/);
  assert.match(route, /WHERE changes\(\)=1/);
  assert.match(route, /closed\[0\]\?\.meta\?\.changes>0/);
});


test("collection assignment history records the actual Admin role", () => {
  assert.match(worker, /status,actor_id,actor_role,note\) SELECT \?,\?,'agent_assigned',\?,\?,\? WHERE changes\(\)=1/);
  assert.match(worker, /bind\("DSH-"\+crypto\.randomUUID\(\),rr,actor\.id,actor\.role,"Collection Agent assigned:/);
});

test("agent and Admin assignment decisions reject bookings that are no longer active", () => {
  const agentStart = worker.indexOf('if(p==="/api/v1/agent/job/respond"');
  const agentEnd = worker.indexOf('if(p==="/api/v1/admin/staff"', agentStart);
  const agentRoute = worker.slice(agentStart, agentEnd);
  assert.equal((agentRoute.match(/EXISTS\(SELECT 1 FROM service_requests WHERE reference=\? AND status IN \('accepted','confirmed'\)\)/g)||[]).length, 2);
  const adminStart = worker.indexOf('if(p==="/api/v1/admin/collection-jobs/decision"');
  const adminEnd = worker.indexOf('if(p==="/api/v1/admin/provider-documents"&&m==="GET"', adminStart);
  const adminRoute = worker.slice(adminStart, adminEnd);
  assert.equal((adminRoute.match(/EXISTS\(SELECT 1 FROM service_requests WHERE reference=\? AND status IN \('accepted','confirmed'\)\)/g)||[]).length, 2);
});

test("provider application review audit records the authenticated Super Admin", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/applications/review"');
  const end = worker.indexOf('if(p==="/api/v1/admin/appointment-coordination"', start);
  const route = worker.slice(start, end);
  assert.match(route, /INSERT INTO audit_logs\(actor,action,entity_ref,details\) SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.match(route, /bind\(actor\.id,"application_rejected"/);
  assert.match(route, /bind\(actor\.id,"application_verified"/);
  assert.match(route, /actor_role:actor\.role/);
  assert.doesNotMatch(route, /VALUES\('admin',/);
});


test("provider application approval and rejection are atomic, conditional and actor-attributed", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/applications/review"');
  const end = worker.indexOf('if(p==="/api/v1/admin/appointment-coordination"', start);
  const route = worker.slice(start, end);
  assert.match(route, /UPDATE provider_applications SET status='rejected'.*WHERE reference=\? AND status='pending'/);
  assert.match(route, /INSERT INTO audit_logs\(actor,action,entity_ref,details\) SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.match(route, /INSERT INTO providers\([\s\S]*?SELECT[\s\S]*?WHERE EXISTS\(SELECT 1 FROM provider_applications WHERE reference=\? AND status='pending'\)/);
  assert.match(route, /UPDATE provider_applications SET status='verified'.*WHERE reference=\? AND status='pending' AND EXISTS/);
  assert.match(route, /UPDATE provider_documents SET provider_id=\? WHERE application_reference=\? AND EXISTS/);
  assert.match(route, /application_verified/);
  assert.match(route, /actor_role:actor\.role/);
  assert.match(route, /await env\.DB\.batch\(statements\)/);
  assert.doesNotMatch(route, /VALUES\('admin',/);
});


test("provider publication status update and audit are atomic and concurrency-conditional", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/providers/status"');
  const end = worker.indexOf('if(p==="/api/v1/admin/featured-diagnostics"', start);
  const route = worker.slice(start, end);
  assert.match(route, /await env\.DB\.batch\(\[env\.DB\.prepare\("UPDATE providers/);
  assert.match(route, /INSERT INTO audit_logs\(actor,action,entity_ref,details\) SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.match(route, /results\[0\]\?\.meta\?\.changes>0/);
});

test("clinic verification and audit are atomic and only record a new verification", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/clinics/verify"');
  const end = worker.indexOf('if(p==="/api/v1/admin/provider-clinics"', start);
  const route = worker.slice(start, end);
  assert.match(route, /is_verified=0/);
  assert.match(route, /await env\.DB\.batch\(\[/);
  assert.match(route, /WHERE changes\(\)=1/);
});

test("staff account creation and audit are atomic", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/staff"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/admin/staff"&&m==="GET")', start);
  const route = worker.slice(start, end);
  assert.match(route, /await env\.DB\.batch\(\[/);
  assert.match(route, /staff_account_created/);
  assert.match(route, /WHERE changes\(\)=1/);
});

test("staff deactivation, session revocation and audit are one conditional batch", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/staff/deactivate"');
  const end = worker.indexOf('if(p==="/api/v1/agent/dashboard"', start);
  const route = worker.slice(start, end);
  assert.match(route, /UPDATE staff_accounts SET is_active=0 WHERE id=\? AND is_active=1/);
  assert.match(route, /INSERT INTO audit_logs[\s\S]*?WHERE changes\(\)=1/);
  assert.match(route, /DELETE FROM staff_sessions WHERE staff_id=\? AND EXISTS\(SELECT 1 FROM staff_accounts WHERE id=\? AND is_active=0\)/);
  assert.ok(route.indexOf("INSERT INTO audit_logs") < route.indexOf("DELETE FROM staff_sessions"));
});


test("diagnostic package update and audit are conditional in one batch", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/lab-packages/update"');
  const end = worker.indexOf('if(p==="/api/v1/admin/appointment-operations"', start);
  const route = worker.slice(start, end);
  assert.match(route, /UPDATE lab_packages SET price_paise/);
  assert.match(route, /await env\.DB\.batch\(\[/);
  assert.match(route, /INSERT INTO audit_logs[\s\S]*?WHERE changes\(\)=1/);
  assert.match(route, /results\[0\]\?\.meta\?\.changes>0/);
});

test("diagnostic test offer creation inserts catalogue, offer and actor audit in one D1 batch", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/lab-tests"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/admin/lab-packages"&&m==="POST")', start);
  const route = worker.slice(start, end);
  assert.ok(start >= 0 && end > start, "diagnostic test creation route exists");
  assert.match(route, /INSERT OR IGNORE INTO diagnostic_test_catalogue/);
  assert.match(route, /INSERT INTO lab_tests[\s\S]*?SELECT[\s\S]*?WHERE EXISTS\(SELECT 1 FROM diagnostic_test_catalogue/);
  assert.match(route, /INSERT INTO audit_logs[\s\S]*?SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.match(route, /await env\.DB\.batch\(\[/);
  assert.match(route, /results\[1\]\?\.meta\?\.changes>0/);
});

test("diagnostic package creation validates distinct active same-lab tests and commits all links with audit", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/lab-packages"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/admin/privacy-requests"', start);
  const route = worker.slice(start, end);
  assert.match(route, /rawTestIds\.length!==testIds\.length/);
  assert.match(route, /SELECT id FROM lab_tests WHERE id=\? AND lab_id=\? AND is_active=1/);
  assert.match(route, /INSERT INTO lab_package_tests\(package_id,lab_test_id\) SELECT \?,\? WHERE EXISTS/);
  assert.match(route, /JOIN lab_tests t ON t\.lab_id=p\.lab_id WHERE p\.id=\? AND t\.id=\? AND t\.is_active=1/);
  assert.match(route, /DELETE FROM lab_packages WHERE id=\? AND \(SELECT COUNT\(\*\) FROM lab_package_tests/);
  assert.match(route, /lab_package_created/);
  assert.match(route, /await env\.DB\.batch\(statements\)/);
});


test("legacy provider-clinic affiliation cannot bypass versioned fee publication", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/provider-clinics"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/config"', start);
  const route = worker.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(route, /feeSupplied\|\|followupSupplied\|\|datesSupplied/);
  assert.match(route, /AVAILABILITY_V2_REQUIRED/);
  assert.match(route, /VALUES\(\?,\?,NULL,\?,NULL,NULL,NULL,\?\)/);
  assert.match(route, /ON CONFLICT\(provider_id,clinic_id\) DO UPDATE SET practice_type=excluded\.practice_type,is_active=excluded\.is_active/);
  assert.doesNotMatch(route, /SET consultation_fee=excluded\.consultation_fee/);
  assert.match(route, /INSERT INTO audit_logs[\s\S]*?SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.match(route, /await env\.DB\.batch\(\[/);
});

test("Admin single-session availability mutations are retired in favour of the revision-checked V2 publisher", () => {
  const guard = worker.indexOf('if(p==="/api/v1/admin/availability"&&m==="POST")return');
  const legacy = worker.indexOf('if(p==="/api/v1/admin/availability"&&m==="POST"){');
  const v2 = worker.indexOf('if(p==="/api/v1/admin/availability/bulk"&&m==="POST"');
  assert.ok(guard >= 0, "single-session route must be retired");
  assert.ok(legacy > guard, "retirement guard must run before the legacy handler");
  assert.ok(v2 > guard, "versioned bulk publisher must remain available");
  assert.match(worker.slice(guard, legacy), /AVAILABILITY_V2_REQUIRED/);
  assert.match(worker, /expectedVersion/);
});


test("legacy availability mutation routes cannot bypass shared V2 revision control", () => {
  const configGuard = worker.indexOf('if(p==="/api/v1/account/provider/config"&&m==="POST")return json');
  const configRoute = worker.indexOf('if(p==="/api/v1/account/provider/config"&&(m==="GET"||m==="POST"))');
  const adminGuard = worker.indexOf('if(p==="/api/v1/admin/availability"&&m==="POST")return json');
  const adminLegacyMutation = worker.indexOf('if(p==="/api/v1/admin/availability"&&m==="POST"){');
  assert.ok(configGuard >= 0 && configRoute > configGuard, "Doctor direct fee-write guard must run before the legacy config handler");
  assert.ok(adminGuard >= 0 && adminLegacyMutation > adminGuard, "Admin single-session guard must run before the legacy mutation handler");
  assert.match(worker.slice(configGuard, configRoute), /AVAILABILITY_V2_REQUIRED/);
  assert.match(worker.slice(adminGuard, adminLegacyMutation), /AVAILABILITY_V2_REQUIRED/);
  assert.match(worker, /if\(\(p==="\/api\/v1\/account\/provider\/availability\/publish"\|\|p==="\/api\/v1\/account\/provider\/availability"\)&&m==="POST"\)/);
  assert.match(worker, /if\(p==="\/api\/v1\/admin\/availability\/bulk"&&m==="POST"\|\|p==="\/api\/v1\/account\/provider\/availability\/bulk"&&m==="POST"\)/);
});

test("active Doctor and Admin availability UIs publish through the versioned V2 routes", () => {
  assert.match(doctorUi, /\/api\/v1\/account\/provider\/availability\/publish/);
  assert.match(adminUi, /\/api\/v1\/admin\/availability\/bulk/);
});


test("clinic slots use Doctor-published clinic schedules and Doctor capacity", () => {
  const helper = readFileSync(new URL("../src/clinic-availability.js", import.meta.url), "utf8");
  assert.doesNotMatch(helper, /clinicSessions|sessions\.filter/);
  assert.match(helper, /schedule\.slot_capacity/);
  assert.match(helper, /const capacity = Number\(schedule\.slot_capacity \|\| 1\)/);
  assert.match(helper, /remaining/);
  assert.match(helper, /extra_session/);
});
test("clinic-wide Doctor exceptions apply to every affiliated clinic and are loaded by both slot paths", () => {
  assert.equal((worker.match(/doctor_schedule_exceptions WHERE provider_id=\? AND exception_date=\? AND \(clinic_id=\? OR clinic_id IS NULL\)/g) || []).length, 2);
  const helper = readFileSync(new URL("../src/clinic-availability.js", import.meta.url), "utf8");
  assert.match(helper, /x\.clinic_id === clinic\.id \|\| x\.clinic_id == null/);
});

test("clinic availability no longer exposes an OPD session creation API", () => {
  assert.doesNotMatch(worker, /\/api\/v1\/admin\/clinic-sessions/);
  assert.doesNotMatch(worker, /INSERT INTO clinic_sessions/);
});
test("clinic-specific Doctor exceptions require an active Doctor-clinic affiliation", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/doctor-exceptions"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/admin/clinics"&&m==="POST")', start);
  const route = worker.slice(start, end);
  assert.match(route, /provider_clinics pc JOIN clinics c ON c\.id=pc\.clinic_id/);
  assert.match(route, /pc\.provider_id=\? AND pc\.clinic_id=\? AND pc\.is_active=1 AND c\.is_active=1/);
  assert.match(route, /clinic-specific exception requires the doctor to have an active affiliation/);
  assert.match(route, /await env\.DB\.batch\(\[/);
});

test("clinic closures and Doctor exceptions validate future calendar dates and valid time ranges", () => {
  const closureStart = worker.indexOf('if(p==="/api/v1/admin/clinic-closures"&&m==="POST")');
  const exceptionStart = worker.indexOf('if(p==="/api/v1/admin/doctor-exceptions"&&m==="POST")');
  const clinicStart = worker.indexOf('if(p==="/api/v1/admin/clinics"&&m==="POST")', exceptionStart);
  const closure = worker.slice(closureStart, exceptionStart);
  const exception = worker.slice(exceptionStart, clinicStart);
  assert.match(closure, /!validDate\(date\)/);
  assert.match(closure, /\(\(start\|\|end\)&&\(!start\|\|!end\|\|!validTime\(start\)\|\|!validTime\(end\)\|\|start>=end\)\)/);
  assert.match(exception, /!validDate\(date\)/);
  assert.match(exception, /\["leave","blocked","extra_session"\]/);
  assert.match(exception, /type==="leave"&&\(start\|\|end\)/);
  assert.match(exception, /type!=="leave"&&\(!start\|\|!end\|\|!validTime\(start\)\|\|!validTime\(end\)\|\|start>=end\)/);
});


test("Admin clinic workspace has no obsolete OPD session editing controls or PATCH caller", () => {
  assert.doesNotMatch(worker, /\/api\/v1\/admin\/clinic-sessions/);
  assert.doesNotMatch(adminUi, /\/api\/v1\/admin\/clinic-sessions/);
  assert.doesNotMatch(adminUi, /data-session-edit|data-session-deactivate/);
});
test("in-person appointment safety is enforced by Doctor availability and clinic closures", () => {
  const bookingStart = worker.indexOf('if(p==="/api/v1/requests"&&m==="POST"){');
  const bookingEnd = worker.indexOf('if(p==="/api/v1/admin/clinic-closures"&&m==="GET")', bookingStart);
  const booking = worker.slice(bookingStart, bookingEnd);
  assert.ok(bookingStart >= 0 && bookingEnd > bookingStart);
  assert.match(booking, /calculateClinicOpdSlots/);
  assert.match(booking, /clinic_closures/);
  assert.match(booking, /provider_availability/);
  assert.doesNotMatch(booking, /clinic_sessions/);
});
test("clinic closures and Doctor exceptions remain appointment-safe scheduling safeguards", () => {
  const closure = worker.slice(worker.indexOf('if(p==="/api/v1/admin/clinic-closures"&&m==="POST")'), worker.indexOf('if(p==="/api/v1/admin/doctor-exceptions"&&m==="POST")'));
  const exception = worker.slice(worker.indexOf('if(p==="/api/v1/admin/doctor-exceptions"&&m==="POST")'), worker.indexOf('if(p==="/api/v1/admin/clinics"&&m==="POST")'));
  assert.match(closure, /clinic_opd_closure_created/);
  assert.match(closure, /await env\.DB\.batch/);
  assert.match(exception, /doctor_opd_exception_created/);
  assert.match(exception, /await env\.DB\.batch/);
});
test("clinic closures cannot be added over existing in-person appointments", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/clinic-closures"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/admin/doctor-exceptions"&&m==="POST")', start);
  const route = worker.slice(start, end);
  assert.match(route, /INSERT INTO clinic_closures[\s\S]*?WHERE NOT EXISTS\(SELECT 1 FROM service_requests b/);
  assert.match(route, /b\.status IN \('pending','accepted','confirmed'\)/);
  assert.match(route, /clinic_opd_closure_created/);
  assert.match(route, /WHERE changes\(\)=1/);
});

test("Doctor leave and blocked exceptions cannot silently invalidate existing in-person appointments", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/doctor-exceptions"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/admin/clinics"&&m==="POST")', start);
  const route = worker.slice(start, end);
  assert.match(route, /INSERT INTO doctor_schedule_exceptions[\s\S]*?WHERE NOT EXISTS\(SELECT 1 FROM service_requests b/);
  assert.match(route, /\?='leave'/);
  assert.match(route, /\?='blocked' AND b\.preferred_time>=\? AND b\.preferred_time<\?/);
  assert.match(route, /doctor_opd_exception_created/);
  assert.match(route, /WHERE changes\(\)=1/);
});


test("clinic closure update and removal are Admin-gated, audited and appointment-safe", () => {
  const updateStart = worker.indexOf('if(p==="/api/v1/admin/clinic-closures/update"&&m==="POST")');
  const removeStart = worker.indexOf('if(p==="/api/v1/admin/clinic-closures/deactivate"&&m==="POST")');
  const doctorGet = worker.indexOf('if(p==="/api/v1/admin/doctor-exceptions"&&m==="GET")', removeStart);
  const update = worker.slice(updateStart, removeStart);
  const remove = worker.slice(removeStart, doctorGet);
  assert.ok(updateStart >= 0 && removeStart > updateStart && doctorGet > removeStart);
  assert.match(update, /await requireAdmin\(true\)/);
  assert.match(update, /UPDATE clinic_closures SET/);
  assert.match(update, /NOT EXISTS\(SELECT 1 FROM service_requests b/);
  assert.match(update, /clinic_opd_closure_updated/);
  assert.match(remove, /DELETE FROM clinic_closures WHERE id=\?/);
  assert.match(remove, /clinic_opd_closure_removed/);
  assert.match(remove, /WHERE changes\(\)=1/);
  assert.match(adminUi, /data-closure-edit=/);
  assert.match(adminUi, /data-closure-remove=/);
});

test("Doctor exception update and removal are Admin-gated and protect existing appointments", () => {
  const updateStart = worker.indexOf('if(p==="/api/v1/admin/doctor-exceptions/update"&&m==="POST")');
  const removeStart = worker.indexOf('if(p==="/api/v1/admin/doctor-exceptions/deactivate"&&m==="POST")');
  const clinicGet = worker.indexOf('if(p==="/api/v1/admin/clinics"&&m==="GET")', removeStart);
  const update = worker.slice(updateStart, removeStart);
  const remove = worker.slice(removeStart, clinicGet);
  assert.ok(updateStart >= 0 && removeStart > updateStart && clinicGet > removeStart);
  assert.match(update, /await requireAdmin\(true\)/);
  assert.match(update, /UPDATE doctor_schedule_exceptions SET/);
  assert.match(update, /NOT EXISTS\(SELECT 1 FROM service_requests b/);
  assert.match(update, /doctor_opd_exception_updated/);
  assert.match(remove, /DELETE FROM doctor_schedule_exceptions WHERE id=\?/);
  assert.match(remove, /exception_type<>'extra_session'/);
  assert.match(remove, /doctor_opd_exception_removed/);
  assert.match(remove, /WHERE changes\(\)=1/);
  assert.doesNotMatch(adminUi, /data-exception-edit=/);
  assert.doesNotMatch(adminUi, /data-exception-remove=/);
  assert.doesNotMatch(adminUi, /Doctor schedule exceptions · Leave, blocked time or extra session/);
});


test("account recovery inserts a fresh token only after the pending request transition", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/account-recovery-requests/issue"');
  const end = worker.indexOf('if(p==="/api/v1/admin/agent-applications"', start);
  const route = worker.slice(start, end);
  assert.match(route, /status='issued',reviewed_by=\?,reviewed_at=datetime\('now'\) WHERE id=\? AND status IN \('pending','issued'\)/);
  assert.match(route, /INSERT INTO staff_password_reset_tokens[\s\S]*?WHERE changes\(\)=1/);
  assert.match(route, /INSERT INTO password_reset_tokens[\s\S]*?WHERE changes\(\)=1/);
  assert.match(route, /UPDATE password_reset_tokens SET used_at=datetime\('now'\) WHERE user_id=\? AND id<>\?/);
  assert.match(route, /UPDATE staff_password_reset_tokens SET used_at=datetime\('now'\) WHERE staff_id=\? AND id<>\?/);
  assert.match(route, /UPDATE account_recovery_requests SET reset_token_id=\? WHERE id=\? AND status='issued'/);
  assert.match(route, /WHERE EXISTS\(SELECT 1 FROM staff_password_reset_tokens WHERE id=\?\)/);
  assert.match(route, /WHERE EXISTS\(SELECT 1 FROM password_reset_tokens WHERE id=\?\)/);
  assert.match(route, /const resetUrl=/);
});

test("telemedicine stale version rejection cannot revoke the previously valid prescription link", () => {
  const start = worker.indexOf('const statements=[', worker.indexOf('const recordJson=JSON.stringify(record)'));
  const end = worker.indexOf('const prescriptionLink=', start);
  const route = worker.slice(start, end);
  assert.match(route, /UPDATE telemedicine_record_versions SET revoked_at=datetime\('now'\)[\s\S]*?AND EXISTS\(SELECT 1 FROM telemedicine_record_versions WHERE request_ref=\? AND version=\? AND doctor_user_id=\? AND access_token_hash=\?\)/);
  assert.match(route, /INSERT INTO telemedicine_events[\s\S]*?access_token_hash=\?/);
  assert.match(route, /if\(!\(results\[0\]\?\.meta\?\.changes>0\)\|\|!\(results\[1\]\?\.meta\?\.changes>0\)\|\|!\(results\[7\]\?\.meta\?\.changes>0\)\)return json\([\s\S]*?,409\)/);
});

test("provider home-collection cancellation reconciles the diagnostic order even without a collection-job row", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider/request-status"');
  const end = worker.indexOf('if(/^\\/api\\/v1\\/doctors\\/', start);
  const route = worker.slice(start, end);
  assert.match(route, /UPDATE collection_jobs SET status='cancelled'/);
  assert.match(route, /UPDATE diagnostic_orders SET tracking_status='cancelled'[\s\S]*?AND NOT EXISTS\(SELECT 1 FROM collection_jobs WHERE request_ref=\? AND status NOT IN \('cancelled'\)\)/);
  assert.match(route, /\.bind\(rr,rr,status,rr\)/);
  assert.match(route, /INSERT INTO audit_logs\(actor,action,entity_ref,details\) SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.ok(route.includes('bind(user.id,"provider_request_"+status'));
});

test("Admin collection-plan writes cannot change a job without its linked active service request", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/collection-jobs/update"');
  const end = worker.indexOf('if(p==="/api/v1/', start + 20);
  const route = worker.slice(start, end);
  assert.match(route, /UPDATE collection_jobs SET[\s\S]*?AND EXISTS\(SELECT 1 FROM service_requests WHERE reference=\? AND status IN \('accepted','confirmed'\)\)/);
  assert.match(route, /results\[0\]\?\.meta\?\.changes>0/);
  assert.match(route, /results\[1\]\?\.meta\?\.changes>0/);
});

test("collection-agent approval and rejection are conditional on the pending application transition", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/agent-applications/review"');
  const end = worker.indexOf('if(p==="/api/v1/admin/collection-agents"', start);
  const route = worker.slice(start, end);
  assert.match(route, /INSERT INTO staff_accounts[\s\S]*?WHERE EXISTS\(SELECT 1 FROM collection_agent_applications WHERE id=\? AND status='pending'\)/);
  assert.match(route, /INSERT INTO collection_agent_profiles[\s\S]*?WHERE EXISTS\(SELECT 1 FROM staff_accounts WHERE id=\? AND role='collection_agent'\)/);
  assert.match(route, /UPDATE collection_agent_applications SET status='approved'[\s\S]*?WHERE id=\? AND status='pending'/);
  assert.match(route, /results\[2\]\?\.meta\?\.changes>0/);
  assert.match(route, /UPDATE collection_agent_applications SET status='rejected'[\s\S]*?WHERE id=\? AND status='pending'/);
  assert.match(route, /agent_application_rejected/);
  assert.match(route, /WHERE changes\(\)=1/);
});

test("Admin home-collection cancellation reconciles diagnostic tracking when the optional job row is missing", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/requests/status"');
  const end = worker.indexOf('if(p==="/api/v1/admin/clinic-closures"', start);
  const route = worker.slice(start, end);
  assert.match(route, /UPDATE collection_jobs SET status='cancelled'/);
  assert.match(route, /UPDATE diagnostic_orders SET tracking_status='cancelled'[\s\S]*?AND NOT EXISTS\(SELECT 1 FROM collection_jobs WHERE request_ref=\? AND status NOT IN \('cancelled'\)\)/);
  assert.match(route, /\.bind\(rr,rr,st,rr\)/);
  assert.match(route, /INSERT INTO audit_logs\(actor,action,entity_ref,details\) SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.ok(route.includes('bind(actor.id,"request_"+st'));
});


test("collection-agent milestone batch guards both sides of the transition against stale tracking state", () => {
  const start = worker.indexOf('if(p==="/api/v1/agent/job/update"');
  const end = worker.indexOf('if(p==="/api/v1/diagnostics/cash-payment/confirm"', start);
  const route = worker.slice(start, end);
  assert.match(route, /UPDATE collection_jobs SET[\s\S]*?assignment_response='accepted'[\s\S]*?EXISTS \(SELECT 1 FROM diagnostic_orders WHERE request_ref=\? AND tracking_status=\?\)[\s\S]*?EXISTS \(SELECT 1 FROM service_requests WHERE reference=\? AND status IN \('accepted','confirmed'\)\)/);
  assert.match(route, /UPDATE diagnostic_orders SET tracking_status=\?[\s\S]*?EXISTS \(SELECT 1 FROM collection_jobs WHERE request_ref=\? AND status=\?\) AND changes\(\)=1/);
  assert.match(route, /INSERT INTO collection_job_history[\s\S]*?WHERE changes\(\)=1/);
  assert.match(route, /INSERT INTO audit_logs[\s\S]*?WHERE changes\(\)=1/);
  assert.doesNotMatch(route, /WHERE EXISTS \(SELECT 1 FROM diagnostic_status_history WHERE request_ref=\? AND event_key=\?\)/);
  assert.match(route, /if\(!\(results\[0\]\?\.meta\?\.changes>0\)\|\|!\(results\[1\]\?\.meta\?\.changes>0\)\)return json/);
});


test("lab offer update audit is conditional on the offer row changing", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/lab-tests/update"');
  const end = worker.indexOf('if(p==="/api/v1/admin/lab-packages"', start);
  const route = worker.slice(start, end);
  assert.match(route, /INSERT INTO audit_logs[\s\S]*?SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.match(route, /if\(!\(result\[0\]\?\.meta\?\.changes>0\)\)return json/);
});

test("clinic update checks the conditional write and only audits a changed clinic", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/clinics"&&m==="PATCH")');
  const end = worker.indexOf('if(p==="/api/v1/admin/provider-telemedicine-fee"', start);
  const route = worker.slice(start, end);
  assert.match(route, /const results=await env\.DB\.batch/);
  assert.match(route, /INSERT INTO audit_logs[\s\S]*?SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.match(route, /results\[0\]\?\.meta\?\.changes>0/);
});

test("legacy Admin telemedicine fee writes are retired in favour of versioned availability publication", () => {
  assert.ok(worker.includes('if(p==="/api/v1/admin/provider-telemedicine-fee"&&m==="POST")return json({ok:false,code:"AVAILABILITY_V2_REQUIRED"'));
  assert.ok(!worker.includes('if(p==="/api/v1/admin/provider-telemedicine-fee"&&m==="POST"){'));
  assert.match(worker, /provider_telemedicine_fees\(provider_id,consultation_fee_paise[\s\S]*?last_token/);
});

test("public telemedicine fee lookup requires a verified active Doctor and booking enforces fee validity dates", () => {
  const start = worker.indexOf('if(p==="/api/v1/telemedicine/fee"&&m==="GET")');
  const end = worker.indexOf("// Email/password authentication", start);
  const route = worker.slice(start, end);
  assert.match(route, /provider_type='doctor' AND verification_status='verified' AND is_active=1/);
  assert.match(route, /effectiveFrom:row\?\.effective_from/);
  assert.match(route, /effectiveTo:row\?\.effective_to/);
  assert.match(worker, /feeValidity\?\.effective_from[\s\S]*?feeValidity\?\.effective_to/);
  assert.match(worker, /telemedicine fee is not effective on the selected date/);
});

test("provider application review safely links pre-created laboratory drafts and documents only after approval", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/applications/review"');
  const end = worker.indexOf('if(p==="/api/v1/admin/appointment-coordination"', start);
  const route = worker.slice(start, end);
  assert.match(route, /if\(app\.provider_type==="laboratory"\)draft=/);
  assert.match(route, /UPDATE providers SET user_id=\?,phone=COALESCE/);
  assert.match(route, /WHERE id=\? AND user_id IS NULL AND EXISTS\(SELECT 1 FROM provider_applications WHERE reference=\? AND status='pending'\)/);
  assert.match(route, /UPDATE provider_applications SET status='verified'.*WHERE reference=\? AND status='pending' AND EXISTS/);
  assert.match(route, /UPDATE provider_documents SET provider_id=\? WHERE application_reference=\? AND EXISTS/);
  assert.match(route, /if\(!\(appResult\?\.meta\?\.changes>0\)\)return json\(\{ok:false/);
  assert.match(route, /await env\.DB\.batch\(statements\)/);
});


test("staff deactivation audit is recorded even when there are no active sessions", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/staff/deactivate"');
  const end = worker.indexOf('if(p==="/api/v1/agent/dashboard"', start);
  const route = worker.slice(start, end);
  assert.match(route, /UPDATE staff_accounts SET is_active=0/);
  assert.match(route, /INSERT INTO audit_logs[\s\S]*?SELECT \?,\?,\?,\? WHERE changes\(\)=1/);
  assert.ok(route.indexOf("INSERT INTO audit_logs") < route.indexOf("DELETE FROM staff_sessions"));
});

test("user and staff session expiry uses parsed timestamps rather than lexicographic ISO comparison", () => {
  const userStart = worker.indexOf("const userFrom=async req=>");
  const adminStart = worker.indexOf("const adminActor=async req=>");
  const requireAdminStart = worker.indexOf("const requireAdmin=", adminStart);
  const userHelper = worker.slice(userStart, adminStart);
  const staffHelper = worker.slice(adminStart, requireAdminStart);
  assert.match(userHelper, /julianday\(s\.expires_at\)>julianday\('now'\)/);
  assert.match(staffHelper, /julianday\(s\.expires_at\)>julianday\('now'\)/);
  assert.doesNotMatch(userHelper, /s\.expires_at>datetime\('now'\)/);
  assert.doesNotMatch(staffHelper, /s\.expires_at>datetime\('now'\)/);
});

test("video booking fee snapshot is revalidated atomically against the effective fee row", () => {
  const start = worker.indexOf('const requestRef=ref();');
  const end = worker.indexOf('try{\n const results=await env.DB.batch(statements);', start);
  const booking = worker.slice(start, end);
  assert.match(booking, /INSERT INTO service_requests[\s\S]*?SELECT[\s\S]*?WHERE \(\?<>'video' OR/);
  assert.match(booking, /consultation_fee_paise IS \? AND \(effective_from IS NULL OR effective_from<=\?\) AND \(effective_to IS NULL OR effective_to>=\?\)/);
  assert.match(booking, /INSERT INTO appointment_coordination\(request_ref\) SELECT \? WHERE EXISTS\(SELECT 1 FROM service_requests WHERE reference=\?\)/);
  assert.match(booking, /INSERT INTO telemedicine_consents\(request_ref,consent_version,consented\) SELECT \?,/);
});

test("patient account deletion revokes every retained prescription link before anonymising bookings", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/delete"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/closure-request"', start);
  const route = worker.slice(start, end);
  const revoke = route.indexOf("UPDATE telemedicine_record_versions SET revoked_at=COALESCE");
  const anonymise = route.indexOf("UPDATE service_requests SET patient_user_id=NULL");
  const disable = route.indexOf("UPDATE users SET email=");
  assert.ok(revoke >= 0 && anonymise > revoke && disable > anonymise);
  assert.match(route, /WHERE request_ref IN \(SELECT reference FROM service_requests WHERE patient_user_id=\?\)/);
  assert.match(route, /results\[13\]\?\.meta\?\.changes>0/);

  const linkStart = worker.indexOf('if(p==="\/api\/v1\/account\/provider\/prescription-link"&&m==="POST")');
  const linkEnd = worker.indexOf('if(p==="/api/v1/account/prescription"', linkStart);
  const linkRoute = worker.slice(linkStart, linkEnd);
  assert.match(linkRoute, /sr\.patient_user_id IS NOT NULL/);
});

test("Super Admin privacy deletion revokes prescription links before anonymising the patient", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/privacy-requests/review"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/admin/telemedicine/session"', start);
  const route = worker.slice(start, end);
  const revoke = route.indexOf("UPDATE telemedicine_record_versions SET revoked_at=COALESCE");
  const anonymise = route.indexOf("UPDATE users SET email=");
  const unlink = route.indexOf("UPDATE service_requests SET patient_name=");
  assert.ok(revoke >= 0 && anonymise > revoke && unlink > anonymise);
  assert.match(route, /WHERE request_ref IN \(SELECT reference FROM service_requests WHERE patient_user_id=\?\)/);
  assert.match(route, /results\[deletion\?5:0\]/);
});

test("every Admin API route rejects collection-agent staff sessions before route dispatch", () => {
  const dispatcher = worker.indexOf('if(p.startsWith("/api/v1/admin/"))');
  const firstRoute = worker.indexOf('if(p==="/api/v1/admin/account-recovery-requests"', dispatcher);
  assert.ok(dispatcher >= 0 && firstRoute > dispatcher, "Admin dispatcher and first route must exist");
  const boundary = worker.slice(dispatcher, firstRoute);
  assert.match(boundary, /requireAdminPermission\(adminPermissionFor\(p,m\)\)/);
  assert.match(boundary, /if\(actor instanceof Response\)return actor/);
});

test("Admin namespace permits only Super Admin and Staff Admin; Collection Agent uses its isolated API", () => {
  const dispatcher = worker.slice(worker.indexOf('if(p.startsWith("/api/v1/admin/"))'), worker.indexOf('if(p.startsWith("/api/v1/agent/")'));
  assert.match(dispatcher, /requireAdminPermission\(adminPermissionFor\(p,m\)\)/);
  assert.match(worker, /if\(a\.role!=="staff_admin"\)return json/);
  assert.ok(worker.includes('if(p==="/api/v1/agent/dashboard"'));
});

test("provider document review is restricted to Super Admin at the API boundary", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/provider-documents/review"&&m==="POST")');
  const route = worker.slice(start, start + 500);
  assert.match(route, /actor\.role!=="super_admin"/);
});

test("laboratory and diagnostic catalogue mutations require Super Admin", () => {
  for (const marker of [
    'if(p==="/api/v1/admin/laboratories"&&m==="POST")',
    'if(p==="/api/v1/admin/lab-tests"&&m==="POST")',
    'if(p==="/api/v1/admin/lab-packages"&&m==="POST")',
    'if(p==="/api/v1/admin/lab-packages/update"&&m==="POST")'
  ]) {
    const start = worker.indexOf(marker);
    assert.ok(start >= 0, marker + " route exists");
    assert.match(worker.slice(start, start + 500), /actor\.role!=="super_admin"/, marker + " requires Super Admin");
  }
});

test("provider verification documents are Super Admin-only for both listing and review", () => {
  for (const marker of [
    'if(p==="/api/v1/admin/provider-documents"&&m==="GET")',
    'if(p==="/api/v1/admin/provider-documents/review"&&m==="POST")'
  ]) {
    const start = worker.indexOf(marker);
    assert.ok(start >= 0, marker + " route exists");
    assert.match(worker.slice(start, start + 500), /actor\.role!=="super_admin"/, marker + " requires Super Admin");
  }
});

test("Staff Admin diagnostic catalogue UI is read-only for Super Admin-only mutations", () => {
  assert.match(adminUi, /role==='super_admin'\?'<section class="data-panel"><h2>Create Doctor account/);
  assert.match(adminUi, /id="newDoctorForm"/);
  assert.match(adminUi, /Add Diagnostic Centre profile · Save as draft/);
  assert.match(adminUi, /Creating diagnostic test offers is restricted to Super Admin/);
  assert.match(adminUi, /Creating diagnostic packages is restricted to Super Admin/);
  assert.match(adminUi, /x=>role!=='super_admin'\?'<span class="muted">Read-only<\/span>'/);
});

test("Staff Admin cannot use Super Admin-only clinic edit controls", () => {
  assert.match(adminUi, /x=>role!=='super_admin'\?'<span class="muted">Read-only<\/span>':'<button data-clinic-edit=/);
});

test("provider application list and review are Super Admin-only", () => {
  for (const marker of [
    'if(p==="/api/v1/admin/applications"&&m==="GET")',
    'if(p==="/api/v1/admin/applications/review"&&m==="POST")'
  ]) {
    const start = worker.indexOf(marker);
    assert.ok(start >= 0, marker + " route exists");
    const route = worker.slice(start, start + 900);
    assert.ok(/actor\.role!==?"super_admin"|requireAdmin\(true\)/.test(route), marker + " requires Super Admin");
  }
  assert.match(adminUi, /Provider applications and applicant contact details are restricted to Super Admin/);
});

test("provider document download is Super Admin-only", () => {
  const marker = 'if(p.startsWith("/api/v1/admin/provider-documents/")&&m==="GET"){';
  const start = worker.indexOf(marker);
  assert.ok(start >= 0, "provider document download route exists");
  assert.match(worker.slice(start, start + 300), /actor\.role!==?"super_admin"/);
});

test("Admin operational read endpoints remain behind the Super Admin or Staff Admin namespace gate", () => {
  const dispatcher = worker.indexOf('if(p.startsWith("/api/v1/admin/"))');
  assert.ok(dispatcher >= 0, "shared Admin dispatcher exists");
  for (const marker of [
    'if(p==="/api/v1/admin/collection-agents"&&m==="GET")',
    'if(p==="/api/v1/admin/collection-history"&&m==="GET")',
    'if(p==="/api/v1/admin/collection-report"&&m==="GET")',
    'if(p==="/api/v1/admin/diagnostic-cash-analytics"&&m==="GET")',
    'if(p==="/api/v1/admin/diagnostic-cash-payments"&&m==="GET")',
    'if(p==="/api/v1/admin/collection-jobs"&&m==="GET")',
    'if(p==="/api/v1/admin/requests"&&m==="GET")'
  ]) {
    const start = worker.indexOf(marker);
    assert.ok(start > dispatcher, marker + " is inside authenticated Admin namespace");
  }
  const boundary = worker.slice(dispatcher, worker.indexOf('if(p==="/api/v1/admin/account-recovery-requests"', dispatcher));
  assert.match(boundary, /requireAdminPermission\(adminPermissionFor\(p,m\)\)/);
});

test("Staff Admin retains collection assignment and decision access without widening agent access", () => {
  for (const marker of [
    'if(p==="/api/v1/admin/collection-jobs/update"&&m==="POST")',
    'if(p==="/api/v1/admin/collection-jobs/decision"&&m==="POST")'
  ]) {
    const start = worker.indexOf(marker);
    assert.ok(start >= 0, marker + " route exists");
    assert.match(worker.slice(start, start + 500), /!\["super_admin","staff_admin"\]\.includes\(actor\.role\)/);
  }
  const dispatcher = worker.slice(worker.indexOf('if(p.startsWith("/api/v1/admin/"))'), worker.indexOf('if(p.startsWith("/api/v1/agent/")'));
  assert.match(dispatcher, /!\["super_admin","staff_admin"\]\.includes\(actor\.role\)/);
});

test("retired Clinic OPD session mutation routes are absent at the Admin API boundary", () => {
  assert.doesNotMatch(worker, /\/api\/v1\/admin\/clinic-sessions/);
});
test("clinic and Doctor scheduling mutation APIs are Super Admin-only with no direct availability bypass", () => {
  for (const marker of [
    'if(p==="/api/v1/admin/availability/bulk"&&m==="POST"||',
    'if(p==="/api/v1/admin/clinic-closures"&&m==="POST")',
    'if(p==="/api/v1/admin/clinic-closures/update"&&m==="POST")',
    'if(p==="/api/v1/admin/clinic-closures/deactivate"&&m==="POST")',
    'if(p==="/api/v1/admin/doctor-exceptions"&&m==="POST")',
    'if(p==="/api/v1/admin/doctor-exceptions/update"&&m==="POST")',
    'if(p==="/api/v1/admin/doctor-exceptions/deactivate"&&m==="POST")'
  ]) {
    const start = worker.indexOf(marker);
    assert.ok(start >= 0, marker + " route exists");
    assert.match(worker.slice(start, start + 320), /requireAdmin\(true\)/, marker + " requires Super Admin");
  }

  const doctorPublish = worker.indexOf('if((p==="/api/v1/account/provider/availability/publish"||p==="/api/v1/account/provider/availability")&&m==="POST")');
  assert.ok(doctorPublish >= 0, "Doctor publication route exists");
  assert.match(worker.slice(doctorPublish, doctorPublish + 700), /userFrom\(req\)/);
  assert.match(worker.slice(doctorPublish, doctorPublish + 900), /actor\.role!=="doctor"/);

  const directFeeGuard = worker.indexOf('if(p==="/api/v1/account/provider/config"&&m==="POST")return json');
  const directAdminGuard = worker.indexOf('if(p==="/api/v1/admin/availability"&&m==="POST")return json');
  assert.ok(directFeeGuard >= 0 && directAdminGuard >= 0, "legacy direct-write guards exist");
  assert.match(worker.slice(directFeeGuard, directFeeGuard + 260), /AVAILABILITY_V2_REQUIRED/);
  assert.match(worker.slice(directAdminGuard, directAdminGuard + 300), /AVAILABILITY_V2_REQUIRED/);
});


test("public header keeps patient navigation separate from professional access and exposes an accessible mobile menu", () => {
  const homepage = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  const styles = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");
  const navigation = readFileSync(new URL("../public/mobile-navigation.js", import.meta.url), "utf8");
  const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
  assert.match(homepage, /id="mobileNavToggle"[^>]*aria-expanded="false"[^>]*aria-controls="siteNavigation"/);
  assert.match(homepage, /id="siteNavigation" class="site-navigation" aria-label="Site navigation"/);
  assert.match(homepage, /href="#account"[^>]*aria-haspopup="dialog"/);
  assert.match(homepage, /id="openMyCart"/);
  assert.match(homepage, /class="professional-nav-group"/);
  assert.match(homepage, /href="#join"/);
  assert.match(homepage, /data-provider-role="collection_agent"/);
  assert.match(homepage, /data-provider-role="doctor">Doctor access<\/a>/);
  assert.match(homepage, /data-provider-role="laboratory">Laboratory access<\/a>/);
  assert.match(app, /openProfessionalAccess\(link\.dataset\.providerRole\)/);
  assert.match(app, /roleInput\.value=role;register\.hidden=false/);
  assert.match(homepage, /href="\/admin-centre.html"/);
  assert.match(styles, /@media\(max-width:1050px\)[\s\S]*?\.site-navigation\{display:none/);
  assert.match(styles, /\.site-navigation\.is-open\{display:flex\}/);
  assert.match(navigation, /aria-expanded','true'/);
  assert.match(navigation, /event\.target\.closest\('a,button'\)/);
  assert.match(navigation, /event\.key==='Escape'/);
  assert.match(navigation, /window\.matchMedia\('\(min-width: 1051px\)'\)/);
});


test("homepage presents two patient journeys and preserves diagnostic cart fulfilment rules", () => {
  const homepage = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  const styles = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");
  const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");

  assert.match(homepage, /Find a Doctor/);
  assert.match(homepage, /Search Tests/);
  assert.doesNotMatch(homepage.match(/<div class="actions" aria-label="Start a patient journey">([\s\S]*?)<\/div>/)?.[1] || "", /Request a service/);
  const discovery = homepage.match(/<section class="service-discovery"[\s\S]*?<\/section>/)?.[0] || "";
  assert.equal((discovery.match(/class="service-tile"/g) || []).length, 2, "only the two primary patient journeys are promoted");
  assert.match(styles, /\.hero \.actions\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(styles, /\.professional-nav-group\{[^}]*background:#f5f9f8/);
  assert.match(homepage, /id="collectionMethodWrap" class="diagnostic-fulfilment"/);
  assert.match(homepage, /Centre Visit — I will visit the selected laboratory/);
  assert.match(homepage, /Home Collection — request sample pickup/);
  assert.match(app, /method==='home'&&!item\.home/, "each test must support its individually selected fulfilment method");
  assert.match(app, /collectionAddress\.required=home/, "only Home Collection requires a complete collection address");
  assert.match(app, /collectionPincode/);
  assert.match(app, /diagnosticCartLab&&diagnosticCartLab!==add\.dataset\.lab/, "cart remains restricted to one laboratory");
  assert.match(app, /method==='home'\?'Home Collection':'Centre Visit'/);
  assert.match(app, /is not supported by '\+item\.name/);
});


test("diagnostic cart restoration rejects mixed-centre or mismatched persisted carts", () => {
  assert.match(app, /const labs=\[\.\.\.new Set\(items\.map\(x=>x\.lab\)\)\]/);
  assert.match(app, /if\(labs\.length>1\)return \{items:\[\],lab:null\}/);
  assert.match(app, /if\(saved\.lab&&lab&&saved\.lab!==lab\)return \{items:\[\],lab:null\}/);
  assert.match(app, /const lab=labs\[0\]||null/);
});

test("booking idempotency remains retry-safe when session storage is unavailable", () => {
  assert.match(app, /let bookingRetryFallback=null/);
  assert.match(app, /bookingRetryFallback\?\.fingerprint===fingerprint/);
  assert.match(app, /try\{sessionStorage\.setItem\(bookingRetryStorageKey/);
  assert.match(app, /sessionStorage\.removeItem\(bookingRetryStorageKey\)/);
  assert.match(app, /bookingRetryFallback=null/);
});


test("selecting a diagnostic package clears the previous persisted and account test cart", () => {
  const start = app.indexOf("const pkg=e.target.closest('[data-select-package]')");
  const end = app.indexOf("const b=e.target.closest('[data-book]')", start);
  const handler = app.slice(start, end);
  assert.match(handler, /diagnosticCart=\[\];diagnosticCartLab=null;persistDiagnosticCart\(\)/);
  assert.match(handler, /syncDiagnosticCartToAccount\(\)\.catch/);
  assert.match(handler, /diagnosticPackageHome=pkg\.dataset\.home==='1'/);
});


test("public tracking exposes diagnostic status events but not internal staff notes or actor metadata", () => {
  const start = worker.indexOf('if(p==="/api/v1/track"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/document"&&m==="POST")', start);
  const route = worker.slice(start, end);
  assert.match(route, /SELECT id,status,event_key,created_at FROM diagnostic_status_history/);
  assert.doesNotMatch(route, /SELECT status,actor_role,note,created_at FROM diagnostic_status_history/);
});


test("public tracking does not return private service or home-collection address snapshots", () => {
  const start = worker.indexOf('if(p==="/api/v1/track"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/document"&&m==="POST")', start);
  const route = worker.slice(start, end);
  assert.doesNotMatch(route, /service_address_snapshot|collection_address/);
  assert.match(route, /WHERE sr\.reference=\? AND sr\.patient_phone=\?/);
});


test("patient account tracking omits internal diagnostic staff notes while retaining milestone attribution", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/requests"&&m==="GET")');
  const end = worker.indexOf('if(p==="/api/v1/account/applications"&&m==="POST")', start);
  const route = worker.slice(start, end);
  assert.match(route, /SELECT id,request_ref,status,actor_role,event_key,created_at FROM diagnostic_status_history/);
  assert.doesNotMatch(route, /SELECT request_ref,status,actor_role,note,created_at FROM diagnostic_status_history/);
});


test("patient diagnostic journey follows the latest known milestone and ignores terminal non-milestone events", () => {
  assert.ok(app.includes("const latestKnownEvent=[...normalized].reverse().find(event=>stages.some(stage=>stage.status===event.status))"));
  assert.ok(app.includes("let latestIndex=stages.findIndex(stage=>stage.status===latestKnownEvent?.status)"));
  assert.ok(!app.includes("const latestIndex=Math.max(-1,...diagnosticJourneyStages)"));
});

test("public and patient-account tracking explicitly explain cancelled and rejected bookings", () => {
  const publicStart = app.indexOf("$('#trackForm').addEventListener");
  const publicEnd = app.indexOf("setInterval(()=>{const form=$('#trackForm')", publicStart);
  const publicRoute = app.slice(publicStart, publicEnd);
  const accountStart = app.indexOf("function renderAccountRequests");
  const accountEnd = app.indexOf("function formatSavedAddress", accountStart);
  const accountRoute = app.slice(accountStart, accountEnd);
  assert.match(publicRoute, /\['cancelled','rejected'\]\.includes\(item\.status\)/);
  assert.match(accountRoute, /\['cancelled','rejected'\]\.includes\(r\.status\)/);
  assert.match(accountRoute, /No further collection or Diagnostic Centre milestones will be recorded/);
});


test("patient diagnostic journey retains the last valid milestone when cancellation is the terminal event", () => {
  assert.ok(app.includes("const latestKnownEvent=[...normalized].reverse().find(event=>stages.some(stage=>stage.status===event.status))"));
  assert.ok(app.includes("let latestIndex=stages.findIndex(stage=>stage.status===latestKnownEvent?.status)"));
});

test("patient account centre recognises report_ready even when the legacy report timestamp is absent", () => {
  const start = app.indexOf("function renderAccountRequests");
  const end = app.indexOf("function formatSavedAddress", start);
  const route = app.slice(start, end);
  assert.match(route, /r\.report_completed_at\|\|r\.tracking_status==='report_ready'/);
  assert.match(route, /Report prepared/);
});

test("Admin centre-visit diagnostic cancellation records a terminal tracking event only before sampling", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/requests/status"');
  const end = worker.indexOf('if(p==="/api/v1/admin/clinic-closures"', start);
  const route = worker.slice(start, end);
  assert.match(route, /const isCentreVisit=current\.care_type==="diagnostic"&&current\.collection_method==="visit"/);
  assert.match(route, /isCentreVisit&&\["rejected","cancelled"\]\.includes\(st\)&&current\.tracking_status!=="requested"&&current\.tracking_status!=="cancelled"/);
  assert.match(route, /UPDATE diagnostic_orders SET tracking_status='cancelled'[\s\S]*?collection_method='visit'[\s\S]*?tracking_status='requested'[\s\S]*?EXISTS\(SELECT 1 FROM service_requests WHERE reference=\? AND status=\?\)/);
  assert.ok(route.includes('Centre visit booking "+st+" by Admin'));
  assert.match(route, /INSERT INTO diagnostic_status_history[\s\S]*?WHERE changes\(\)=1/);
});

test("diagnostic completion remains gated by report readiness and patient views expose the completed booking state", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/requests/status"');
  const end = worker.indexOf('if(p==="/api/v1/admin/clinic-closures"', start);
  const route = worker.slice(start, end);
  assert.match(route, /st==="completed"&&current\.care_type==="diagnostic"[\s\S]*?diagnosticFulfilmentGroupsReady\(env\.DB,rr,current\.lab_id,current\.tracking_status\)/);
  assert.doesNotMatch(route, /current\.collection_method&&current\.tracking_status!=="report_ready"/);
  assert.match(route, /UPDATE service_requests SET status=\?,updated_at=datetime\('now'\)/);
  const accountStart = worker.indexOf('if(p==="/api/v1/account/requests"&&m==="GET")');
  const accountEnd = worker.indexOf('if(p==="/api/v1/account/applications"', accountStart);
  assert.match(worker.slice(accountStart, accountEnd), /sr\.status/);
  const publicStart = worker.indexOf('if(p==="/api/v1/track"&&m==="POST")');
  const publicEnd = worker.indexOf('if(p==="/api/v1/account/provider/document"', publicStart);
  assert.match(worker.slice(publicStart, publicEnd), /sr\.status/);
  assert.match(app, /esc\(\(r\.status\|\|''\)\.toUpperCase\(\)\)/);
  assert.match(app, /esc\(item\.status\.toUpperCase\(\)\)/);
});

test("laboratory report-ready transition records report metadata and history in one guarded batch", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider/diagnostic-status"');
  const end = worker.indexOf('if(p==="/api/v1/admin/login"', start);
  const route = worker.slice(start, end);
  assert.match(route, /st==="report_ready"&&current==="test_done"/);
  assert.match(route, /report_completed_at=CASE WHEN \?='report_ready' THEN datetime\('now'\)/);
  assert.match(route, /report_completed_by=CASE WHEN \?='report_ready' THEN \? ELSE report_completed_by END/);
  assert.match(route, /report_delivery_message=CASE WHEN \?='report_ready'/);
  assert.match(route, /UPDATE diagnostic_orders SET tracking_status=\?,sample_status=\?/);
  assert.match(route, /INSERT INTO diagnostic_status_history[\s\S]*?WHERE changes\(\)=1/);
  assert.match(route, /INSERT INTO audit_logs[\s\S]*?WHERE changes\(\)=1/);
});

test("laboratory provider feed retains completed diagnostic orders for read-only review after refresh", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider"&&m==="GET")');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/document"&&m==="POST")', start);
  const route = worker.slice(start, end);
  assert.match(route, /WHERE d\.lab_id=\? AND r\.status IN \('accepted','confirmed','completed'\)/);
  assert.match(route, /d\.report_completed_at,d\.report_delivery_message/);
  assert.match(route, /r\.status request_status/);
});

test("laboratory dashboard distinguishes report-ready pending Admin completion from completed read-only orders", () => {
  const route = laboratoryApp.slice(laboratoryApp.indexOf("function renderLaboratoryDashboard"), laboratoryApp.indexOf("function renderOverview"));
  assert.match(route, /if\(o\.request_status==='completed'\)next=null/);
  assert.match(route, /Report Ready · awaiting Admin completion/);
  assert.match(route, /Service completed · read-only/);
  assert.match(route, /Admin can now mark this booking completed/);
  assert.match(route, /no further laboratory updates are available/);
  assert.match(route, /o\.request_status/);
});

test("Admin request controls use a terminal-aware renderer and gate diagnostic completion on report readiness", () => {
  const start = adminUi.indexOf("function requestStatusActions");
  const end = adminUi.indexOf("\nfunction render()", start);
  const route = adminUi.slice(start, end);
  assert.match(route, /\['completed','rejected','cancelled'\]\.includes\(x\.status\)/);
  assert.match(route, /allGroupsReady=groups\.length\?groups\.every/);
  assert.match(route, /diagnostic&&allGroupsReady\?\['completed'\]:\[\]/);
  assert.match(adminUi, /requestStatusActions\(x\)/);
});


test("laboratory order search and state labels include booking status so refreshed completed orders remain identifiable", () => {
  const route = laboratoryApp.slice(laboratoryApp.indexOf("function renderLaboratoryDashboard"), laboratoryApp.indexOf("function renderOverview"));
  assert.match(route, /o\.request_status/);
  assert.match(route, /Booking status/);
  assert.match(route, /lab-order-state/);
});

test("Admin status action renderer exposes completion only when eligible and removes all actions after a terminal state", () => {
  const start = adminUi.indexOf("function requestStatusActions");
  const end = adminUi.indexOf("\nfunction render()", start);
  const source = adminUi.slice(start, end);
  const renderActions = new Function("esc", source + "; return requestStatusActions;")(value => String(value ?? ""));
  const pending = renderActions({reference:"P1",status:"pending",care_type:"diagnostic",tracking_status:"requested"});
  const processing = renderActions({reference:"P2",status:"accepted",care_type:"diagnostic",tracking_status:"processing"});
  const ready = renderActions({reference:"P3",status:"confirmed",care_type:"diagnostic",tracking_status:"report_ready"});
  const completed = renderActions({reference:"P4",status:"completed",care_type:"diagnostic",tracking_status:"report_ready"});
  assert.doesNotMatch(pending, /value="completed"/);
  assert.doesNotMatch(processing, /value="completed"/);
  assert.match(ready, /value="completed"/);
  assert.match(completed, /Final status · completed/);
  assert.doesNotMatch(completed, /data-request-save/);
});

test("laboratory completed-order state receives mobile-friendly visual treatment", () => {
  assert.match(styles, /\.lab-order-state/);
  assert.match(styles, /@media\(max-width:640px\)\{\.lab-order-card>summary/);
});


test("unverified provider sign-ins cannot claim legacy laboratory profiles by email or read patient orders", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/provider"&&m==="GET")');
  const end = worker.indexOf('if(p==="/api/v1/lab-packages"', start);
  const route = worker.slice(start, end);
  assert.match(route, /FROM providers WHERE user_id=\?/);
  assert.doesNotMatch(route, /user_id IS NULL AND lower\(email\)=lower\(\?\)/);
  assert.doesNotMatch(route, /UPDATE providers SET user_id=\?,updated_at=datetime\('now'\)/);
  assert.match(route, /if\(provider\.verification_status!=="verified"\|\|!provider\.is_active\)return json\(\{provider,application,requests:\[\],diagnosticOrders:\[\]\}\)/);
  const reviewStart = worker.indexOf('if(p==="/api/v1/admin/applications/review"');
  const reviewEnd = worker.indexOf('if(p==="/api/v1/admin/appointment-coordination"', reviewStart);
  const review = worker.slice(reviewStart, reviewEnd);
  assert.match(review, /actor=await requireAdmin\(true\)/);
  assert.match(review, /UPDATE providers SET user_id=\?,phone=COALESCE/);
  assert.match(review, /verification_status='pending',is_active=0/);
});


test("in-person booking INSERT atomically rechecks clinic closures to prevent booking/closure races", () => {
  const start = worker.indexOf('const statements=[env.DB.prepare("INSERT INTO service_requests');
  const end = worker.indexOf('if(care!=="diagnostic")statements.push', start);
  const bookingInsert = worker.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(bookingInsert, /\?<>'in_person' OR NOT EXISTS\(SELECT 1 FROM clinic_closures cc/);
  assert.match(bookingInsert, /cc\.clinic_id=\? AND cc\.closure_date=\?/);
  assert.match(bookingInsert, /cc\.start_time IS NULL OR cc\.end_time IS NULL/);
  assert.match(bookingInsert, /SELECT a\.slot_minutes FROM provider_availability a/);
  assert.match(bookingInsert, /doctor_schedule_exceptions e[\s\S]*?e\.exception_type='extra_session'/);
  assert.match(bookingInsert, /time\(\?, '\+' \|\| COALESCE\(/);
  assert.match(bookingInsert, /\.bind\([\s\S]*?care,clinicId,date,time,time,providerId,clinicId,date,time,time,providerId,clinicId,date,time,time,care,providerId,clinicId\|\|null,date,time,care,appointmentSlotCapacity\)/);
});

test("in-person booking preflight and final insert both validate clinic-specific availability", () => {
  const start = worker.indexOf('if(p==="/api/v1/requests"&&m==="POST"){');
  const end = worker.indexOf('if(p==="/api/v1/admin/clinic-sessions"', start);
  const booking = worker.slice(start, end);
  assert.match(booking, /calculateClinicOpdSlots\([\s\S]*?closures:closures\.results\|\|\[\]/);
  assert.match(booking, /\?<>'in_person' OR NOT EXISTS\(SELECT 1 FROM clinic_closures cc/);
  assert.match(booking, /if\(care==="video"\)[\s\S]*?provider_availability/);
});


test("central payment confirmation records actual method, reference and evidence against the saved payable amount", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/payments/confirm"');
  const end = worker.indexOf('if(p==="/api/v1/admin/service-receipts"', start);
  const route = worker.slice(start, end);
  assert.match(route, /requireAdminPermission\("payments\.confirm"\)/);
  assert.match(route, /paymentMethod/);
  assert.match(route, /paymentReference/);
  assert.match(route, /paymentEvidenceNote/);
  assert.match(route, /amountPaise!==final/);
  assert.match(route, /payment_method,payment_reference,payment_evidence_note/);
  assert.match(route, /payment_received:/);
  assert.match(route, /alreadyRecorded:true/);
});

test("refund initiation supports booking, appointment and diagnostic-group scopes with partial balance caps", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/service-refunds"');
  const end = worker.indexOf('if(p==="/api/v1/client-errors"', start);
  const route = worker.slice(start, end);
  assert.match(route, /requireAdminPermission\(action==="initiate"\?"refunds\.initiate":"refunds\.complete"\)/);
  assert.match(route, /scopeType/);
  assert.match(route, /diagnostic_service_booking_groups/);
  assert.match(route, /SUM\(final_price_paise_snapshot\)/);
  assert.match(route, /status IN \('initiated','completed'\)/);
  assert.match(route, /amountPaise>maximum/);
  assert.match(route, /idempotency_key/);
  assert.match(route, /REFUND_ALREADY_PENDING/);
  assert.match(route, /refund_initiated:/);
  assert.match(route, /refund_completed:/);
  assert.match(route, /refund_method/);
  assert.match(route, /completion_evidence/);
  assert.match(route, /WHERE id=\? AND status='initiated'/);
});

test("patient can retrieve each completed refund receipt only for their own booking", () => {
  const start = worker.indexOf('if(p==="/api/v1/account/receipts"&&m==="GET")');
  const end = worker.indexOf('if(p==="/api/v1/account/applications"', start);
  const route = worker.slice(start, end);
  assert.match(route, /patient_user_id=\?/);
  assert.match(route, /refundId=clean\(u\.searchParams\.get\("refundId"\)/);
  assert.match(route, /AND \(\?='' OR id=\?\)/);
  assert.match(route, /status='completed'/);
  assert.match(route, /receipt_snapshot_json/);
});

test("patient account shows the full refund history and individual completed refund receipts", () => {
  assert.match(worker, /item\.refund_history=refundHistory\.results\|\|\[\]/);
  assert.match(app, /refundRows=Array\.isArray\(r\.refund_history\)/);
  assert.match(app, /data-refund-id=/);
  assert.match(app, /refundId\?'&refundId='/);
});

test("Stage 0075 finance migration adds evidence and scoped-refund metadata without destructive changes", () => {
  const migration = readFileSync(new URL("../migrations/0075_central_payment_evidence_and_scoped_refunds.sql", import.meta.url), "utf8");
  assert.match(migration, /payment_method/);
  assert.match(migration, /payment_reference/);
  assert.match(migration, /payment_evidence_note/);
  assert.match(migration, /scope_type/);
  assert.match(migration, /scope_ref/);
  assert.match(migration, /refund_method/);
  assert.match(migration, /completion_evidence/);
  assert.match(migration, /idempotency_key/);
  assert.match(migration, /CREATE UNIQUE INDEX/);
  assert.doesNotMatch(migration, /DROP TABLE|DELETE FROM|DROP COLUMN/i);
});
