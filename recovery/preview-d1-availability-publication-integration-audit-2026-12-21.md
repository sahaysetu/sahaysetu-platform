# Preview D1 availability publication integration audit — 2026-12-21

## Scope and safety

Read-only inspection of `sahaysetu/sahaysetu-platform` on `main` and Preview D1 database `c165200b-6ce6-4465-93ba-22da0b30a0bf` in Cloudflare account `13c08b52728508bc993b47ad8e352d4c`.

No source changes, database writes, migrations, Worker deployments, or Production operations were performed.

## Finding: publication tables are not integrated into the current Worker path

The current Worker source contains no SQL references to:
- `provider_availability_publications`
- `provider_availability_publication_sessions`
- `service_requests.availability_publication_id`

The versioned weekly publication endpoint is present at `/api/v1/admin/availability/bulk` and `/api/v1/account/provider/availability/bulk` (Worker lines 911–945). However, it delegates to `publishSharedAvailability` (lines 17–32), which:
1. increments `provider_availability_revisions`;
2. deactivates and inserts rows in legacy `provider_availability`;
3. writes fee configuration and audit records.

It does not create or supersede rows in the publication tables, nor does it assign a publication ID to availability rows.

Patient slot calculation reads legacy `provider_availability` and, for clinic appointments, `clinic_sessions` (e.g. lines 238–265 and 487–515). The appointment creation INSERT (line 522) writes `service_requests.clinic_id` and fee snapshots, but omits both `availability_publication_id` and `availability_revision`.

Therefore, the current Worker uses the trigger's legacy fallback path rather than the publication-aware path. The database trigger definitions still validate publication-linked bookings when a publication ID is supplied, but current Worker-created bookings do not supply one.

## Preview D1 evidence (read-only)

Current counts:
- `provider_availability`: 7 rows, 2 active.
- `provider_availability_revisions`: 1 row.
- `provider_availability_publications`: 4 rows.
- `provider_availability_publication_sessions`: 4 rows.

The four publication records include:
- revision 3, status `published`, clinic-scoped;
- revision 2, status `superseded`, same clinic scope;
- a legacy telemedicine publication, status `published`;
- a legacy clinic publication, status `superseded`.

The current revision table has one clinic scope at version 1. Current legacy availability has two active rows (one telemedicine and one clinic session); the other five are inactive. These datasets do not establish a reliable one-to-one correspondence between the current revision token, current legacy availability rows, and publication records.

## Interpretation

This is not simply a missing index or a trigger mismatch. It is an architecture integration gap or intentional compatibility split that must be resolved from migration history and source history before changing anything.

The Worker is internally consistent with the trigger's legacy fallback in the sense that booking discovery and booking insertion both operate without a publication ID. But it does not implement the publication-ID workflow represented by the schema and trigger design. The endpoint's response text describing a shared Patient/Doctor/Admin schedule must not be read as proof that the publication tables are the active source of truth.

## Required next recovery checks

1. Recover and inspect the migration SQL or commit history that introduced the publication tables, publication triggers, and legacy backfill rows. Establish the intended canonical source of truth and whether the legacy fallback was meant to be temporary.
2. Trace every publication record's origin and compare its sessions against legacy availability and revision history. Do not infer current state from row counts alone.
3. Trace all Worker reads for patient slot discovery and all booking INSERT paths. Confirm every booking path's trigger mode and whether historical bookings have publication IDs.
4. Only after intent is evidenced, specify the smallest safe reconciliation. Do not disable triggers, drop publication tables/indexes, or backfill publication IDs speculatively.
5. Continue the separate SQL audit: dynamic query branch compilation, unqualified-column resolution, bind-count/branch-shape validation, and complete statement-level EXPLAIN/prepare coverage.

## Status

- Worker table references and qualified alias-column scan: previous audit found no confirmed missing tables or qualified columns.
- Index and trigger definitions: reconciled against the committed schema snapshot.
- Publication integration: **open — material architecture discrepancy identified**.
- Full Worker SQL compilation/bind audit: **open**.
- Original migrations 0001–0047: not recovered; the backup's migration ledger only reaches 0025.
- Preview deployment: not authorized or performed.
