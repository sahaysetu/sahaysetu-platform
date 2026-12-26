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

## Source-history cross-check and interpretation

The current repository's recent V2 route-integrity commits describe V2 as a **revision-token-controlled shared availability write flow**. The commit that retired older direct-write routes confirms that the intended active endpoints are the Doctor publication endpoint and Admin bulk endpoint, both of which delegate to the shared publisher. That publisher writes the legacy `provider_availability` rows under a compare-and-swap revision token. Thus, the word “V2” in the current Worker does not, by itself, mean that the separate publication tables are expected to be the active runtime source.

The current repository tree contains no original migration SQL, and the available source-file commit history does not establish when or why the publication tables and their legacy backfill records were introduced. The strongest conclusion supported by evidence is therefore narrower: current Worker discovery, publishing, and booking all use `provider_availability` plus `provider_availability_revisions`; the separate publication tables are not used by the current Worker; and the historical reason for retaining them is unproven. This may be an intentional later architecture simplification or an incomplete migration. It must not be labelled a confirmed runtime defect until original migration/source history is recovered.

The Worker is internally consistent with the trigger's legacy fallback because booking discovery and booking insertion both operate without a publication ID. The response text describing a shared Patient/Doctor/Admin schedule is accurate for the shared legacy table and revision-token flow, but does not establish that publication-table records are current.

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
