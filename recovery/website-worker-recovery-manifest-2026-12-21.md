# Website and Cloudflare Worker recovery manifest — 2026-12-21

## Scope and safety

This manifest records the current repair-branch candidate against the preserved live Preview website capture and the currently deployed Cloudflare Worker version 112. It separates captured originals from repaired candidate files.

- Repository: `sahaysetu/sahaysetu-platform`
- Branch: `repair/conditional-batch-integrity`
- Branch HEAD at capture: `8257b4f07ac170b377355127c127b9d3383ae47e`
- PR #1: open, draft, unmerged.
- Cloudflare account: `sahaysetu` (`13c08b52728508bc993b47ad8e352d4c`)
- Worker: `sahaysetu-platform-preview`
- Deployed version: **112**
- Version ID: `02bc40a4-1852-460a-a63d-e102a9dbed55`
- Active Preview endpoint: https://sahaysetu-platform-preview.sahaysetu-recovery.workers.dev/
- D1: `sahaysetu-platform-preview-db` (`c165200b-6ce6-4465-93ba-22da0b30a0bf`)

No Worker upload/deployment, D1 write, migration, Production change, PR merge, or GitHub Actions workflow was performed for this manifest. Secret values were not retrieved.

## A. Website file-by-file manifest

Reference capture: `recovery/live-preview-reference-2026-12-21/`.
Candidate: `public/`.
Git blob SHA-1 values and sizes are taken from the current Git tree. `EXACT` means the captured reference and candidate have identical Git blob IDs.

### HTML entry pages

| Captured file | Candidate file | Ref bytes / Git blob | Candidate bytes / Git blob | Result |
|---|---|---|---|---|
| `pages/index.html` | `public/index.html` | 78,089 / `1d9711e81669a0c75405626eba1aae4da09140a3` | 77,246 / `9ee7f24c4b487cabf5cc790b8f184bd57a756135` | CHANGED |
| `pages/admin.html` | `public/admin.html` | 3,531 / `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | 3,531 / `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | EXACT |
| `pages/admin-centre.html` | `public/admin-centre.html` | 3,531 / `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | 3,531 / `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | EXACT |
| `pages/prescription.html` | `public/prescription.html` | 4,482 / `5d337a234b47cad834da20a398dc72ba4321a98f` | 4,482 / `5d337a234b47cad834da20a398dc72ba4321a98f` | EXACT |

HTML result: **3/4 exact**. The main patient page has intentional UI/workflow changes, including removal of the retired Doctor single-session schedule form and newer account/Agent flows. Preserve the captured original separately.

### JavaScript and CSS resources

