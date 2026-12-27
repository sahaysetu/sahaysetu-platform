import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../public/admin-centre.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../public/admin-centre.css', import.meta.url), 'utf8');

test('Service Requests use responsive cards instead of the compressed all-fields table', () => {
  assert.match(js, /function renderServiceRequests\\(items\\)/);
  assert.match(js, /if\\(active==='requests'\\)html=renderServiceRequests\\(rows\\('requests'\\)\\)/);
  assert.doesNotMatch(js, /if\\(active==='requests'\\)html=table\\(/);
  assert.match(js, /request-summary-grid/);
  assert.match(js, /Booking & operational details/);
  assert.match(js, /data-open-journey/);
  assert.match(js, /data-request-status/);
  assert.match(js, /data-request-save/);
  assert.match(js, /data-coordination-save/);
});

test('Service Requests retain optional fulfilment-group information without inventing groups', () => {
  assert.match(js, /Array\\.isArray\\(x\\.fulfilment_groups\\)/);
  assert.match(js, /Array\\.isArray\\(x\\.booking_groups\\)/);
  assert.match(js, /groups\\.length\\?/);
  assert.match(js, /collection_address/);
});

test('Admin Service Requests presentation is responsive and readable on narrow screens', () => {
  assert.match(css, /\\.request-card/);
  assert.match(css, /\\.request-summary-grid/);
  assert.match(css, /@media\\(max-width:600px\\)/);
  assert.match(css, /word-break:normal/);
  assert.match(css, /\\.request-actions/);
});
