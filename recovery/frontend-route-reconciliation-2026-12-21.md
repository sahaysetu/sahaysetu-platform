# Frontend recovery and route reconciliation — 2026-12-21

## Newly recovered files

- `public/index.html` — exact live homepage HTML response, 77,955 characters.
- `public/admin.html` — exact live Admin page HTML response, 3,526 characters.
- `public/admin-centre.js` — 84,654 characters.
- `public/admin-centre.css` — 19,200 characters.
- `public/prescription.js` — 6,061 characters.
- `public/profile-photo-upload.js` — 4,865 characters.

These files were retrieved from the deployed Preview asset URLs and committed without redesigning or fabricating their contents.

## Asset dependency reconciliation

The homepage references the main stylesheet, logo, Admin pages, and the recovered scripts. The Admin page references `styles.css`, `admin-centre.css`, `sahaysetu-logo.png`, `profile-photo-upload.js`, `journey-track.js`, and `admin-centre.js`; all text dependencies are present in `public/`.

The prescription page references `prescription.js`, now present.

The logo `/sahaysetu-logo.png` was confirmed to exist and returned an image-viewer HTML wrapper (1536×1024), not the binary image bytes. It is therefore not committed. Other image/font assets have not yet been comprehensively recovered.

## Confirmed route mismatch requiring repair

### Doctor schedule create/remove

The recovered `public/app.js` sends:
- POST `/api/v1/account/provider/schedule`
- POST `/api/v1/account/provider/schedule/remove`

Neither route is present in `src/worker.js`, including no matching route-prefix or schedule-string dispatch found in the recovered source.

The Worker instead implements Doctor availability through:
- POST `/api/v1/account/provider/availability` (also `/availability/publish`)
- POST `/api/v1/account/provider/availability/bulk`

The Worker availability handlers enforce a signed-in Doctor role and verified/active Doctor provider record. The frontend schedule form/remove requests therefore do not target the recovered Worker handlers. This is a source-level integration defect, not merely a route-string search uncertainty. Repair should align the frontend with the current availability API contract or add compatible backend handlers after payload and lifecycle review. No repair has been applied yet.

### Laboratory test route

The frontend builds `/api/v1/labs/{id}/tests` dynamically. The Worker contains a regex route matching `^/api/v1/labs/([A-Za-z0-9_-]+)/tests$` with a GET handler. This route is present and dynamically dispatched; the earlier literal-string mismatch is not a defect.

## Verification limits

- Route source inspection is not a live API test.
- No build, type-check, automated test suite, or role-based Preview workflow has been run from this recovered repository.
- No package manifest, dependency lockfile, original migrations directory, or original test suite has yet been recovered.
- No Preview deployment, D1 write, migration, or Production change was made.
