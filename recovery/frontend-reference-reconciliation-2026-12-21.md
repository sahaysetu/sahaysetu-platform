# Frontend reference reconciliation — 2026-12-21

## Scope and safety
- Repository: `sahaysetu/sahaysetu-platform`
- Branch: `repair/conditional-batch-integrity`
- Live origin: `https://sahaysetu-platform-preview.sahaysetu-recovery.workers.dev/`
- Reference archive: `recovery/live-preview-reference-2026-12-21/`
- Compared all four HTML entry pages and all 16 linked JavaScript/CSS resources.
- This is static source reconciliation only. No candidate frontend source was changed, no tests were run, no Worker deployment or D1 write/migration was performed, and Production was not accessed.

## Reconciliation counts
- HTML: 3/4 identical; 1 mismatch (`index.html`).
- JavaScript/CSS: 6/16 identical; 10 mismatches.
- Total: 9/20 identical; 11/20 mismatches.
- All 20 live paths returned HTTP 200 during the capture.
- The earlier estimate of 14 mismatched JS/CSS resources is superseded by this direct capture.

## File-by-file findings

### HTML
- `index.html`: differs in three areas:
  1. Stylesheet cache key changes from `20261205-doctor-security-cascade-fix-2` to `20261221-agent-portal-layout-1`.
  2. One embedded UUID value differs; functional significance not established.
  3. Candidate replaces the plain collection-agent login panel with a redesigned sign-in card, explanatory copy, placeholders and a create-account link. The candidate CSS adds matching layout rules.
- `admin.html`, `admin-centre.html`, and `prescription.html`: exact Git-blob matches. Keep candidate copies unchanged.

### Shared HTML escaping helper differences
The candidate changes the quote-escaping map compared with the live reference:
- `journey-track.js`
- `doctor-clinic-workspace.js`
- `app.js`
- `telemedicine.js`
- `consumer-booking.js`
- `doctor-workspace.js`
- `admin-centre.js`
- `prescription.js`

In these eight files, the live helper maps a double quote to `&quot;`; the candidate maps it to a literal double quote. In `booking-option-b.js`, the candidate retains double-quote escaping but maps apostrophe to a literal apostrophe instead of `&#39;`.

These are security-sensitive differences because the helpers are used when constructing HTML strings, including quoted attributes in the Admin UI. The candidate must retain complete escaping for ampersand, angle brackets, double quote and apostrophe. Restore the safe mappings and add regression coverage before considering a frontend release.

### Other JavaScript differences
- `app.js`: in addition to the escaping difference, the candidate logs out a returned staff token if the login response has the wrong role. This is a useful security improvement and should be retained. However, the candidate still renders a legacy Admin availability form that submits to `POST /api/v1/admin/availability`. The current Worker explicitly retires that write with HTTP 410 and `AVAILABILITY_V2_REQUIRED`. This is a confirmed frontend/backend integration defect; migrate or remove that legacy form before release. The GET availability listing is separate and is not the retired write.
- `admin-centre.js`: candidate adds cash-analytics duplicate-receipt information, clinic OPD session listing/edit/deactivation, clinic-closure edit/removal, and Doctor-exception editing. It also gates clinic master/affiliation/closure/exception operations to Super Admin in the rendered workspace. These are substantive additions; preserve them pending endpoint, role-matrix and Preview acceptance tests. Some edits use browser prompts and should receive a usability review.
- `styles.css`: candidate adds 44 lines of responsive Collection Agent sign-in card styling. It matches the redesigned candidate markup and should be retained unless visual acceptance testing identifies a regression.
- `booking-option-b.js`: apart from the apostrophe escaping difference, no other line-level difference was identified in the static diff.
- `journey-track.js`, `doctor-clinic-workspace.js`, `telemedicine.js`, `consumer-booking.js`, `doctor-workspace.js`, and `prescription.js`: their identified line-level difference is the escaping helper mapping.

## Recommended candidate disposition
1. Keep the candidate Collection Agent login redesign and its CSS together; preserve the cache-key pairing.
2. Keep the candidate wrong-role logout behavior in `app.js`.
3. Keep the Admin clinic scheduling/closure/exception enhancements and cash-analytics improvements, subject to role and API acceptance tests.
4. Restore full HTML escaping in the nine affected JavaScript helpers (eight double-quote mappings and the apostrophe mapping in `booking-option-b.js`).
5. Replace the legacy Admin availability POST form in `app.js` with the revision-checked V2 publication workflow, or remove it if the newer Admin workspace is the sole supported entry point.
6. Add tests for HTML escaping, wrong-role token cleanup, Admin role gating, and every new clinic-session/closure/exception control before changing the candidate website.

## Verification boundary
This report records static comparison and source inspection. Native Node tests, browser automation, visual review, and role-based Preview runtime scenarios remain pending. No candidate website files have been edited as part of this reconciliation.
