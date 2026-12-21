# Recovered project build and verification inventory

## Verified repository contents (main)

- `src/worker.js`
- `src/clinic-availability.js`
- `README.md`
- `recovery/backend-route-asset-inventory.md`
- `recovery/preview-d1-migration-ledger.md`
- `recovery/preview-d1-schema-snapshot.sql`
- `recovery/preview-runtime-config.md`

## Build/runtime facts recovered from Cloudflare

- Worker script: `sahaysetu-platform-preview`
- Entry module: `worker.js`
- Imported module: `clinic-availability.js`
- Compatibility date: `2026-11-23`
- Usage model: `standard`
- Static asset binding: `ASSETS`
- D1 binding: `DB` (Preview database only)
- Asset not-found handling: SPA fallback
- Direct asset serving: enabled
- Base path: `/`
- Version 112 asset runtime did not expose a static-routing map in its metadata.
- Worker code delegates unmatched requests to `env.ASSETS.fetch(req)`.

## Not recovered; do not invent

- Original `package.json`, lockfile, npm scripts or dependency versions.
- Original build tool and bundler configuration.
- Original source frontend files and static asset manifest.
- Original migration SQL files.
- Original test suite, fixtures and CI configuration.

## Verification status

No project build, type check, migration test, API test or role-based workflow test has been run from this repository. The current repository does not yet contain the required package manifest, test suite, frontend asset tree or migration directory. Creating placeholder tests or a guessed package manifest would create false confidence and is intentionally avoided.

## Next recovery gates

1. Obtain the publicly served Preview HTML and follow its exact asset URLs.
2. Save every successfully retrieved asset at its original path; log inaccessible paths separately.
3. Compare discovered frontend API calls and role entry points against the recovered Worker.
4. Recover or reconstruct a reproducible build configuration from the actual frontend files.
5. Reconcile each applied migration with the schema snapshot and D1 metadata before creating any migration files.
6. Run the complete test/build suite only after the source tree and test harness are present.

This inventory is evidence tracking only. It does not authorize deployment, D1 writes, migrations, or Production changes.
