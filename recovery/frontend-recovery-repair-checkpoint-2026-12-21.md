# Frontend recovery repair checkpoint — 2026-12-21

## Repository checkpoint
- Repository: `sahaysetu/sahaysetu-platform`
- Branch: `repair/conditional-batch-integrity`
- HEAD: `161dc7c4e919ca6f7b17095a4e95b77822d0e089`
- PR #1: open, draft, unmerged; 69 commits ahead of `main`.
- This checkpoint records source changes only. No Preview deployment, D1 write/migration, Production change, PR merge, or GitHub Actions run.

## Authoritative frontend reference
The committed reference archive `recovery/live-preview-reference-2026-12-21/` contains the four captured HTML pages and all 16 linked JS/CSS bodies. Its README records exact live Git blob hashes. This archive, not the earlier preliminary 14-mismatch estimate, is the comparison baseline.

Before the repairs in this checkpoint:
- HTML: 3/4 identical; only `index.html` differed.
- JS/CSS: 6/16 identical; 10 differed.
- Total: 9/20 identical; 11 differed.

## Repairs completed

### 1. Restore complete HTML escaping
Restored double-quote encoding to `&quot;` in:
- `public/journey-track.js`
- `public/doctor-clinic-workspace.js`
- `public/app.js`
- `public/telemedicine.js`
- `public/consumer-booking.js`
- `public/doctor-workspace.js`
- `public/admin-centre.js`
- `public/prescription.js`

Restored apostrophe encoding to `&#39;` in `public/booking-option-b.js`.

The helper mappings were checked against all nine current source files. All nine now encode both quote characters. Seven of the nine files are byte-for-byte Git-blob identical to their captured live references. `app.js` and `admin-centre.js` intentionally remain different because they also contain candidate-side behavior changes and the Admin endpoint repair below.

### 2. Retire the broken legacy Admin availability writer
The recovered Worker explicitly returns `AVAILABILITY_V2_REQUIRED` for `POST /api/v1/admin/availability`; the revision-checked bulk publisher remains at `POST /api/v1/admin/availability/bulk`.

Removed the obsolete `availabilityForm` from the legacy Admin modal in `public/index.html` and replaced it with a link to `/admin-centre.html`. Removed the corresponding generic POST handler registration from `public/app.js`. The read-only availability listing remains separate. The dedicated Admin Control Centre already submits the V2 bulk payload with `expectedVersion`.

## Regression tests added
- `tests/frontend-html-escaping-regression.test.mjs`: checks all nine HTML-string escaping helpers for encoded double quotes and apostrophes.
- `tests/frontend-availability-v2-regression.test.mjs`: checks that the legacy form and POST handler are absent and that the Admin Control Centre uses the V2 bulk endpoint with `expectedVersion`.

The source-level predicates were checked against the current fetched files. **These two new Node test files have not been run with the native Node test runner.** Do not report them as executed test passes.

## Current exact-match counts
- HTML: 3/4 identical. `index.html` intentionally differs after the legacy form was replaced with a V2 Admin Control Centre link.
- JS/CSS: 13/16 identical. Remaining differences:
  - `app.js`: candidate-side security/UX improvements and retired endpoint removal.
  - `admin-centre.js`: candidate-side Admin clinic/session/closure/Doctor-exception and cash-analytics improvements.
  - `styles.css`: candidate-side Collection Agent sign-in layout.
- Total: 16/20 exact matches; 4 intentional or pending semantic differences.

## Still pending
1. Review the remaining `app.js`, `admin-centre.js`, `styles.css`, and `index.html` differences line-by-line against their live reference copies. Keep only changes with clear requirements and regression evidence.
2. Add tests for the remaining Admin clinic/session/closure/Doctor-exception controls and role restrictions.
3. Run native `npm run check` and `npm test` from a connected repository shell when available. No GitHub Actions workflow was run.
4. Perform tablet Preview verification only after the source and test review is complete.

## Safety boundary
No public candidate deployment was made. The deployed Preview Worker v112 and Preview D1 were not modified. Production remains untouched.
