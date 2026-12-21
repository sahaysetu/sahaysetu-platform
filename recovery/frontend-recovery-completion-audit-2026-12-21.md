# Frontend recovery completion audit — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform`
Branch: `main`
Source of truth: recovered files committed from the live `sahaysetu-platform-preview` Worker asset responses and the existing recovered repository.

## Result

The textual frontend referenced by the recovered public entry pages is now present in the repository. A source-reference reconciliation was performed against `public/index.html`, `public/admin.html`, and `public/prescription.html`, plus CSS `url(...)` references in both recovered stylesheets.

This is a frontend source-file recovery milestone, not a complete static-asset or build recovery. The binary logo and any assets not referenced by the inspected entry pages remain outside the recovered set until their original bytes are obtained.

## Recovered HTML

- `public/index.html` — main patient/public entry page (77,955 characters).
- `public/admin.html` — Admin entry page.
- `public/admin-centre.html` — Admin centre page; currently byte-identical to `admin.html` in the recovered repository.
- `public/prescription.html` — prescription page.

## Recovered CSS

- `public/styles.css` — shared site stylesheet (131,359 characters).
- `public/admin-centre.css` — Admin workspace stylesheet (19,200 characters).

CSS URL-reference scan of both stylesheets found no external or local `url(...)` dependencies and no `@font-face` declarations. This does not prove that no fonts are loaded dynamically by JavaScript or referenced elsewhere.

## Recovered JavaScript

- `public/app.js`
- `public/diagnostics.js`
- `public/journey-track.js`
- `public/admin-login.js`
- `public/admin-centre.js`
- `public/doctor-clinic-workspace.js`
- `public/telemedicine-catalogue.js`
- `public/telemedicine.js`
- `public/booking-option-b.js`
- `public/consumer-booking.js`
- `public/doctor-workspace.js`
- `public/doctor-role-router.js`
- `public/prescription.js`
- `public/profile-photo-upload.js`

## Entry-page dependency reconciliation

All local script and stylesheet references in the three inspected HTML entry pages resolve to recovered files in `public/`:

- Main page scripts: diagnostics, journey tracking, admin login, doctor clinic workspace, app, telemedicine catalogue, telemedicine, booking option B, consumer booking, doctor workspace and doctor role router.
- Admin page scripts/styles: profile photo upload, journey tracking, admin centre JS, shared styles and admin-centre styles.
- Prescription page script: prescription JS.

The main page's `/admin-centre.html` and `/admin.html` references both resolve to recovered HTML files.

## Remaining static-asset gap

- `/sahaysetu-logo.png` is referenced by the main and Admin HTML and was confirmed to be served by the live Preview. The available browser-content retrieval returned an HTML image-viewer wrapper rather than the original PNG bytes. Therefore the PNG is **not** claimed as recovered and is not committed as a fabricated substitute.
- No other image or font file is referenced by the inspected HTML attributes or CSS `url(...)` declarations. This scan is limited to those inspected files; it is not proof that dynamically generated or backend-returned image URLs do not exist.

## Explicit limitations

- No original package manifest, lockfile, build scripts, frontend bundler configuration, source maps, or complete original asset directory has been recovered.
- No build, browser automation, accessibility, or role-based runtime test has been run from this repository.
- This audit did not deploy a Worker, change bindings, or write/migrate D1.
- Production was not accessed or changed.

## Completion statement

The recovered entry-page HTML, stylesheets, and all local JS/CSS dependencies referenced by those pages are present in the repository. The frontend should still be classified as **textual source substantially recovered; binary/static asset recovery and reproducible build verification pending** until the original logo bytes and any additional dynamically referenced assets are recovered and the frontend can be built and exercised.
