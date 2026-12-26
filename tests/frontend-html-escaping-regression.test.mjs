import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const files = [
  "journey-track.js",
  "doctor-clinic-workspace.js",
  "app.js",
  "telemedicine.js",
  "booking-option-b.js",
  "consumer-booking.js",
  "doctor-workspace.js",
  "admin-centre.js",
  "prescription.js",
];

test("every HTML-string escaping helper encodes both quote characters", () => {
  for (const file of files) {
    const source = readFileSync(new URL("../public/" + file, import.meta.url), "utf8");
    assert.match(
      source,
      /['"]"['"]\s*:\s*['"]&quot;['"]/,
      file + " must encode double quotes as &quot;",
    );
    assert.match(
      source,
      /"'"\s*:\s*['"]&#39;['"]/,
      file + " must encode apostrophes as &#39;",
    );
  }
});
