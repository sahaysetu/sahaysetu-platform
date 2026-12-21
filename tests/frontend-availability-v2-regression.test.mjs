import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const adminCentre = readFileSync(new URL("../public/admin-centre.js", import.meta.url), "utf8");

test("legacy Admin page does not expose the retired single-session availability writer", () => {
  assert.doesNotMatch(html, /id="availabilityForm"/);
  assert.doesNotMatch(app, /adminForm\('#availabilityForm','\/api\/v1\/admin\/availability'/);
  assert.match(html, /\/admin-centre\.html/);
});

test("Admin Control Centre publishes availability through the revision-checked V2 route", () => {
  assert.match(adminCentre, /\/api\/v1\/admin\/availability\/bulk/);
  assert.match(adminCentre, /expectedVersion/);
});
