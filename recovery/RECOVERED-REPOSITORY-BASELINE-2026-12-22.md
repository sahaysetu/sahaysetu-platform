# SAHAYSETU recovered repository baseline — 2026-12-22

## Purpose

This is the current read-only recovery baseline for continued website development. It records what is verified, what is only reconstructed, and the boundaries for connecting the repository to the existing Cloudflare Preview environment.

## Repository and Cloudflare connection

- GitHub repository: `sahaysetu/sahaysetu-platform`
- Working branch: `main`
- Baseline commit at report creation: `17527df3bc4ac5950066dfc9460403459a663454`
- Cloudflare account: `sahaysetu` (`13c08b52728508bc993b47ad8e352d4c`)
- Existing Worker: `sahaysetu-platform-preview`
- Active deployed Worker version observed: **112**
- Version ID: `02bc40a4-1852-460a-a63d-e102a9dbed55`
- Preview D1 binding: `DB` → `c165200b-6ce6-4465-93ba-22da0b30a0bf`
- Worker bindings observed: `ADMIN_SECRET` (value not read), `ASSETS`, and `DB`.
- Cloudflare Builds configuration points to this GitHub repository and `main`. Automatic builds are currently **disabled**; Preview builds are enabled in configuration.
- The configured Preview command is `npx wrangler preview`; production command is `npx wrangler deploy`. These settings have not been executed or changed in this checkpoint.

## Recovery baseline — verified facts

### Worker source

The exact deployed version 112 module bodies are preserved in:
- `recovery/deployed-worker-v112/worker.js`
- `recovery/deployed-worker-v112/clinic-availability.js`

The candidate modules are:
- `src/worker.js`
- `src/clinic-availability.js`

Current Git blob IDs and byte lengths:
| Module | Deployed v112 | Candidate on main |
|---|---|---|
| `worker.js` | 258,548 bytes; `ed741843c034584454c656790fa9e5ae5c07f02c` | 281,920 bytes; `29f6eb9bb152749ad1a086a5d93cb9afd2bbb282` |
| `clinic-availability.js` | 4,103 bytes; `2c5cf94cdb30be83014b41b0f805370eb3389e96` | 5,051 bytes; `9d219d4b9da8d7b91a5224fd9a7b6e55686555e7` |

A route-condition inventory found 112 conditions in the preserved v112 Worker and 120 in the candidate. All 112 baseline conditions remain present. Seven candidate-only route conditions are:
- `POST /api/v1/account/provider/config`
- `PATCH /api/v1/admin/clinic-sessions`
- `POST /api/v1/admin/clinic-sessions/deactivate`
- `POST /api/v1/admin/clinic-closures/update`
- `POST /api/v1/admin/clinic-closures/deactivate`
- `POST /api/v1/admin/doctor-exceptions/update`
- `POST /api/v1/admin/doctor-exceptions/deactivate`

These differences are not automatically defects or automatically accepted changes. Preserve both the deployed originals and candidate source. Review each changed route/helper and its caller before any deployment.

### Website source and assets

The repository contains four public HTML pages, the linked JavaScript/CSS resources, and `public/sahaysetu-logo.png`. The captured Preview reference is preserved under `recovery/live-preview-reference-2026-12-21/`.

Exact Git-blob comparison of the 20 captured text resources:
- 15/20 match the current candidate byte-for-byte.
- Five differ: `index.html`, `admin-centre.js`, `app.js`, `journey-track.js`, and `styles.css`.
- All local script and stylesheet references in the inspected candidate entry pages resolve to files in `public/`.
- The logo file exists in the repository; its recorded Git blob matches the previously observed Preview ETag prefix.

The five differences have documented semantic explanations in `recovery/worker-website-reconciliation-2026-12-22.md`. They must be retained as candidate changes unless source and runtime evidence demonstrates a defect. Do not overwrite them merely to force hash equality with the older capture.

### D1 and migrations

- Preview D1 ID: `c165200b-6ce6-4465-93ba-22da0b30a0bf`.
- A committed schema snapshot and reconciliation reports cover 56 tables, 62 explicit indexes, and four triggers.
- Original historical migration SQL bodies 0001–0047 are not recovered. A migration ledger and schema snapshot are not substitutes for those original SQL files.
- Do not fabricate original migrations, apply migrations, import data, or write to Preview D1 during source recovery.

### Build and verification

- `package.json` and `wrangler.jsonc` are reconstructed candidates, not recovered original build configuration.
- No original lockfile or build pipeline has been authenticated.
- Native full-suite verification and browser-based role acceptance remain distinct gates. Source assertions and SQL `EXPLAIN` checks must not be reported as runtime acceptance.
- Do not use GitHub Actions for routine checks; use local/native no-cost verification where available.

## Safe operating rules

1. Treat the preserved deployed Worker and live website captures as immutable references.
2. Make source changes only in the connected GitHub repository on `main`, with focused commits and explicit evidence.
3. Do not create branches or pull requests, or merge anything, without separate user permission.
4. Keep Cloudflare automatic builds disabled until the build command, Preview command, asset upload behaviour, bindings and deployment target are verified.
5. A Preview deployment is a separate action and must not happen without explicit user approval.
6. Never deploy to Production or change Production settings.
7. Never write to or migrate the existing Preview D1 as part of source reconciliation.
8. Do not expose, retrieve, replace or commit secret values.

## Next work

1. Finish a focused semantic diff of the Worker candidate against preserved v112, classifying each change as required feature, security/data-integrity repair, compatibility change, or unexplained difference.
2. Resolve the five website differences with source evidence and preserve current candidate behaviour where it is intentional.
3. Verify the complete static asset and Worker packaging path without invoking Cloudflare deployment.
4. Establish a local verification command that separates syntax checks, focused regression tests, SQL preparation checks, and browser/runtime acceptance.
5. Only after those gates are documented and the user approves, deploy a candidate to the existing Preview Worker and verify it against the unchanged Preview D1.

## Non-actions in this checkpoint

No Worker upload or deployment, no Preview or Production setting change, no D1 write or migration, no GitHub Actions run, no branch creation, and no pull request creation.
