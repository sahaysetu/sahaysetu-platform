import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../public/admin-centre.css', import.meta.url), 'utf8');

test('Service Requests use responsive cards instead of the compressed all-fields table', () => {
  assert.ok(js.includes('function renderServiceRequests(items)'));
  assert.ok(js.includes("if(active==='requests')html=renderServiceRequests(rows('requests'))"));
  assert.ok(!js.includes("if(active==='requests')html=table("));
  for (const token of ['request-summary-grid','Booking & operational details','data-open-journey','data-request-status','data-request-save','data-coordination-save']) assert.ok(js.includes(token), token);
});

test('Service Requests retain optional fulfilment-group information without inventing groups', () => {
  for (const token of ['Array.isArray(x.fulfilment_groups)','Array.isArray(x.booking_groups)','groups.length?','collection_address']) assert.ok(js.includes(token), token);
});

test('Admin Service Requests presentation is responsive and readable on narrow screens', () => {
  for (const token of ['.request-card','.request-summary-grid','@media(max-width:600px)','word-break:normal','.request-actions']) assert.ok(css.includes(token), token);
});
