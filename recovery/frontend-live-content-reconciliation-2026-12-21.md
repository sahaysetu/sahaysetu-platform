# Frontend live-content reconciliation — 2026-12-21

## Scope and safety

This report separates actual live HTML/CSS/JavaScript content evidence from filename/reference checks. No frontend source, Worker, D1, Production, or deployment resources were modified.

Browser Run is subject to included-use limits and request rate limits. The latest browser-rendering script attempt returned HTTP 429 with a 20-second cooldown. No further Browser Run request was sent after that response.

## Live root HTML

A successful Cloudflare Browser Rendering content capture returned:
- Page URL: `https://sahaysetu-platform-preview.sahaysetu-recovery.workers.dev/`
- Page title: `SAHAYSETU | Healthcare, connected`
- Returned HTML: 77,955 characters.
- SHA-256: `db9e656c12eae17fae1e9fe251c03d4eb0eca068459a78306871a798b46f38c2`
- Live stylesheet URL: `/styles.css?v=20261205-doctor-security-cascade-fix-2`.

The current repair-branch `public/index.html` is 78,330 characters with Git blob `f403d9b6ca22f25b3a3291bb33f368e5f44ed5d8` and references `/styles.css?v=20261221-agent-portal-layout-1`.

The live and repair-branch Agent login markup differs:
- Live: `Collection-agent sign in`, button `Sign in as collection agent`.
- Repair branch: `Welcome back`, button `Sign in to agent workspace`.

This is a confirmed content mismatch. Matching page titles and script paths do not make the HTML identical.

## CSS content

Previously extracted live `styles.css`:
- 131,415 bytes.
- SHA-1 of extracted CSS text: `892592b8071ea9e780fbd65d36d4a4000e49ba75`.
- The CSS was returned inside an HTML `<pre>` wrapper; the hash was computed after removing that wrapper and decoding common HTML entities.

Repair-branch `public/styles.css`:
- 133,298 characters.
- Git blob: `f9872725146b47fd97c744f1bad6183104e9545c`.

The content and cache-busting URL differ. A raw-response, byte-for-byte CSS comparison is still required before choosing which CSS version to preserve.

## JavaScript references and comparison status

The live main page references these 11 scripts:

1. `/diagnostics.js?v=1`
2. `/journey-track.js?v=consolidated-1`
3. `/admin-login.js?v=20261130-isolated-1`
4. `/doctor-clinic-workspace.js?v=20261216-2`
5. `/app.js?v=20261216-availability-view-1`
6. `/telemedicine-catalogue.js?v=expanded-catalogue-1`
7. `/telemedicine.js?v=expanded-catalogue-1`
8. `/booking-option-b.js?v=20261125-manual-recovery-1`
9. `/consumer-booking.js?v=consumer-booking-redesign-1`
10. `/doctor-workspace.js?v=20261211-doctor-fullscreen-1`
11. `/doctor-role-router.js?v=20261211-doctor-fullscreen-1`

All those path names exist in the recovered repository. **The actual JavaScript bodies have not yet been compared with live responses.** Admin and prescription page script/style references also remain to be captured and compared. The root page's script list is not the complete multi-page frontend inventory.

## Binary assets

The live `/sahaysetu-logo.png` path has previously been confirmed as HTTP 200, `image/png`, 1536 × 1024, ETag `"8ed847b68ed8215453636bddcac7a4d1"`.

The original PNG bytes are not in the repository. A Library search found older HTML snapshots that reference the logo and a design-board image, but did not surface the original logo binary. Those older HTML snapshots and the design board are not substitutes for the live original logo.

No image was recreated, screenshot-cropped, re-encoded, or substituted. The original logo remains a recovery blocker.

## Capture attempt and rate limit

A Browser Run script was prepared to fetch raw HTML for all four entry pages, enumerate their linked JavaScript/CSS files, calculate Git-compatible blob hashes, and retrieve the logo response body. The first script attempt failed because the browser response body was not available after navigation. The corrected attempt was rate-limited with HTTP 429 and a 20-second cooldown.

No claim is made that this multi-page comparison or binary export completed. Further Browser Run capture should wait until the cooldown has passed and remain within the account's included no-cost usage. Do not run a paid Browser Run overage.

## Current classification

| Area | Status | Evidence |
|---|---|---|
| Main live HTML | Mismatch confirmed | Live HTML length/hash and Agent login markup differ from repair branch |
| Other HTML pages | Not captured in this pass | Need raw response capture |
| Main CSS | Mismatch confirmed | Live and repair branch lengths/hash differ |
| Admin CSS | Not compared to live body | Pending |
| Main-page JS references | Path match only | 11 references exist locally |
| JavaScript bodies | Not compared | Pending |
| Admin/prescription page scripts | Not fully inventoried live | Pending |
| Original logo binary | Not recovered | Live ETag/type/dimensions known; bytes absent |
| Other dynamic/API assets | Not fully inventoried | Need network/resource scan |

## Next action

When Browser Run's cooldown has elapsed and the request can be kept within included free usage:
1. Fetch raw response bodies for `/`, `/admin.html`, `/admin-centre.html`, and `/prescription.html`.
2. Extract each page's exact script and stylesheet URLs.
3. Fetch each linked JS/CSS body and compare its Git blob SHA against the repository path.
4. Scan recovered JS/CSS for additional dynamically referenced image/font/script assets.
5. Fetch the original logo as raw bytes only if the request can remain within included no-cost usage; verify content type, byte count and ETag before committing the exact bytes.
6. Record every live-only, repo-only, identical and inaccessible file in the reconciliation register.

Do not change frontend source or deploy until the complete comparison is reviewed.
