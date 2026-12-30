import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(new URL("../migrations/0070_include_extra_session_capacity.sql", import.meta.url), "utf8");

test("clinic appointment capacity trigger honours date-specific extra-session capacity on insert and update", () => {
  assert.equal((migration.match(/CREATE TRIGGER trg_service_request_opd_capacity_(?:insert|update)/g) || []).length, 2);
  assert.equal((migration.match(/e\.exception_type='extra_session'/g) || []).length, 2);
  assert.equal((migration.match(/e\.exception_date=NEW\.preferred_date/g) || []).length, 2);
  assert.equal((migration.match(/e\.clinic_id=NEW\.clinic_id/g) || []).length, 2);
  assert.equal((migration.match(/MIN\(e\.slot_capacity\)/g) || []).length, 2);
  assert.equal((migration.match(/e\.slot_minutes BETWEEN 5 AND 180/g) || []).length, 2);
  assert.equal((migration.match(/e\.slot_capacity BETWEEN 1 AND 100/g) || []).length, 2);
});

test("regular weekly clinic capacity remains the first capacity source", () => {
  const weekly = "SELECT MIN(pa.slot_capacity) FROM provider_availability pa";
  const extra = "SELECT MIN(e.slot_capacity) FROM doctor_schedule_exceptions e";
  assert.equal((migration.match(new RegExp(weekly.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) || []).length, 2);
  assert.equal((migration.match(new RegExp(extra.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) || []).length, 2);
  for (const trigger of migration.split("CREATE TRIGGER ").slice(1)) {
    assert.ok(trigger.indexOf(weekly) < trigger.indexOf(extra));
  }
});
