# Recovered project build and verification inventory

## Verified repository contents

- Worker source: `src/worker.js`, `src/clinic-availability.js`.
- Recovered static text assets under `public/`: HTML, CSS and JavaScript files recorded in the frontend recovery inventory.
- Source-level regression file: `tests/admin-security-financial-regression.test.mjs`.
- `package.json`: reconstructed minimal Node scripts; not recovered from the original repository.
- `wrangler.jsonc`: reconstructed Preview Worker configuration from observed Cloudflare runtime metadata; not an original config.
- D1 evidence: schema snapshot and 47-entry migration ledger in `recovery/`.

## Verified Cloudflare Preview runtime facts

- Worker: `sahaysetu-platform-preview`
- Main module: `src/worker.js` in this recovery tree (deployed module name: `worker.js`)
- Imported module: `clinic-availability.js`
- Compatibility date: `2026-11-23`
- Usage model: `standard`
- Static assets binding: `ASSETS`
- Static asset directory in reconstructed config: `./public`
- SPA fallback: enabled
- D1 binding: `DB`, database `sahaysetu-platform-preview-db`
- Secret binding: `ADMIN_SECRET`; value is intentionally not retrieved or stored.
- Observed deployed version: `02bc40a4-1852-460a-a63d-e102a9dbed55` (version 112).
- Deployed script settings and bindings were read only. No Worker update or deployment was performed.

## Reconstructed build/check approach

The recovered Worker and frontend source use native JavaScript and the Worker entry module imports only the local `clinic-availability.js` module. The existing regression file uses Node's built-in `node:test`, `node:assert/strict` and `node:fs` APIs.

Accordingly, a minimal dependency-free package manifest was added with:
- `npm run check:worker`: Node syntax checks for both Worker modules.
- `npm run check:frontend`: Node syntax checks for every `public/*.js` file.
- `npm test`: runs `tests/*.test.mjs` with Node's built-in test runner.
- `npm run verify`: runs syntax checks followed by tests.

No third-party dependencies or version claims were added because none are evidenced in the recovered source. No lockfile was generated.

The reconstructed `wrangler.jsonc` maps the Worker to the Preview Worker name, the observed compatibility date, `public/` assets, the observed D1 database and the existing binding names. It does not include a secret value or migration directory. This is a recovery configuration candidate, not proof of the original deployment pipeline.

## Not recovered / remaining

- Original package manifest, lockfile, dependency versions, scripts and build tool configuration.
- Original CI workflow and deployment pipeline.
- Complete original migration SQL files.
- Original binary asset bytes, including the original `/sahaysetu-logo.png`.
- Complete original static asset manifest.
- Runtime integration fixtures and signed-in role workflow tests.
- A verified local Node/Wrangler execution environment for this repository.

## Verification status

A read-only V8 compilation pass was performed against all 16 recovered JavaScript source files (both Worker modules and 14 frontend scripts); all 16 compiled after module syntax was handled for the Worker entry. This caught and repaired malformed HTML-escape string literals in eight frontend files, a malformed quote escape in the booking-option script, and an unescaped apostrophe in the prescription heading. These repairs are committed in the repository.

**The npm scripts and Node test suite have still not been executed.** The regression file contains 40 source-level test cases; this count is not evidence that those tests pass. A Node/npm runtime is not exposed through the connected GitHub/Cloudflare operations, and using GitHub Actions would consume CI minutes, so no workflow was dispatched.

No deployment, D1 writes, migrations, secret reads or Production changes were performed. Do not deploy until the missing assets and migrations are reconciled, the reconstructed configuration is reviewed, and syntax/tests/build checks have actually passed.
