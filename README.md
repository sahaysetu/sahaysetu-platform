# SAHAYSETU Platform — Recovery Repository

This private repository is the recovery workspace for the deployed SAHAYSETU Cloudflare Preview Worker.

## Recovery checkpoint

Recovered directly from the deployed Cloudflare Worker `sahaysetu-platform-preview`:

- `src/worker.js` — deployed Worker entry module.
- `src/clinic-availability.js` — imported availability module.

These files were fetched back from GitHub after upload to verify that the contents were committed.

## Important: recovery is incomplete

The current repository contains the recovered public HTML pages, linked JavaScript/CSS resources, and the logo file, alongside preserved captures of the live Preview website and exact deployed Worker v112 modules. Five captured website text files intentionally differ from the current candidate and are documented for semantic/runtime acceptance.

Still outstanding:
- Original historical migration SQL bodies 0001–0047.
- Authenticated original package manifest, lockfile, build scripts and development configuration.
- Complete semantic reconciliation of the candidate Worker against the preserved deployed v112 modules.
- A verified, reproducible Preview packaging/deployment path.
- Browser/runtime acceptance of the changed website flows.

See `recovery/RECOVERED-REPOSITORY-BASELINE-2026-12-22.md` for the current verified baseline. Do not deploy merely because the files are present.

## Cloudflare Preview protection

The recovered Worker currently uses:

- Worker name: `sahaysetu-platform-preview`
- D1 binding: `DB`
- Static assets binding: `ASSETS`
- Secret binding name: `ADMIN_SECRET` (secret value is deliberately not stored here)
- Compatibility date: `2026-11-23`

The existing Worker and D1 database were not modified during this recovery checkpoint. Do not deploy this repository until the complete asset set, configuration, migrations and verification steps have been recovered and reviewed.

## Source provenance

The deployed Worker metadata identified the source as a Preview candidate associated with the previous repository `sahaysetu2/sahaysetu-platform`, PR #236. This is provenance information, not proof that the previous repository is fully recoverable from the deployed bundle.


## Reconstructed local checks (not yet executed)

A minimal `package.json` and `wrangler.jsonc` have been reconstructed from the recovered JavaScript source and observed Preview runtime metadata. They are recovery candidates, not recovered original files. The package manifest adds Node syntax-check and built-in test-runner scripts without third-party dependencies. The Wrangler configuration targets the Preview Worker name and observed Preview D1 binding; it is not permission to deploy.

Run `npm run verify` only in a Node environment after reviewing the recovered source. The repository remains a recovery candidate rather than a verified deployment package. Original migration SQL and the original build toolchain remain outstanding; the logo file and captured frontend text assets are present. No deployment or D1 migration has been performed.
