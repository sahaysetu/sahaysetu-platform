# Live Preview frontend reference capture — 2026-12-21

## Provenance
- Origin: https://sahaysetu-platform-preview.sahaysetu-recovery.workers.dev/
- Account: sahaysetu
- Worker: sahaysetu-platform-preview
- Capture date: 2026-12-21
- Retrieval: Cloudflare Browser Rendering content endpoint using direct path navigation. HTTP status and response MIME metadata were recorded. JavaScript/CSS text responses were unwrapped from the browser's plain-text `<pre>` representation and HTML entities decoded before storage.
- Scope: four HTML entry pages and all 16 JavaScript/CSS resources in the captured inventory.
- All 20 paths returned HTTP 200.
- This is a preserved reference snapshot. It does not overwrite `public/` or `src/`.

## Current exact Git blob comparison (corrected 2026-12-22)

The table compares each preserved capture with its current `public/` candidate on `main`. A matching Git blob SHA-1 means byte-for-byte identical Git content. This corrected inventory supersedes the original 9/20 summary below in the earlier capture report.

| Captured reference | Current candidate | Reference blob | Candidate blob | Result |
|---|---|---|---|---|
| `pages/index.html` | `public/index.html` | `1d9711e81669a0c75405626eba1aae4da09140a3` | `9ee7f24c4b487cabf5cc790b8f184bd57a756135` | **DIFFERENT** |
| `pages/admin.html` | `public/admin.html` | `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | IDENTICAL |
| `pages/admin-centre.html` | `public/admin-centre.html` | `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | IDENTICAL |
| `pages/prescription.html` | `public/prescription.html` | `5d337a234b47cad834da20a398dc72ba4321a98f` | `5d337a234b47cad834da20a398dc72ba4321a98f` | IDENTICAL |
| `assets/diagnostics.js` | `public/diagnostics.js` | `3fbad2aadad800040763e85314caedfab0797ee5` | `3fbad2aadad800040763e85314caedfab0797ee5` | IDENTICAL |
| `assets/journey-track.js` | `public/journey-track.js` | `8d1de1ad5c2284fad92948be58d4d9a9c4efe216` | `bdc6f5ceaaccb0bc0c88f131e82d7aa9e40e5dc2` | **DIFFERENT** |
| `assets/admin-login.js` | `public/admin-login.js` | `e49c0ef6aacf0195845f984ff0e6dd25a181693c` | `e49c0ef6aacf0195845f984ff0e6dd25a181693c` | IDENTICAL |
| `assets/doctor-clinic-workspace.js` | `public/doctor-clinic-workspace.js` | `ffd7e896385b6ae379159e4124eb69511eaa1287` | `ffd7e896385b6ae379159e4124eb69511eaa1287` | IDENTICAL |
| `assets/app.js` | `public/app.js` | `3656bc660d875d491bab4ed958c861fa8b283ed8` | `1689eae3daa8011a411cfd7d9b3300d52fc6d5e2` | **DIFFERENT** |
| `assets/telemedicine-catalogue.js` | `public/telemedicine-catalogue.js` | `5f458b0426448cb1041d07a56fb2b25d5af41bbe` | `5f458b0426448cb1041d07a56fb2b25d5af41bbe` | IDENTICAL |
| `assets/telemedicine.js` | `public/telemedicine.js` | `a855c97a67849f7827c011b1d2a1b4ead00b2781` | `a855c97a67849f7827c011b1d2a1b4ead00b2781` | IDENTICAL |
| `assets/booking-option-b.js` | `public/booking-option-b.js` | `cd80e4f14f7932610d409f186095288777126ba6` | `cd80e4f14f7932610d409f186095288777126ba6` | IDENTICAL |
| `assets/consumer-booking.js` | `public/consumer-booking.js` | `0f80bc8a8ad15b4a4d15f26931563214bbdf06de` | `0f80bc8a8ad15b4a4d15f26931563214bbdf06de` | IDENTICAL |
| `assets/doctor-workspace.js` | `public/doctor-workspace.js` | `c210c6ea34e9694f7fb55d23793d1a6d6c09c60c` | `c210c6ea34e9694f7fb55d23793d1a6d6c09c60c` | IDENTICAL |
| `assets/doctor-role-router.js` | `public/doctor-role-router.js` | `1cac94380e70a48b09902d0fcdabbfa80bd89814` | `1cac94380e70a48b09902d0fcdabbfa80bd89814` | IDENTICAL |
| `assets/styles.css` | `public/styles.css` | `892592b8071ea9e780fbd65d36d4a4000e49ba75` | `f9872725146b47fd97c744f1bad6183104e9545c` | **DIFFERENT** |
| `assets/profile-photo-upload.js` | `public/profile-photo-upload.js` | `d7a417dcd74533f9c5b32c7f97449e799a20d3ae` | `d7a417dcd74533f9c5b32c7f97449e799a20d3ae` | IDENTICAL |
| `assets/admin-centre.js` | `public/admin-centre.js` | `7922d867b5af20293ea3ce45481a7e4ae5299d50` | `76d822c7fc60ab43af3a4f7fb23c915c783b4f8d` | **DIFFERENT** |
| `assets/admin-centre.css` | `public/admin-centre.css` | `dbbe618d010c2d962ccf21d4869232d87439a9be` | `dbbe618d010c2d962ccf21d4869232d87439a9be` | IDENTICAL |
| `assets/prescription.js` | `public/prescription.js` | `9b0477a0ee91e50d9e11ead0cad369240293df72` | `9b0477a0ee91e50d9e11ead0cad369240293df72` | IDENTICAL |