| Captured file | Candidate file | Ref bytes / Git blob | Candidate bytes / Git blob | Result |
|---|---|---|---|---|
| `assets/diagnostics.js` | `public/diagnostics.js` | 789 / `3fbad2aadad800040763e85314caedfab0797ee5` | 789 / `3fbad2aadad800040763e85314caedfab0797ee5` | EXACT |
| `assets/journey-track.js` | `public/journey-track.js` | 6,219 / `8d1de1ad5c2284fad92948be58d4d9a9c4efe216` | 6,344 / `bdc6f5ceaaccb0bc0c88f131e82d7aa9e40e5dc2` | CHANGED |
| `assets/admin-login.js` | `public/admin-login.js` | 2,194 / `e49c0ef6aacf0195845f984ff0e6dd25a181693c` | 2,194 / `e49c0ef6aacf0195845f984ff0e6dd25a181693c` | EXACT |
| `assets/doctor-clinic-workspace.js` | `public/doctor-clinic-workspace.js` | 13,602 / `ffd7e896385b6ae379159e4124eb69511eaa1287` | 13,602 / `ffd7e896385b6ae379159e4124eb69511eaa1287` | EXACT |
| `assets/app.js` | `public/app.js` | 190,246 / `3656bc660d875d491bab4ed958c861fa8b283ed8` | 190,433 / `1689eae3daa8011a411cfd7d9b3300d52fc6d5e2` | CHANGED |
| `assets/telemedicine-catalogue.js` | `public/telemedicine-catalogue.js` | 3,174 / `5f458b0426448cb1041d07a56fb2b25d5af41bbe` | 3,174 / `5f458b0426448cb1041d07a56fb2b25d5af41bbe` | EXACT |
| `assets/telemedicine.js` | `public/telemedicine.js` | 27,114 / `a855c97a67849f7827c011b1d2a1b4ead00b2781` | 27,114 / `a855c97a67849f7827c011b1d2a1b4ead00b2781` | EXACT |
| `assets/booking-option-b.js` | `public/booking-option-b.js` | 8,836 / `cd80e4f14f7932610d409f186095288777126ba6` | 8,836 / `cd80e4f14f7932610d409f186095288777126ba6` | EXACT |
| `assets/consumer-booking.js` | `public/consumer-booking.js` | 21,256 / `0f80bc8a8ad15b4a4d15f26931563214bbdf06de` | 21,256 / `0f80bc8a8ad15b4a4d15f26931563214bbdf06de` | EXACT |
| `assets/doctor-workspace.js` | `public/doctor-workspace.js` | 13,939 / `c210c6ea34e9694f7fb55d23793d1a6d6c09c60c` | 13,939 / `c210c6ea34e9694f7fb55d23793d1a6d6c09c60c` | EXACT |
| `assets/doctor-role-router.js` | `public/doctor-role-router.js` | 4,555 / `1cac94380e70a48b09902d0fcdabbfa80bd89814` | 4,555 / `1cac94380e70a48b09902d0fcdabbfa80bd89814` | EXACT |
| `assets/styles.css` | `public/styles.css` | 131,415 / `892592b8071ea9e780fbd65d36d4a4000e49ba75` | 133,354 / `f9872725146b47fd97c744f1bad6183104e9545c` | CHANGED |
| `assets/profile-photo-upload.js` | `public/profile-photo-upload.js` | 4,871 / `d7a417dcd74533f9c5b32c7f97449e799a20d3ae` | 4,871 / `d7a417dcd74533f9c5b32c7f97449e799a20d3ae` | EXACT |
| `assets/admin-centre.css` | `public/admin-centre.css` | 19,200 / `dbbe618d010c2d962ccf21d4869232d87439a9be` | 19,200 / `dbbe618d010c2d962ccf21d4869232d87439a9be` | EXACT |
| `assets/admin-centre.js` | `public/admin-centre.js` | 85,006 / `7922d867b5af20293ea3ce45481a7e4ae5299d50` | 90,988 / `76d822c7fc60ab43af3a4f7fb23c915c783b4f8d` | CHANGED |
| `assets/prescription.js` | `public/prescription.js` | 6,128 / `9b0477a0ee91e50d9e11ead0cad369240293df72` | 6,128 / `9b0477a0ee91e50d9e11ead0cad369240293df72` | EXACT |

JavaScript/CSS result: **12/16 exact**. Four candidate resources differ: JourneyTrack, app, shared styles and Admin centre JS. These contain later UI/lifecycle repairs; each difference must remain traceable to a specific change and regression evidence. The captured originals remain available under the reference directory.

### Binary/static assets

- `/sahaysetu-logo.png` is referenced by the captured live HTML and returns HTTP 200 as PNG from Preview.
- The original PNG bytes are **not recovered**. Browser Rendering returned an HTML image-viewer wrapper rather than the raw PNG; no byte-preserving asset-export endpoint has yet been established.
- No replacement, screenshot, re-encoding, or fabricated logo has been committed.
- Prior scans of the inspected HTML, CSS URL references and JS string references found no additional explicit image/font file paths. Dynamically generated/API-returned assets are not ruled out.

### Website recovery totals

- HTML: 3/4 exact.
- JavaScript/CSS: 12/16 exact.
- Combined textual files: **15/20 exact**.
- Remaining textual differences: five files (main HTML plus four JS/CSS resources).
- Binary logo: outstanding.
- Original package manifest, lockfile, build scripts, bundler configuration and source maps: not recovered.
- This is a source reconciliation manifest, not browser/runtime acceptance evidence.

## B. Deployed Worker source identity and exact preservation

The Cloudflare Script Content v2 API was read again. The multipart response contained exactly two ES-module source parts. After extracting each module body, the deployed content matched the immutable recovery files in GitHub by the previously verified Git blob IDs and current extracted byte lengths.

| Module | Deployed body bytes | Preserved recovery file | Git blob SHA-1 | Current candidate source |
|---|---:|---|---|---|
| `worker.js` | 258,548 | `recovery/deployed-worker-v112/worker.js` | `ed741843c034584454c656790fa9e5ae5c07f02c` | `src/worker.js`, 280,560 bytes, blob `7a8e26ba17e4b1d5ccd52256c5009c98d423df68` |
| `clinic-availability.js` | 4,103 | `recovery/deployed-worker-v112/clinic-availability.js` | `2c5cf94cdb30be83014b41b0f805370eb3389e96` | `src/clinic-availability.js`, 5,051 bytes, blob `9d219d4b9da8d7b91a5224fd9a7b6e55686555e7` |

