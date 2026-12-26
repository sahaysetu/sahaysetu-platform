# Preview D1 migration recovery — baseline reconciliation

Date: 2026-12-21

## Scope and safety

This is a read-only recovery comparison. It does not apply SQL, write D1 rows, alter migration records, deploy a Worker, or change Production.

Target database: `sahaysetu-platform-preview-db`
Target database ID: `c165200b-6ce6-4465-93ba-22da0b30a0bf`

## Sources actually inspected

1. Current Preview D1 `d1_migrations` ledger: 47 entries, numbered 0001–0047 with no missing sequence number.
2. Current Preview D1 `sqlite_master`: table/index/trigger inventory and CREATE SQL.
3. Library file `SAHAYSETU_Preview_D1_backup_2026-11-26(1).sql` (177,637 bytes), opened and parsed locally as a SQL export. It contains a historical database snapshot and data, and its embedded migration ledger ends at 0025. It is **not** the original 0001–0025 migration source files.
4. Recovered current schema snapshot `recovery/preview-d1-schema-snapshot.sql`.

The historical SQL export contains account and operational records. Its contents and data were not copied into this repository or reproduced in this report.

## Verified migration ledger

- Current Preview D1 reports 47 applied migrations: `0001_initial.sql` through `0047_shared_availability_v2_clinic_publication_authority.sql`.
- The 26-Nov-2026 backup contains the first 25 migration names and ends at `0025_system_error_diagnostics.sql`.
- Therefore the backup provides a historical schema/data baseline through migration 0025, while current Preview reports migrations 0026–0047 as applied.
- The ledger proves migration names and applied status only. It does not prove the exact SQL content or the individual object changes attributable to each migration.

## Historical-to-current object inventory

The 26-Nov backup was loaded into an isolated in-memory SQLite database for inspection only. Its inventory was:

- 44 application tables plus `d1_migrations` (45 non-SQLite-internal tables total).
- 42 explicit indexes.
- 0 triggers.

The current Preview D1 read-only inventory reports:

- 55 application tables, plus `d1_migrations` and Cloudflare's `_cf_KV` table (57 tables returned when excluding names beginning `sqlite_`).
- 62 explicit indexes.
- 4 triggers.

The current Preview D1 contains these 11 application tables not present in the 26-Nov backup:

- `appointment_coordination`
- `clinic_closures`
- `clinic_sessions`
- `diagnostic_cash_ledger`
- `doctor_schedule_exceptions`
- `provider_availability_publication_sessions`
- `provider_availability_publications`
- `provider_availability_revisions`
- `provider_telemedicine_fees`
- `telemedicine_fee_settings`
- `telemedicine_record_versions`

No application table from the historical backup's inventory is absent from the current Preview inventory.

The current Preview additionally has 20 more explicit indexes and four triggers than the historical backup. The four current triggers are:

- `trg_service_request_availability_publication_insert`
- `trg_service_request_availability_publication_update`
- `trg_service_request_opd_capacity_insert`
- `trg_service_request_opd_capacity_update`

These triggers enforce appointment publication coverage and OPD capacity at the database layer. Their presence is directly observed in current `sqlite_master`; assigning each trigger to a particular migration requires the original migration SQL.

## Current snapshot-to-live schema parity (verified after this baseline report)

A complete read-only object-level comparison was subsequently run between the current live Preview `sqlite_master` and `recovery/preview-d1-schema-snapshot.sql`.

- 56/56 tables matched.
- 62/62 explicit indexes matched.
- 4/4 triggers matched.
- Zero missing objects, zero snapshot-only objects, and zero normalized SQL-definition differences.

The earlier table-level and historical-backup comparisons in this report remain valid as historical comparisons. The current repository snapshot is an exact representation of the current live schema definitions. It does not encode the migration steps or prove migration attribution.

## Migration-to-schema reconciliation status

### Historical baseline: 0001–0025

The backup gives a usable *post-0025* schema and data baseline. It does not contain the original migration scripts or a per-migration schema checkpoint. The embedded ledger confirms that 0001–0025 were applied in that historical database.

### Later changes: 0026–0047

The current schema has additions consistent with the migration names, including diagnostic event/cash structures, clinic operations and coordination, telemedicine fee and record structures, and V2 availability publication/revision structures. This is a semantic consistency check, not proof of exact migration contents or order.

The following mapping is therefore provisional and must not be used to recreate executable migrations:

- 0026–0029: diagnostic event/idempotency and seed correction work; some changes may be data-only or index/column changes rather than new tables.
- 0030–0032: telemedicine/prescription and Doctor profile/experience work.
- 0033–0037: clinic operations, appointment coordination/location, and OPD capacity protections.
- 0038–0042: profile/map fields and telemedicine fee configuration/snapshots/effective dates.
- 0043–0047: availability revision, publication, backfill, capacity and clinic-publication authority.

## Important limitations and discrepancies to resolve

1. Original SQL files for migrations 0001–0047 have not yet been recovered. The 26-Nov export is a database backup, not a substitute.
2. The backup is from 26-Nov and stops at migration 0025; current Preview is later and reports 47 applied migrations.
3. The current schema snapshot was captured from `sqlite_master`; it is not a migration history and cannot reveal when or why a column/index/constraint was introduced.
4. PRAGMA-based column and foreign-key introspection previously returned `SQLITE_AUTH` through the D1 API. Do not treat that attempt as successful.
5. A table-level comparison is not sufficient. Remaining work is to compare every current table's CREATE SQL against the historical backup where the table existed, then compare current Worker SQL column references and constraints with the live schema. The exact migration attribution remains blocked until original SQL or a trustworthy source archive is found.
6. No D1 write, migration, reset, or deployment was performed.

## Exact next action

Recover original migration SQL 0001–0047 from the original repository, source archive, deployment artifact, or a user-supplied export. The current schema parity check is complete; do not generate replacement migrations from the end-state schema alone. If original files remain unavailable, prepare a separately labeled, reviewed reconstruction plan using the historical 26-Nov backup through 0025 plus the exact current schema snapshot. Keep that reconstruction offline and do not apply any migration.
