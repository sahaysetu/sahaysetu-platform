# Reproducible build and verification recovery — 2026-12-21

## Scope and safety

Read-only repository inventory. No dependency installation, build execution, GitHub Actions run, Worker deployment, D1 write/migration, Production change or PR merge was performed.

## Current repository inventory

Repository: `sahaysetu/sahaysetu-platform`
Branch: `repair/conditional-batch-integrity`
Checkpoint when this assessment was created: current branch HEAD recorded by the GitHub tree inspection.

The repository tree contains 63 paths. Relevant exact findings:
- Root files: `README.md`, `package.json`, `wrangler.jsonc`.
- Worker modules: `src/worker.js`, `src/clinic-availability.js`.
- Static frontend: 20 files under `public/` (HTML, CSS and JavaScript).
- Regression test: `tests/admin-security-financial-regression.test.mjs`.
- No `.github/workflows/` files.
- No `migrations/` directory or migration SQL files.
- No `package-lock.json`, `npm-shrinkwrap.json`, `pnpm-lock.yaml` or `yarn.lock`.
- No Vite, Webpack, Rollup, esbuild, TypeScript, ESLint, Prettier, Makefile or Docker build configuration was found in the repository tree.

## Current package manifest

The committed `package.json` is a minimal reconstructed manifest:
- `check:worker`: `node --check` for both Worker modules.
- `check:frontend`: syntax checks for `public/*.js`.
- `check`: runs both syntax-check scripts.
- `test`: `node --test tests/*.test.mjs`.
- `verify`: `npm run check && npm test`.

It declares no dependencies. It is not the original package manifest. No original package manager or exact Node/Wrangler version is recovered. The shell loop in `check:frontend` also assumes a POSIX-like shell.

## Current Wrangler configuration

The committed `wrangler.jsonc` is a reconstructed Preview candidate:
- Worker name: `sahaysetu-platform-preview`.
- Main entry: `src/worker.js`.
- Compatibility date: `2026-11-23`.
- Static assets directory: `./public`, binding `ASSETS`, SPA fallback.
- D1 binding: `DB`, database `sahaysetu-platform-preview-db`, ID `c165200b-6ce6-4465-93ba-22da0b30a0bf`.

This matches observed Preview identity/settings at the configuration level, but it is not the original Wrangler file or proven build/deployment pipeline. It must not be used to deploy during recovery.

## Worker module dependency observations

The preserved deployed version 112 Worker source and current candidate Worker source use the local `clinic-availability.js` module import. No third-party package dependency has yet been identified in the two recovered Worker modules. This observation does not prove the original build did not use a bundler or other deployment tooling.

## Verification evidence and limitations

- Static in-memory harness previously executed 51/51 test callbacks successfully. This is not native Node test-runner execution.
- JavaScript syntax parsing previously passed for 17/17 checked files.
- Prepared-statement placeholder/bind scan previously checked 473 directly bound statements with zero count mismatches.
- Native `npm run verify`, `npm run check`, and `npm test` have not been executed.
- No local Node/npm/Wrangler shell checkout is currently available through the connected GitHub/Cloudflare operations.
- No GitHub Actions workflow exists in the current repository tree, and no Actions run was started. This preserves the zero-Actions-minutes constraint.
- No clean install, build artifact, deployment package comparison, or reproducibility test has passed.

## Classification

| Item | Status | Reason |
|---|---|---|
| Worker source modules | Recovered | Live version 112 modules preserved separately and verified exact |
| Static text source | Substantially recovered | Live full-content comparison still pending |
| Package manifest | Reconstructed | Original unavailable |
| Lockfile | Missing | No dependency lockfile in repository |
| Wrangler config | Reconstructed | Runtime bindings/settings observed, original config unavailable |
| Build toolchain | Missing/unverified | No original build scripts or tool config |
| Migration scripts | Missing | No migrations directory |
| Automated tests | Present, not natively run | Static harness is not Node test runner |
| CI workflow | Missing | No workflow files; no Actions minutes used |
| Reproducible build | Not verified | No clean install/build artifact test |

## Recommended no-cost restoration path

After source and asset reconciliation is complete:
1. Decide whether the final candidate truly needs a bundler. If it remains native Worker modules plus static assets and has no external dependencies, prefer a minimal dependency-free source layout.
2. Pin an exact supported Node.js version in a version file/documented toolchain policy.
3. Pin the exact Wrangler CLI version if a CLI deployment is needed; do not rely on an unpinned global CLI.
4. Generate and commit a lockfile only if dependencies are introduced. Do not invent original dependency versions.
5. Add a local verification script that performs syntax checks, native tests, migration-file inventory/checksum checks, and a clean packaging check.
6. Keep deployment as a separate, manually approved step. Do not add an auto-deploy workflow or consume GitHub Actions minutes.
7. Verify the produced Worker modules and static assets against the intended reconciled source before any Preview deployment is considered.

## Decision

The current reconstructed package/config are useful starting points, but the build is **not reproducible or natively verified yet**. Do not claim otherwise and do not deploy from this configuration during recovery.