## Corrected summary

- HTML pages: **3/4 identical; 1 different**.
- JavaScript/CSS resources: **12/16 identical; 4 different**.
- Combined: **15/20 identical; 5 different**.
- Missing linked candidate files: **0**. All script and stylesheet references in the four current candidate HTML pages resolve to files in `public/`.
- The original captured files remain preserved under this directory. Candidate files were not overwritten.

## Five differences requiring runtime acceptance

1. **Homepage — `pages/index.html` → `public/index.html`:** the current candidate differs in homepage and Collection Agent portal markup. The candidate presents the newer Agent workspace sign-in experience. Confirm patient discovery, account entry, doctor/test navigation, Agent login and recovery flows in browser runtime.
2. **Admin centre — `assets/admin-centre.js` → `public/admin-centre.js`:** the base cash analytics and reconciliation view already exists in the captured reference; the candidate adds the duplicate-receipt anomaly count, OPD session edit/deactivation controls, and clinic-closure / Doctor-exception edit/remove controls. Confirm Admin and Staff Admin action visibility, role boundaries, appointment-conflict handling, financial figures and API response handling.
3. **Shared app — `assets/app.js` → `public/app.js`:** the candidate adds server-side session logout when a non-Agent staff account is entered in the Collection Agent sign-in form. It also removes the retired single-session Admin availability writer from the homepage path. The read-only `GET /api/v1/admin/availability` listing remains in `app.js`; Admin schedule mutations are handled by the revision-checked V2 Control Centre. Confirm role-mismatch cleanup and V2 availability reads/writes for Admin and Doctor.
4. **Collection journey — `assets/journey-track.js` → `public/journey-track.js`:** the candidate recognises `agent_assignment_rejected` and presents an awaiting-reassignment state. Confirm the API status mapping and subsequent reassignment lifecycle.
5. **Main stylesheet — `assets/styles.css` → `public/styles.css`:** the candidate adds responsive Collection Agent sign-in and forgot-password layout. Confirm the Agent portal at tablet/mobile widths and ensure it does not regress patient, Doctor or Admin layouts.

Source-level regression coverage for the five changed areas is now in `tests/live-preview-frontend-reconciliation.test.mjs`; Collection Agent application and approval gating also have coverage in `tests/admin-clinic-agent-lifecycle-regression.test.mjs`. Static in-memory source assertions passed 6/6 for the six-case reconciliation matrix, but the Node test runner and browser acceptance have not been executed. These are documented semantic differences, not a declaration that runtime acceptance has passed. Do not replace the candidate files with the older capture merely to make hashes match.

## Binary logo

- `public/sahaysetu-logo.png` is present.
- Size: 332,161 bytes; valid PNG; dimensions 1536 × 1024.
- Git blob: `8ed847b68ed8215453636bddcac7a4d1e0d25f3d`.
- The previously captured Preview response ETag begins `8ed847b68ed8215453636bddcac7a4d1`.

## Safety and verification boundary

This file is a source-capture and hash-comparison record. It does not establish runtime acceptance. The 2026-12-22 Worker/website reconciliation report is the current execution-status record. No Production change, D1 write or migration is implied by this inventory.