Cloudflare extracted-source SHA-256:
- `worker.js`: `7ac2a4d59f2c433f15c3cbbe989ebda11f4bb22493bc85513e6c4ca38cd6cf4f`
- `clinic-availability.js`: `edba705bc7b088a67680c096ecd2e347927eafd8b7314e6acdc9ea133beb0db1`

The preserved recovery files are the deployed v112 originals. The current `src/` files are later candidate code and are intentionally not expected to be byte-identical. Do not replace either set with the other. The earlier report's 258,570-byte figure was a different raw/text extraction count; the current extracted module body is 258,548 bytes and matches the preserved Git blob.

### Deployed Worker configuration inventory

Read-only Cloudflare inspection confirms:
- Main module: `worker.js`.
- Compatibility date: `2026-11-23`.
- Usage model: `standard`.
- `ASSETS` binding exists.
- `DB` binding points to the Preview D1 database ID above.
- `ADMIN_SECRET` binding exists; its value was not read.
- Static asset serving is enabled with SPA fallback; Worker-first is disabled.
- Workers.dev and versioned Preview are enabled.
- Deployed version 112 is at 100% of the current deployment.
- Worker logs/traces are disabled in the inspected settings; observability is not enabled.

The current source candidate is not yet reconciled as a deployment-ready bundle. In particular, the complete static asset bundle and a reproducible build/configuration are still outstanding.

### Worker semantic reconciliation status

- The deployed module bytes are preserved exactly.
- Literal route inventory and changed-handler comparisons have been recorded in `recovery/worker-source-reconciliation-2026-12-21.md`.
- The repair branch has more route conditions and additional lifecycle/security protections than v112.
- Do not restore v112 wholesale and do not deploy the current candidate merely to close the byte-difference.
- Every material difference still needs a route/helper-level rationale, test evidence and later Preview runtime evidence.

## C. D1 schema reconciliation checkpoint

Target database: `sahaysetu-platform-preview-db`, ID `c165200b-6ce6-4465-93ba-22da0b30a0bf`.

A fresh read-only query of live `sqlite_master` was compared against `recovery/preview-d1-schema-snapshot.sql`:

- 56 table definitions.
- 62 explicit index definitions.
- 4 trigger definitions.
- 122 schema objects total.
- Every live object name is represented in the snapshot; no snapshot-only object was found.
- All table definitions match, including declared columns, defaults, CHECK constraints and foreign-key clauses.
- All 62 index definitions match.
- All four full trigger bodies match; only a final semicolon/formatting difference was observed in the trigger snapshot comparison.
- `SELECT * FROM pragma_foreign_key_check` returned **zero rows**.
- The D1 Studio metadata confirms the same 56 application/system tables listed by the live schema inventory.

This closes the **current schema-object-to-snapshot comparison**. It does not recover original migration SQL or prove a successful full SQLite integrity_check; the D1 read-only interface denied the integrity-check PRAGMA. No writes or migrations were performed.

The prior Worker SQL audit remains a separate open item: resolve all dynamic SQL shapes, unqualified identifiers, branch-specific bind counts and the semantics of all batch chains. See `recovery/preview-d1-worker-sql-index-trigger-reconciliation-2026-12-21.md`.

## D. Recovery blockers and next gates

1. Recover the original logo bytes or obtain a byte-preserving asset export.
2. Finish semantic review of the five changed website text files; retain the captured originals.
3. Recover the original historical source repository/commit if an accessible archive exists; Cloudflare version metadata alone does not expose historical module bodies.
4. Recover original D1 migration SQL 0001–0047 from repository/archive/backup evidence. Reconstructed migrations must be labelled as reconstructed and tested offline only.
5. Finish the Worker SQL-to-schema and batch-transaction audit; the schema snapshot match does not close this.
6. Restore a reproducible native build/test path without consuming GitHub Actions minutes.
7. Only after the above acceptance gates pass, perform isolated Preview verification. Production remains untouched.

## E. Explicit non-actions

- No Preview Worker deployment or upload.
- No D1 write, migration, import, restore or data mutation.
- No Production resource access/change.
- No PR merge.
- No GitHub Actions workflow.
