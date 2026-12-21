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
