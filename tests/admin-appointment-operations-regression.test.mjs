import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");

test("Admin appointment operations includes video teleconsultations and clinic consultations", () => {
  const start = worker.indexOf('if(p==="/api/v1/admin/appointment-operations"&&m==="GET"){');
  const end = worker.indexOf('if(p==="/api/v1/admin/appointment-operations/clinic"&&m==="PATCH"){', start);
  assert.ok(start >= 0 && end > start, "Admin appointment operations route must exist");
  const route = worker.slice(start, end);
  assert.ok(route.includes("sr.care_type IN ('video','in_person')"));
  assert.ok(!route.includes("sr.care_type IN ('telemedicine','in_person')"));
});
