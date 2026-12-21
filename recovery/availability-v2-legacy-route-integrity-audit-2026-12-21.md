# V2 availability legacy-route integrity audit — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform`  
Branch: `main`  
Scope: Doctor and Admin availability mutation route dispatch, revision integrity, and active frontend route contracts. Source-only review; no Preview requests, database writes, automated test execution, or deployment.

## Recovered and confirmed

- The Doctor availability UI in `public/doctor-clinic-workspace.js` loads configuration and published schedules from `GET /api/v1/account/provider/config`, and publishes through `POST /api/v1/account/provider/availability/publish` with `expectedVersion`.
- The Admin Centre UI in `public/admin-centre.js` loads a doctor/clinic scope through `GET /api/v1/admin/availability/doctor`, retains the returned revision, and publishes changes through `POST /api/v1/admin/availability/bulk` with `expectedVersion`.
- The shared publisher in `src/worker.js` checks the expected revision, conditionally advances the revision token, applies schedule and fee changes in one D1 batch, and writes the audit record within that batch.
- The Doctor's `POST /api/v1/account/provider/availability` path is dispatched by the earlier shared weekly-publication handler; it is not the later legacy single-session handler. The active Doctor UI uses the explicit `/publish` route.

## Integrity gap repaired

Two older mutation routes could write data without advancing the shared availability revision:

1. `POST /api/v1/account/provider/config` wrote Doctor fees directly and audited separately, bypassing the V2 revision-controlled schedule/fee publication transaction.
2. `POST /api/v1/admin/availability` used the older single-session mutation path and did not update the shared V2 revision.

Both direct-write routes now return HTTP 410 with code `AVAILABILITY_V2_REQUIRED` and direct the caller to the versioned V2 publication flow. The read-only Doctor configuration and Admin availability read routes remain available. The Doctor's versioned `/availability/publish` endpoint and Admin's `/availability/bulk` endpoint remain the supported mutation paths.

## Regression coverage added

- Confirms both legacy mutation guards execute before the legacy handlers.
- Confirms the active Doctor and Admin frontend sources use the V2 versioned mutation endpoints.
- Confirms the shared Doctor publication route and bulk route remain present.

The regression checks were added to `tests/admin-security-financial-regression.test.mjs`. They have **not** been executed because this recovered repository still lacks its package manifest and established test runner configuration.

## Remaining

- Verify V2 route behaviour with signed-in Doctor and Admin accounts in the existing Preview environment.
- Continue the remaining clinic scheduling, closure, and Doctor exception lifecycle audit, including how those rules affect generated booking slots.
- Complete frontend binary asset recovery (including the original `/sahaysetu-logo.png`) separately; no replacement asset was fabricated.

No Preview deployment, D1 write, migration, or Production change was performed.
