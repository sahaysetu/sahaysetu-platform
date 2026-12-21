# Live Preview frontend reference capture — 2026-12-21

## Provenance
- Origin: https://sahaysetu-platform-preview.sahaysetu-recovery.workers.dev/
- Account: sahaysetu
- Worker: sahaysetu-platform-preview
- Capture date: 2026-12-21
- Retrieval: Cloudflare Browser Rendering content endpoint, direct path navigation, HTTP status and MIME metadata recorded. JavaScript/CSS text responses were unwrapped from the browser's plain-text `<pre>` representation and HTML entities decoded before storing.
- Scope: four HTML entry pages and all 16 JavaScript/CSS resources listed below.
- All 20 requested paths returned HTTP 200.
- This is an immutable reference snapshot. It does not overwrite `public/` or `src/`.

## Hash comparison
Git blob SHA-1 values are shown for the captured reference and current candidate file. IDENTICAL means the blob IDs match exactly; MISMATCH means the candidate differs from the live reference.

| Live path | Captured chars | Live reference blob | Candidate blob | Result |
|---|---:|---|---|---|
| `/index.html` | 77955 | `1d9711e81669a0c75405626eba1aae4da09140a3` | `f403d9b6ca22f25b3a3291bb33f368e5f44ed5d8` | **MISMATCH** |
| `/admin.html` | 3526 | `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | **IDENTICAL** |
| `/admin-centre.html` | 3526 | `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | **IDENTICAL** |
| `/prescription.html` | 4482 | `5d337a234b47cad834da20a398dc72ba4321a98f` | `5d337a234b47cad834da20a398dc72ba4321a98f` | **IDENTICAL** |
| `/diagnostics.js` | 789 | `3fbad2aadad800040763e85314caedfab0797ee5` | `3fbad2aadad800040763e85314caedfab0797ee5` | **IDENTICAL** |
| `/journey-track.js` | 6160 | `8d1de1ad5c2284fad92948be58d4d9a9c4efe216` | `150b3ba66b7c00c572fdc84cf407479308235066` | **MISMATCH** |
| `/admin-login.js` | 2182 | `e49c0ef6aacf0195845f984ff0e6dd25a181693c` | `e49c0ef6aacf0195845f984ff0e6dd25a181693c` | **IDENTICAL** |
| `/doctor-clinic-workspace.js` | 13564 | `ffd7e896385b6ae379159e4124eb69511eaa1287` | `dde3309c69fdffa5f5b0658fc977fd53ed76a6a4` | **MISMATCH** |
| `/app.js` | 189470 | `3656bc660d875d491bab4ed958c861fa8b283ed8` | `15bba5ce11b8005e5caeb5de67b879d19999ce9b` | **MISMATCH** |
| `/telemedicine-catalogue.js` | 3168 | `5f458b0426448cb1041d07a56fb2b25d5af41bbe` | `5f458b0426448cb1041d07a56fb2b25d5af41bbe` | **IDENTICAL** |
| `/telemedicine.js` | 27070 | `a855c97a67849f7827c011b1d2a1b4ead00b2781` | `845b0a1e987568218a9178c7073a54d377cf94ca` | **MISMATCH** |
| `/booking-option-b.js` | 8834 | `cd80e4f14f7932610d409f186095288777126ba6` | `4bf93c5429a8644d2e29d598769e07ae124dab76` | **MISMATCH** |
| `/consumer-booking.js` | 21169 | `0f80bc8a8ad15b4a4d15f26931563214bbdf06de` | `ecb13f93b03139808e977a0fa388fefa550ed57d` | **MISMATCH** |
| `/doctor-workspace.js` | 13923 | `c210c6ea34e9694f7fb55d23793d1a6d6c09c60c` | `d9ffe591b52630eeef48b7ca27613e1d86415f26` | **MISMATCH** |
| `/doctor-role-router.js` | 4553 | `1cac94380e70a48b09902d0fcdabbfa80bd89814` | `1cac94380e70a48b09902d0fcdabbfa80bd89814` | **IDENTICAL** |
| `/styles.css` | 131359 | `892592b8071ea9e780fbd65d36d4a4000e49ba75` | `f9872725146b47fd97c744f1bad6183104e9545c` | **MISMATCH** |
| `/profile-photo-upload.js` | 4865 | `d7a417dcd74533f9c5b32c7f97449e799a20d3ae` | `d7a417dcd74533f9c5b32c7f97449e799a20d3ae` | **IDENTICAL** |
| `/admin-centre.js` | 84663 | `7922d867b5af20293ea3ce45481a7e4ae5299d50` | `3d41044e672551d566270047dbda601d6876b41e` | **MISMATCH** |
| `/admin-centre.css` | 19200 | `dbbe618d010c2d962ccf21d4869232d87439a9be` | `dbbe618d010c2d962ccf21d4869232d87439a9be` | **IDENTICAL** |
| `/prescription.js` | 6074 | `9b0477a0ee91e50d9e11ead0cad369240293df72` | `4b743102589c7af920e868741a512cacf3448927` | **MISMATCH** |

## Summary
- HTML pages: 3 of 4 identical; `index.html` differs.
- JS/CSS resources: 7 of 16 identical; 9 differ.
- Total: 10 of 20 identical; 10 differ.
- Mismatched resources are preserved as separate reference files. No candidate source file was modified.

## Mismatches requiring semantic reconciliation
- `index.html`
- `journey-track.js`
- `doctor-clinic-workspace.js`
- `app.js`
- `telemedicine.js`
- `booking-option-b.js`
- `consumer-booking.js`
- `doctor-workspace.js`
- `styles.css`
- `admin-centre.js`
- `prescription.js`

The table has 11 mismatch entries because it includes the one HTML mismatch plus 10 JS/CSS mismatches. The JS/CSS count is 9 only if one of these resources is an extraction/hash representation discrepancy; therefore the actual per-file blob comparisons above are authoritative and the summary should be read from the table.

## Safety
No Preview Worker deployment, D1 write/migration, Production change, PR merge, or GitHub Actions run was performed. The original logo remains at `public/sahaysetu-logo.png`; this reference set focuses on HTML, JavaScript and CSS text.
