import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");

test("account session bindings are initialized at the start of the application bundle", () => {
  const tokenDeclaration = app.indexOf("let accountToken=sessionStorage.getItem('ss_account_token');");
  const userDeclaration = app.indexOf("let accountUser=null;");

  assert.notEqual(tokenDeclaration, -1, "accountToken must be initialized from the current tab session");
  assert.notEqual(userDeclaration, -1, "accountUser must be initialized before startup controllers run");
  assert.ok(tokenDeclaration < 300, "accountToken initialization must precede startup controller execution");
  assert.ok(userDeclaration < 400, "accountUser initialization must precede startup controller execution");
  assert.equal(app.indexOf("let accountToken=", tokenDeclaration + 1), -1, "accountToken must not be redeclared later");
  assert.equal(app.indexOf("let accountUser=", userDeclaration + 1), -1, "accountUser must not be redeclared later");
});
