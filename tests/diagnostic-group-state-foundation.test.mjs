import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../migrations/0073_diagnostic_group_state_foundation.sql', import.meta.url), 'utf8');

test('diagnostic groups receive versioned operational state without destructive changes', () => {
  assert.match(migration, /ADD COLUMN operational_status/);
  assert.match(migration, /ADD COLUMN state_version/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS diagnostic_group_state_events/);
  assert.match(migration, /UNIQUE\(request_ref,idempotency_key\)/);
  assert.match(migration, /UNIQUE\(group_id,resulting_version\)/);
  assert.doesNotMatch(migration, /DROP TABLE|DELETE FROM|DROP COLUMN/i);
});

test('Admin group state transitions require granular permission, optimistic version and idempotency', () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/diagnostic-groups/state"&&m==="POST"){');
  assert.notEqual(start, -1);
  const route = worker.slice(start, start + 6500);
  assert.match(route, /requireAdminPermission\("exceptions\.manage"\)/);
  assert.match(route, /expectedVersion/);
  assert.match(worker, /innerPermissionRoutes=new Set\(\[[^\]]*diagnostic-groups\/state/);
  assert.match(route, /idempotencyKey/);
  assert.match(route, /state_version=state_version\+1/);
  assert.match(route, /GROUP_STATE_VERSION_CONFLICT/);
  assert.match(route, /GROUP_TERMINAL_STATE_REQUIRES_WORKFLOW/);
  assert.match(route, /diagnostic_group_state_events/);
  assert.match(route, /service_lifecycle_events/);
  assert.match(route, /audit_logs/);
});

test('parent diagnostic cancellation cannot bypass independent fulfilment-group control', () => {
  assert.match(worker, /GROUP_SCOPED_CANCELLATION_REQUIRED/);
  assert.match(worker, /Resolve and cancel the exact affected group/);
});
