import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");

test("account session bindings are initialized before startup code can read them", () => {
  const tokenDeclaration = app.indexOf("let accountToken=sessionStorage.getItem('ss_account_token');");
  const userDeclaration = app.indexOf("let accountUser=null;");
  const firstTokenReference = app.indexOf("accountToken");
  const firstUserReference = app.indexOf("accountUser");

  assert.notEqual(tokenDeclaration, -1, "accountToken must have one explicit initialization");
  assert.notEqual(userDeclaration, -1, "accountUser must have one explicit initialization");
  assert.equal(app.indexOf("let accountToken=", tokenDeclaration + 1), -1, "accountToken must not be redeclared later");
  assert.equal(app.indexOf("let accountUser=", userDeclaration + 1), -1, "accountUser must not be redeclared later");
  assert.equal(firstTokenReference, tokenDeclaration + "let ".length, "accountToken declaration must precede every startup reference");
  assert.equal(firstUserReference, userDeclaration + "let ".length, "accountUser declaration must precede every startup reference");
});
