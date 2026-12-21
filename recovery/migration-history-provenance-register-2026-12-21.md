# Migration history and provenance register — 2026-12-21

## Purpose

This register reconstructs what is provable about the Preview D1 migration history without fabricating historical SQL. It separates the applied migration ledger, historical database snapshot, current schema snapshot, and semantic inferences.

Target: Cloudflare D1 `sahaysetu-platform-preview-db`  
Database ID: `c165200b-6ce6-4465-93ba-22da0b30a0bf`  
Repository: `sahaysetu/sahaysetu-platform`  
Branch: `repair/conditional-batch-integrity`

## Provenance labels

- **LEDGER_VERIFIED** — migration name, sequence ID and `applied_at` were read directly from the live Preview `d1_migrations` table.
- **HISTORICAL_BACKUP_VERIFIED** — the 26-Nov-2026 SQL backup contains a historical database snapshot and a migration ledger through 0025. It is not a folder of original migration scripts.
- **CURRENT_SCHEMA_VERIFIED** — current live `sqlite_master` definitions match `recovery/preview-d1-schema-snapshot.sql` exactly after normalization.
- **SEMANTIC_INFERENCE_ONLY** — grouping inferred from migration names and differences between historical and current database snapshots. It does not prove per-migration SQL.
- **ORIGINAL_SQL_UNRECOVERED** — original migration body has not been found or authenticated.
- **RECONSTRUCTED_SQL_NOT_CREATED** — no replacement executable migration has been generated from incomplete evidence.

## Verified applied ledger

All 47 entries below are **LEDGER_VERIFIED**. Entries 0001–0025 are also **HISTORICAL_BACKUP_VERIFIED** as names present in the backup's embedded ledger. The backup itself ends at 0025.

| ID | Migration filename | Applied at (Preview D1) | Provenance |
|---:|---|---|---|
| 1 | `0001_initial.sql` | 2026-12-12 18:21:28 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 2 | `0002_marketplace_operations.sql` | 2026-12-12 18:21:28 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 3 | `0003_email_password_auth.sql` | 2026-12-12 18:21:29 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 4 | `0004_diagnostics_reports.sql` | 2026-12-12 18:21:29 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 5 | `0005_scheduling_telemedicine.sql` | 2026-12-12 18:21:29 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 6 | `0006_provider_documents.sql` | 2026-12-12 18:21:30 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 7 | `0007_packages_privacy_telemedicine.sql` | 2026-12-12 18:21:30 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 8 | `0008_home_collection_operations.sql` | 2026-12-12 18:21:30 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 9 | `0009_staff_roles_agents_history.sql` | 2026-12-12 18:21:31 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 10 | `0010_diagnostics_marketplace.sql` | 2026-12-12 18:21:31 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 11 | `0011_berhampore_diagnostics_catalogue.sql` | 2026-12-12 18:21:32 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 12 | `0012_collection_agent_operations.sql` | 2026-12-12 18:21:32 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 13 | `0013_diagnostic_order_items.sql` | 2026-12-12 18:21:33 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 14 | `0014_correct_unverified_lab_seed.sql` | 2026-12-12 18:21:33 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 15 | `0015_patient_diagnostic_carts.sql` | 2026-12-12 18:21:33 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 16 | `0016_patient_checkout_foundation.sql` | 2026-12-12 18:21:34 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 17 | `0017_password_recovery_codes.sql` | 2026-12-12 18:21:34 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 18 | `0018_email_password_reset.sql` | 2026-12-12 18:21:34 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 19 | `0019_manual_account_recovery.sql` | 2026-12-12 18:21:35 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 20 | `0020_service_request_addresses.sql` | 2026-12-12 18:21:35 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 21 | `0021_diagnostic_cash_collection.sql` | 2026-12-12 18:21:35 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 22 | `0022_diagnostic_tracking_workflows.sql` | 2026-12-12 18:21:36 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 23 | `0023_staff_account_recovery.sql` | 2026-12-12 18:21:36 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 24 | `0024_homepage_featured_diagnostics.sql` | 2026-12-12 18:21:36 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 25 | `0025_system_error_diagnostics.sql` | 2026-12-12 18:21:37 | LEDGER_VERIFIED; HISTORICAL_BACKUP_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 26 | `0026_diagnostic_live_event_ledger.sql` | 2026-12-12 18:21:37 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 27 | `0027_link_precreated_laboratory_accounts.sql` | 2026-12-12 18:21:37 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 28 | `0028_global_booking_idempotency.sql` | 2026-12-12 18:21:38 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 29 | `0029_correct_apollo_seed_name.sql` | 2026-12-12 18:21:38 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 30 | `0030_whatsapp_telemedicine_prescriptions.sql` | 2026-12-12 18:21:38 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 31 | `0031_telemedicine_prescription_access_audit.sql` | 2026-12-12 18:21:39 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 32 | `0032_doctor_experience_years.sql` | 2026-12-12 18:21:39 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 33 | `0033_clinic_operations_v1.sql` | 2026-12-12 18:21:39 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 34 | `0034_clinic_verification_and_appointment_location.sql` | 2026-12-12 18:21:40 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 35 | `0035_appointment_manual_coordination.sql` | 2026-12-12 18:21:40 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 36 | `0036_opd_slot_capacity_guards.sql` | 2026-12-12 18:21:40 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 37 | `0037_opd_full_slot_capacity_guards.sql` | 2026-12-12 18:21:41 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 38 | `0038_admin_profile_photo_and_clinic_maps_url.sql` | 2026-12-14 08:10:17 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 39 | `0039_doctor_profile_photo_data.sql` | 2026-12-14 14:33:50 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 40 | `0040_admin_telemedicine_fee_setting.sql` | 2026-12-15 08:04:46 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 41 | `0041_doctor_telemedicine_fee_and_appointment_price_snapshot.sql` | 2026-12-15 10:24:30 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 42 | `0042_doctor_self_service_telemedicine_fee_dates.sql` | 2026-12-15 18:30:02 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 43 | `0043_provider_availability_revisions.sql` | 2026-12-16 11:13:58 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 44 | `0044_shared_availability_publications_v2.sql` | 2026-12-16 18:35:46 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 45 | `0045_backfill_shared_availability_v2.sql` | 2026-12-16 18:35:51 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 46 | `0046_shared_availability_capacity_guards.sql` | 2026-12-16 18:35:55 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |
| 47 | `0047_shared_availability_v2_clinic_publication_authority.sql` | 2026-12-16 19:04:07 | LEDGER_VERIFIED; ORIGINAL_SQL_UNRECOVERED |

