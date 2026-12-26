# Verified Cloudflare Preview runtime configuration

This file contains non-secret settings observed from the deployed Worker. It is an inventory, not a deployment-ready Wrangler configuration.

- Worker: `sahaysetu-platform-preview`
- Compatibility date: `2026-11-23`
- Usage model: `standard`
- Main module: `worker.js`
- Assets binding: `ASSETS`
- D1 binding: `DB`
- D1 database name: `sahaysetu-platform-preview-db`
- D1 database ID: `c165200b-6ce6-4465-93ba-22da0b30a0bf`
- Secret binding name: `ADMIN_SECRET` (value intentionally not retrieved or stored)
- Asset runtime: SPA fallback enabled; direct asset serving enabled; base path `/`; worker-first disabled.
- Compatibility flags: none observed.
- Last inspected deployed version: `02bc40a4-1852-460a-a63d-e102a9dbed55` (version number 112).

## Missing before deployment can be considered

- Exact static asset manifest and files.
- Original package manifest and build scripts.
- Complete migration SQL history.
- Reproducible configuration with the existing Preview binding mapped safely.
- Validation against the deployed source and Preview runtime.

Do not use this file to deploy or overwrite the current Worker. The secret value is intentionally excluded.
