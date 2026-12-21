# Worker source reconciliation — 2026-12-21

## Scope and safety

Read-only comparison of the complete deployed Worker version 112 source modules against repository `main` and `repair/conditional-batch-integrity`.

No Worker upload/deployment, binding change, D1 write/migration, Production operation, merge, or GitHub Actions run was performed.

## Baseline

- Account: `sahaysetu`
- Account ID: `13c08b52728508bc993b47ad8e352d4c`
- Worker: `sahaysetu-platform-preview`
- Deployed version: 112
- Version ID: `02bc40a4-1852-460a-a63d-e102a9dbed55`
- Deployment source annotation: `sahaysetu2/sahaysetu-platform`, commit `e98152b7a03af9d04d34f45640a2d80af5bfa7b2`, PR #236.
- Repository branch at comparison: `repair/conditional-batch-integrity`.

## Complete module content comparison

The Cloudflare Worker Script Content v2 endpoint returned a complete 263,113-character multipart body. Both JavaScript module parts were extracted from that response and hashed as UTF-8 content with SHA-256.

| Module | Deployed bytes | Deployed SHA-256 | Repair branch bytes | Repair branch Git blob | Byte-identical? |
|---|---:|---|---:|---|---|
| `worker.js` | 258,570 | `7ac2a4d59f2c433f15c3cbbe989ebda11f4bb22493bc85513e6c4ca38cd6cf4f` | 279,909 | `a53dd12caea698e48cc02eb88591f369af36f210` | No |
| `clinic-availability.js` | 4,103 | `edba705bc7b088a67680c096ecd2e347927eafd8b7314e6acdc9ea133beb0db1` | 5,051 | `9d219d4b9da8d7b91a5224fd9a7b6e55686555e7` | No |

The same repository files were compared against `main`; neither deployed module is byte-identical to `main` either.

For reference, repository Git blob IDs:
- `src/worker.js` on main: `ed27f4a7a97ed0aa94e7bff63b70785558a9c25c`
- `src/clinic-availability.js` on main: `9d219d4b9da8d7b91a5224fd9a7b6e55686555e7`

## Structural comparison

Line counts after CRLF-to-LF normalization:

| Module | Deployed | Repair branch |
|---|---:|---:|
| `worker.js` | 938 | 1,004 |
| `clinic-availability.js` | 56 | 69 |

The line/set comparison is a structural diagnostic, not a complete semantic diff. It reports unique nonblank lines, not exact changed-line counts; minified and long single-line handlers make ordinary line-count comparisons misleading.

## Confirmed behavioural/code deltas requiring review

### 1. Doctor and clinic availability

The deployed `clinic-availability.js`:
- Filters date exceptions to the selected clinic only.
- Filters active clinic sessions by clinic and weekday, without the repository's additional start/end-time validation.
- Adds Doctor schedule windows directly.
- Uses the Doctor schedule capacity as the slot capacity.
- Adds extra-session templates without intersecting them against clinic session windows.

The repository implementation:
- Includes provider-wide exceptions (null/empty clinic scope) as well as clinic-specific exceptions.
- Validates clinic session time boundaries.
- Intersects Doctor availability with active clinic sessions.
- Applies the lower of Doctor and clinic slot capacities.
- Intersects extra sessions with clinic sessions.

**Interpretation:** the repository contains more restrictive clinic-aware scheduling logic. Do not replace it with the deployed implementation without proving the required booking semantics. Verify this logic against the existing clinic/Doctor acceptance requirements and live database constraints.

### 2. Worker atomicity and audit behaviour

The deployed `worker.js` contains older direct-write patterns in several flows, including:
- Direct staff-account create/deactivate handler paths.
- Account-recovery close/issue flows that perform sequential writes.
- Password-reset token updates/inserts and audit writes that are not all guarded by the same conditional transaction sequence.
- Provider status and diagnostic side effects with less restrictive conditions in the compared sections.

The repository candidate contains later protections, including:
- Retired direct fee and single-session availability routes returning `AVAILABILITY_V2_REQUIRED`.
- Conditional audit inserts tied to successful primary mutations.
- Additional state/ownership conditions on sensitive record updates.
- Grouped/batched writes for account recovery and reset-token issuance, with dependent operations guarded by `changes()` or existence predicates.
- More restrictive conditions around diagnostic status side effects and financial reporting.

**Interpretation:** these are not cosmetic differences. They may represent important later security, concurrency, and financial-integrity repairs. Preserve them as candidate improvements, but verify each against source tests and Preview runtime before any future deployment.

### 3. Shared availability route retirement

The repair branch explicitly retires the legacy Admin single-session availability mutation and direct provider-fee mutation in favour of revision-checked shared availability publication. The deployed source does not contain those same route guards in the compared source section.

**Interpretation:** deploying the old Worker source wholesale could reintroduce paths that bypass shared availability revision control. Do not regress these protections merely to make source match the old deployment.

## Exact deployed source preservation

The complete deployed version 112 module bodies have now been preserved in the repository:
- `recovery/deployed-worker-v112/worker.js`
- `recovery/deployed-worker-v112/clinic-availability.js`

Both files were re-fetched from the repair branch and compared character-for-character against a fresh Cloudflare Script Content v2 response. Both comparisons returned `identical: true`. Their Git blob IDs match the previously established deployed Git-compatible hashes:
- `worker.js`: `ed741843c034584454c656790fa9e5ae5c07f02c`
- `clinic-availability.js`: `2c5cf94cdb30be83014b41b0f805370eb3389e96`

