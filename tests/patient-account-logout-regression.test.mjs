import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");

test("patient sign-out clears local session before attempting server revocation", () => {
  const start = app.indexOf("const accountLogoutHandler=");
  const end = app.indexOf("$('#accountLogout').addEventListener", start);
  assert.ok(start >= 0 && end > start, "shared account logout handler exists");
  const handler = app.slice(start, end);
  assert.match(handler, /accountToken=null;accountUser=null;sessionStorage\.removeItem\('ss_account_token'\)/);
  assert.ok(handler.indexOf("accountToken=null") < handler.indexOf("api('/api/v1/auth/logout'"), "local sign-out must not wait for network response");
  assert.match(handler, /modal\.hidden=true/);
  assert.match(handler, /patient-account-active/);
});

test("both account sign-out controls use the same logout handler", () => {
  assert.match(app, /\$\('#accountLogout'\)\.addEventListener\('click',accountLogoutHandler\)/);
  assert.match(app, /\$\('#accountSidebarLogout'\)\.addEventListener\('click',accountLogoutHandler\)/);
});
