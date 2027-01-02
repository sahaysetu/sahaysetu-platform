import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../recovery/migrations/0060_unified_service_lifecycle_and_refunds.sql', import.meta.url), 'utf8');

test('unified lifecycle migration is additive and preserves existing service records', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS service_lifecycle_events/);
  assert.match(migration, /REFERENCES service_requests\(reference\) ON DELETE RESTRICT/);
  assert.match(migration, /UNIQUE\(request_ref, event_key\)/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS service_refunds/);
  assert.match(migration, /CHECK\(refund_amount_paise > 0\)/);
  assert.match(migration, /status IN \('initiated','completed'\)/);
  assert.doesNotMatch(migration, /DROP TABLE|DELETE FROM|ALTER TABLE service_requests/i);
});

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const patient = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const clientAssets = readFileSync(new URL('../src/client-assets.js', import.meta.url), 'utf8');
const admin = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');
const doctor = readFileSync(new URL('../public/doctor-dashboard.js', import.meta.url), 'utf8');
const laboratory = readFileSync(new URL('../public/laboratory-dashboard.js', import.meta.url), 'utf8');

test('provider journey milestones are recorded with role-scoped ownership checks', () => {
  assert.match(worker, /if\(p===\"\/api\/v1\/account\/provider\/appointment-journey\"&&m===\"POST\"\)/);
  assert.match(worker, /Appointment Done/);
  assert.match(worker, /Explanation Note is mandatory for rescheduling/);
  assert.match(worker, /service_not_completed/);
  assert.match(worker, /On the way/);
  assert.match(worker, /Procedure done/);
  assert.match(worker, /Patient Arrived/);
  assert.match(worker, /Procedure going on/);
  assert.match(worker, /Report Ready/);
});

test('refund endpoints are Admin-only, receipt-backed and preserve immutable receipt snapshots', () => {
  const routeStart = worker.indexOf('if(p==="/api/v1/admin/service-refunds"&&m==="POST")');
  assert.notEqual(routeStart, -1);
  const route = worker.slice(routeStart, worker.indexOf('if(p==="/api/v1/client-errors"', routeStart));
  assert.match(route, /requireAdminPermission/);
  assert.match(route, /refunds\.initiate/);
  assert.match(route, /refunds\.complete/);
  assert.match(route, /service_payment_receipts/);
  assert.match(route, /Refund reason is mandatory/);
  assert.match(route, /refund_reference/);
  assert.match(route, /service_refund_completed/);
  assert.doesNotMatch(route, /UPDATE service_payment_receipts/);
  assert.match(admin, /data-refund-initiate/);
  assert.match(admin, /data-refund-complete/);
});

test('patient account history and reference tracking expose journey and refund status', () => {
  assert.match(worker, /item\.service_journey=journey\.results\|\|\[\]/);
  assert.match(worker, /item\.refund=refund\|\|null/);
  assert.match(worker, /r\.service_journey=/);
  assert.match(worker, /r\.refund=refund\|\|null/);
  assert.match(patient, /Service Journey/);
  assert.match(patient, /Payment Received/);
  assert.match(patient, /paymentReceivedAt/);
  assert.match(patient, /r\.receipt\?\.paidAt\|\|''/);
  const embeddedPatientAsset = clientAssets.match(/^export const APP_JS = (.*);$/m);
  assert.ok(embeddedPatientAsset, 'Worker fallback patient asset export must be present.');
  assert.equal(JSON.parse(embeddedPatientAsset[1]), patient, 'Worker fallback patient asset must exactly match public/app.js.');
  assert.doesNotMatch(patient, /item\.service_journey\.map\(e=>'<li>/);
  assert.doesNotMatch(patient, /const serviceJourney=!provider/);
  assert.match(patient, /Refund Completed/);
});

test('Doctor and Diagnostic Centre interfaces expose the agreed service journey actions', () => {
  assert.match(doctor, /data-doctor-appointment-done/);
  assert.doesNotMatch(doctor, /data-doctor-reschedule/);
  assert.match(admin, /data-admin-reschedule/);
  assert.match(doctor, /data-doctor-service-not-completed/);
  assert.match(laboratory, /data-service-not-completed/);
  assert.match(laboratory, /Report Ready/);
});

test('Stage 0075 adds payment evidence and partial refund scope without destructive changes', () => {
  const finance = readFileSync(new URL('../migrations/0075_central_payment_evidence_and_scoped_refunds.sql', import.meta.url), 'utf8');
  assert.match(finance, /payment_method/);
  assert.match(finance, /payment_reference/);
  assert.match(finance, /payment_evidence_note/);
  assert.match(finance, /scope_type/);
  assert.match(finance, /scope_ref/);
  assert.match(finance, /refund_method/);
  assert.match(finance, /completion_evidence/);
  assert.match(finance, /idempotency_key/);
  assert.match(finance, /CREATE UNIQUE INDEX/);
  assert.doesNotMatch(finance, /DROP TABLE|DELETE FROM|DROP COLUMN/i);
});

test('patient can view and download each completed refund receipt within the one-year customer window', () => {
  assert.match(worker, /item\.refund_history=refundHistory\.results\|\|\[\]/);
  assert.match(worker, /refundId=clean\(u\.searchParams\.get\("refundId"\)/);
  assert.match(worker, /AND \(\?='' OR id=\?\)/);
  assert.match(patient, /refundRows=Array\.isArray\(r\.refund_history\)/);
  assert.match(patient, /data-refund-id=/);
});
