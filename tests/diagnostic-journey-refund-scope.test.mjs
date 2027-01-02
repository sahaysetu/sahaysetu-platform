import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');

test('public diagnostic tracking returns complete refund history', () => {
  const start = worker.indexOf('if(p==="/api/v1/track"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/document"', start);
  assert.ok(start >= 0 && end > start, 'public tracking route exists');
  const route = worker.slice(start, end);
  assert.match(route, /FROM service_refunds WHERE request_ref=\? ORDER BY initiated_at,id/);
  assert.match(route, /r\.refund_history=refundRows\.results\|\|\[\]/);
  assert.match(route, /r\.booking_refunds=r\.refund_history\.filter\(x=>x\.scope_type!=='group'\)/);
  assert.match(route, /refunds:r\.refund_history\.filter\(x=>x\.scope_type==='group'/);
});

test('patient dashboard attaches refunds only to their matching fulfilment group', () => {
  const start = worker.indexOf('if(p==="/api/v1/account/requests"&&m==="GET")');
  const end = worker.indexOf('if(p==="/api/v1/account/receipts"&&m==="GET")', start);
  assert.ok(start >= 0 && end > start, 'patient requests route exists');
  const route = worker.slice(start, end);
  assert.match(route, /item\.refund_history=refundHistory\.results\|\|\[\]/);
  assert.match(route, /refunds:item\.refund_history\.filter\(x=>x\.scope_type==='group'&&String\(x\.scope_ref\|\|''\)===String\(g\.id\)\)/);
  assert.match(route, /String\(data\.scopeRef\?\?' '\)===String\(g\.id\)/);
});

test('refund lifecycle remains Admin-permission controlled and records scope', () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/service-refunds"&&m==="POST")');
  const end = worker.indexOf('if(p==="/api/v1/client-errors"', start);
  assert.ok(start >= 0 && end > start, 'admin refund route exists');
  const route = worker.slice(start, end);
  assert.match(route, /requireAdminPermission\(action==="initiate"\?"refunds\.initiate":"refunds\.complete"\)/);
  assert.match(route, /scopeType,scopeRef:scopeRef\|\|null/);
  assert.match(route, /refund_completed:/);
});