The ledger was read with one SELECT. It returned 47 rows and zero rows written.

## Database snapshot evidence

### HISTORICAL_BACKUP_VERIFIED

`SAHAYSETU_Preview_D1_backup_2026-11-26(1).sql` is 177,637 bytes and contains a historical database snapshot/data plus an embedded ledger through 0025. It is not migration source. Its inventory: 44 application tables plus `d1_migrations`, 42 explicit indexes, zero triggers.

### CURRENT_SCHEMA_VERIFIED

The current live Preview `sqlite_master` definitions match `recovery/preview-d1-schema-snapshot.sql` exactly:
- 56/56 tables.
- 62/62 explicit indexes.
- 4/4 triggers.
- Zero missing, snapshot-only or normalized SQL-definition differences.

This proves the end-state schema snapshot, not the exact migration sequence.

## Per-range reconstruction status

| Range | Evidence | Interpretation | Original SQL status |
|---|---|---|---|
| 0001–0025 | LEDGER_VERIFIED + HISTORICAL_BACKUP_VERIFIED post-0025 snapshot | Marketplace, auth, diagnostics, scheduling, agents, cart, recovery and system diagnostics are SEMANTIC_INFERENCE_ONLY by filename | ORIGINAL_SQL_UNRECOVERED |
| 0026–0029 | LEDGER_VERIFIED | Event ledger, pre-created lab linking, idempotency and seed correction are SEMANTIC_INFERENCE_ONLY | ORIGINAL_SQL_UNRECOVERED |
| 0030–0032 | LEDGER_VERIFIED | Telemedicine/prescription and Doctor profile fields are SEMANTIC_INFERENCE_ONLY | ORIGINAL_SQL_UNRECOVERED |
| 0033–0037 | LEDGER_VERIFIED | Clinic operations, coordination and OPD capacity are SEMANTIC_INFERENCE_ONLY | ORIGINAL_SQL_UNRECOVERED |
| 0038–0042 | LEDGER_VERIFIED | Profile, map and telemedicine fee/snapshot structures are SEMANTIC_INFERENCE_ONLY | ORIGINAL_SQL_UNRECOVERED |
| 0043–0047 | LEDGER_VERIFIED | Shared availability V2 revisions, publication and capacity are SEMANTIC_INFERENCE_ONLY | ORIGINAL_SQL_UNRECOVERED |

## What has not been recovered

No original SQL bodies, per-migration schema checkpoints, checksums or reliable object-to-migration attribution for the four live triggers and later indexes/columns. The old source repository and historical archive remain unavailable through the connected GitHub account.

## Reconstruction decision

**RECONSTRUCTED_SQL_NOT_CREATED.** No replacement migration file or fake `migrations/` directory has been generated. Do not treat the 26-Nov SQL backup as migration source or split the current end-state schema into guessed historical files.

If original SQL cannot be recovered, a separately versioned **new baseline lineage** may be created for fresh environments from the verified current schema snapshot. Each generated artifact must be labeled `RECONSTRUCTED_FROM_CURRENT_SCHEMA`; that would be a new bootstrap history, not restoration of migrations 0001–0047. Keep it offline until reviewed and tested.

## Next evidence required

1. Original repository ZIP/Git bundle or original `migrations/` directory.
2. Historical source archive or deployment artifact with exact SQL bodies.
3. If none exists, approval for a separate new-baseline reconstruction plan.

No D1 writes, migrations, Worker deployments or Production changes were performed.
