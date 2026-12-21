# SAHAYSETU Platform — Recovery Repository

This private repository is the recovery workspace for the deployed SAHAYSETU Cloudflare Preview Worker.

## Recovery checkpoint

Recovered directly from the deployed Cloudflare Worker `sahaysetu-platform-preview`:

- `src/worker.js` — deployed Worker entry module.
- `src/clinic-availability.js` — imported availability module.

These files were fetched back from GitHub after upload to verify that the contents were committed.

## Important: recovery is incomplete

The following have not yet been recovered or reconstructed:

- Static asset files served through the Worker's `ASSETS` binding.
- Original project structure, package manifest, build scripts and development configuration.
- Original migration SQL files and any other source files not present in the deployed Worker bundle.
- A safe, reproducible deployment configuration.

Do not treat this repository as deployable yet.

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

Run `npm run verify` only in a Node environment after reviewing the recovered source. The repository is still incomplete: original migrations and binary static assets (including the original logo) remain outstanding. No deployment or D1 migration has been performed.
