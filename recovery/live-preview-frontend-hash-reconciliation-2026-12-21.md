# Live Preview frontend hash reconciliation — 2026-12-21

## Capture provenance

All four page bodies and their linked local JavaScript/CSS resources were fetched from the live Preview origin using Cloudflare Browser Rendering, with cache disabled for the resource fetches. The capture was read-only.

Origin: `https://sahaysetu-platform-preview.sahaysetu-recovery.workers.dev/`

## Entry-page comparison

| Live path | HTTP | Live bytes | Live SHA-256 | Candidate file | Candidate chars | Candidate Git blob | Result |
|---|---:|---:|---|---|---:|---|---|
| `/` | 200 | 78,074 | `de9823d19654ba81c9c2208df21b2105aacdd365097e2185b7a97418ea6f7d85` | `public/index.html` | 78,330 | `f403d9b6ca22f25b3a3291bb33f368e5f44ed5d8` | MISMATCH |
| `/admin.html` | 200 | 364 | `5ce5f7c136db4fdfa613d7295a4d19dc6f1cc93e53c92d9397c253a5b3f637b8` | `public/admin.html` | 3,526 | `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | MISMATCH |
| `/admin-centre.html` | 200 | 3,504 | `c830eb7987610fcd1d2c83bf6dbf6c99519e27da76bc3b08b4b85f6600f86fa3` | `public/admin-centre.html` | 3,526 | `4fea759f5d7b0d1985f3e45702cb95a2aeb883fa` | MISMATCH |
| `/prescription.html` | 200 | 4,465 | `451d2a00e6642271e3b726e2b4f655e30f87060fb4aa7c15e145f73440719969` | `public/prescription.html` | 4,482 | `5d337a234b47cad834da20a398dc72ba4321a98f` | MISMATCH |

**Important Admin finding:** the live `/admin.html` is a 364-byte page, while the candidate `public/admin.html` is the same 3,526-character file as `public/admin-centre.html`. The live control centre is `/admin-centre.html`; do not overwrite it with the tiny `/admin.html` stub or vice versa without a route/redirect review.

## Linked resource comparison

The live pages reference 16 unique JavaScript/CSS resources. Live Git blob hashes below are computed from exact response bytes using Git's `blob <length>\0<body>` convention. Candidate hashes are the Git blob IDs returned by GitHub for the current repair branch.

| Resource | Live bytes | Live Git blob SHA-1 | Candidate Git blob SHA-1 | Result |
|---|---:|---|---|---|
| `diagnostics.js` | 789 | `3fbad2aadad800040763e85314caedfab0797ee5` | `3fbad2aadad800040763e85314caedfab0797ee5` | IDENTICAL |
| `journey-track.js` | 6,160 | `b28aace4005a86681ccafa9f4518b21b60ac450d` | `150b3ba66b7c00c572fdc84cf407479308235066` | MISMATCH |
| `admin-login.js` | 2,182 | `e108a1f493eedd80e8d77e6712a70500d1806a1e` | `e49c0ef6aacf0195845f984ff0e6dd25a181693c` | MISMATCH |
| `doctor-clinic-workspace.js` | 13,564 | `69694e5e458417c15410f38d69cab2406cbdb0c5` | `dde3309c69fdffa5f5b0658fc977fd53ed76a6a4` | MISMATCH |
| `app.js` | 189,470 | `ceb3966d32c97fdded36dc698efba46872526ef5` | `15bba5ce11b8005e5caeb5de67b879d19999ce9b` | MISMATCH |
| `telemedicine-catalogue.js` | 3,168 | `f21351aa6dd6eaa3305bbef78e70ce01975b2c11` | `5f458b0426448cb1041d07a56fb2b25d5af41bbe` | MISMATCH |
| `telemedicine.js` | 27,070 | `8b65e55ae4f811e865419b5c9008ef69881f215b` | `845b0a1e987568218a9178c7073a54d377cf94ca` | MISMATCH |
| `booking-option-b.js` | 8,834 | `182e3b0febba051b404bea96e79114f6611feb63` | `4bf93c5429a8644d2e29d598769e07ae124dab76` | MISMATCH |
| `consumer-booking.js` | 21,169 | `3ca03dd2ad29e2eb1441bb7e6c5f3e8fb585287b` | `ecb13f93b03139808e977a0fa388fefa550ed57d` | MISMATCH |
| `doctor-workspace.js` | 13,923 | `c12f1f13ac5179687fc4ce406e8d4d8b21e305ee` | `d9ffe591b52630eeef48b7ca27613e1d86415f26` | MISMATCH |
| `doctor-role-router.js` | 4,553 | `859ac81300f3dbd521e2b2ea74fa9a7c48c61393` | `1cac94380e70a48b09902d0fcdabbfa80bd89814` | MISMATCH |
| `styles.css` | 131,359 | `7f092e6d2b77ebe025ce93a10ac3f1ea232960d5` | `f9872725146b47fd97c744f1bad6183104e9545c` | MISMATCH |
| `profile-photo-upload.js` | 4,865 | `ae78338e0cc1e01acbf91143c6444f14310efb8d` | `d7a417dcd74533f9c5b32c7f97449e799a20d3ae` | MISMATCH |
| `admin-centre.js` | 84,663 | `17635b42260050797ac4b3e4c1628b031ea4738c` | `3d41044e672551d566270047dbda601d6876b41e` | MISMATCH |
| `admin-centre.css` | 19,200 | `dbbe618d010c2d962ccf21d4869232d87439a9be` | `dbbe618d010c2d962ccf21d4869232d87439a9be` | IDENTICAL |
| `prescription.js` | 6,074 | `065c595982379fbcc3a3fccae20cf986de00789e` | `4b743102589c7af920e868741a512cacf3448927` | MISMATCH |

All 16 live resources returned HTTP 200. Exact resource URLs, ETags, MIME types and SHA-256 values were captured during the same read-only pass.

### CSS correction

The earlier 131,415-byte live CSS figure came from extracted text inside an HTML `<pre>` wrapper. The later raw response capture is authoritative: `styles.css` is 131,359 bytes, SHA-256 `88fa212eabb8d422233d9ab88d167b4c5a211452ccb93dd587ff8e45f800dd4f`, Git blob `7f092e6d2b77ebe025ce93a10ac3f1ea232960d5`.

## Original logo

The exact live PNG was recovered and committed to `public/sahaysetu-logo.png`:
- HTTP 200; `image/png`; 332,161 bytes.
- ETag: `"8ed847b68ed8215453636bddcac7a4d1"`.
- SHA-256: `4ac2f299bcec638b9e01a9585eec09c53405333031dcaa2359d29f680d7c4ea8`.
- Git blob SHA-1: `8ed847b68ed8215453636bddcac7a4d1e0d25f3d`.

No recreation or substitution was used.

## Frontend contract risk discovered

The candidate `public/app.js` still contains an older Admin availability form that posts to the retired single-session endpoint `/api/v1/admin/availability`. The live Admin Control Centre and Doctor workspace use the revision-aware V2 routes. The root-page legacy Admin form must be removed or migrated before it is considered a supported Admin entry point.

## Current status

- Page and asset HTTP retrieval: completed for four entry pages and 16 linked resources.
- Exact content hashes: recorded above.
- Byte-identical resource matches: 2 of 16.
- Page bodies: all four differ from the candidate files by raw size/hash.
- Original logo: exact bytes recovered and committed.
- Raw bodies for the remaining 14 mismatched resources and four pages are not yet archived as separate reference files. Their fingerprints are preserved here; no candidate public source was overwritten.
- No Worker deployment, D1 write/migration, Production change or Preview acceptance was performed.