This provides a verified, immutable source reference inside the recovery workspace. It does not replace the active Worker and does not change deployed code.

## Historical source recovery limitation

The deployed version metadata records original source commit `e98152b7a03af9d04d34f45640a2d80af5bfa7b2` and original repository `sahaysetu2/sahaysetu-platform`.

The connected GitHub read for that commit and PR #236 returned HTTP 404. Cloudflare's documented GET Worker Version endpoint returns version metadata/resources (including script ETag, bindings and runtime settings), not the historical module source. The documented Worker Script Content v2 GET returns the current script content and does not expose a version selector.

Cloudflare reports 112 historical versions. The latest annotated versions include source commit metadata, but the version-list/detail endpoints do not return their historical source bodies. This makes the version history valuable for locating original commits and deployment chronology, but it is not itself a historical source archive.

## Route-dispatch signature inventory

A focused static comparison extracted literal path/method route conditions from the deployed and repair-branch Worker modules:

- Deployed version 112: **113** route-dispatch signatures detected.
- Repair branch: **120** signatures detected.
- Deployed-only signatures: **0**.
- Repair-branch-only signatures: **7**.

Repair-branch-only signatures:
- `PATCH /api/v1/admin/clinic-sessions`
- `POST /api/v1/admin/clinic-sessions/deactivate`
- `POST /api/v1/admin/clinic-closures/deactivate`
- `POST /api/v1/admin/clinic-closures/update`
- `POST /api/v1/admin/doctor-exceptions/deactivate`
- `POST /api/v1/admin/doctor-exceptions/update`
- `POST /api/v1/account/provider/config`

The final route is a retirement guard returning `AVAILABILITY_V2_REQUIRED`, not a new writable configuration feature. The other six signatures correspond to additional clinic-session, closure and Doctor-exception operations. This inventory is based on literal route-dispatch pattern extraction; it is not a proof of complete API equivalence or reachability for dynamically constructed routes.

## Route-handler content comparison

A second pass compared the source segment associated with each literal route-dispatch condition in deployed version 112 and the repair branch:

- Deployed route conditions: **113**.
- Repair-branch route conditions: **120**.
- Shared route signatures: **113**.
- Shared signatures with byte/content changes in their captured handler segment: **31**.
- Shared signatures whose captured segment is unchanged: **82**.
- Deployed-only signatures: **0**.
- Repair-branch-only signatures: **7** (listed above).

The 31 changed shared routes are:
- `GET /api/v1/telemedicine/fee`
- `GET /api/v1/doctors/availability`
- `POST /api/v1/account/provider/consultation/complete`
- `POST /api/v1/account/provider/request-status`
- `POST /api/v1/requests`
- `POST /api/v1/admin/staff`
- `POST /api/v1/admin/staff/deactivate`
- `POST /api/v1/admin/account-recovery-requests/issue`
- `POST /api/v1/admin/agent-applications/review`
- `GET /api/v1/admin/diagnostic-cash-analytics`
- `POST /api/v1/admin/collection-jobs/update`
- `POST /api/v1/admin/provider-documents/review`
- `POST /api/v1/admin/providers/status`
- `POST /api/v1/admin/lab-tests/update`
- `POST /api/v1/admin/lab-packages/update`
- `PATCH /api/v1/admin/appointment-operations/clinic`
- `POST /api/v1/admin/clinic-sessions`
- `POST /api/v1/admin/applications/review`
- `POST /api/v1/admin/requests/status`
- `POST /api/v1/admin/clinic-closures`
- `POST /api/v1/admin/doctor-exceptions`
- `POST /api/v1/admin/clinics`
- `PATCH /api/v1/admin/clinics`
- `POST /api/v1/admin/provider-telemedicine-fee`
- `POST /api/v1/admin/clinics/verify`
- `POST /api/v1/admin/provider-clinics`
- `POST /api/v1/admin/availability`
- `POST /api/v1/admin/lab-tests`
- `POST /api/v1/admin/lab-packages`
- `GET /api/v1/admin/privacy-requests`
- `POST /api/v1/admin/privacy-requests/review`

This segment comparison is a static source locator, not a proof of behavioral equivalence. It captures code between one route signature and the next route signature; shared helper changes can affect multiple routes. The next review must inspect the changed handlers and their shared helpers individually, prioritizing booking, financial/receipt, recovery/authentication, role administration, availability, report and privacy paths.

## Reconciliation decision

**Do not overwrite repository modules with deployed version 112. Do not deploy the current repair branch yet either.**

The correct target is a reconciled source tree that:
1. Recovers the original historical implementation wherever possible.
2. Retains later correctness/security/atomicity improvements that are supported by tests and acceptance requirements.
3. Explains every material difference between the deployed baseline and the candidate.
4. Has native automated-test and Preview runtime evidence before a new deployment is considered.

## Next actions

1. Locate an accessible archive/clone/export of `sahaysetu2/sahaysetu-platform` or its commit `e98152b7a03af9d04d34f45640a2d80af5bfa7b2`.
2. Complete: preserve the complete deployed version 112 module source as immutable repository reference files; both files were re-fetched and verified character-for-character against the live module response.
3. Produce focused function/route-level diffs for the Worker, especially authentication, account recovery, availability, diagnostic booking, cash/receipt, report delivery and audit transactions.
4. Validate every repository-only protection against the acceptance specification and tests.
5. Continue frontend content reconciliation separately; do not treat Worker source comparison as completion of the website baseline.

**Status:** deployed source retrieved and compared; semantic reconciliation remains open.
