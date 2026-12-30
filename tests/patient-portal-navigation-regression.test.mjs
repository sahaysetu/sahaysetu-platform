import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");

test("signed-in patient account links open the patient portal instead of the public account modal", () => {
  assert.match(app, /if\(accountUser\?\.role==='patient'\)\{openPatientDashboard\(\);return;\}/);
  assert.match(app, /account\.hidden=true;shell\.hidden=false;closePatientAccount\(\);document\.body\.classList\.add\('patient-dashboard-mode'\)/);
});
