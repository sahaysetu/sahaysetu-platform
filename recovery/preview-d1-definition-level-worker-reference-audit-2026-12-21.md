# Preview D1 definition-level reconciliation and Worker reference audit

Date: 2026-12-21
Repository: `sahaysetu/sahaysetu-platform`
Branch: `main`
Audit source commit: `8ff79cf79bfcb405c726088fee501c46acbeb363`

## Safety and scope

This pass was read-only against Preview D1. It did not write rows, apply migrations, alter the migration ledger, deploy a Worker, or touch Production. The live D1 query metadata reported `changed_db: false` and `rows_written: 0`.

Target Preview D1: `c165200b-6ce6-4465-93ba-22da0b30a0bf`.

## Source material

- Historical side: Library SQL export `SAHAYSETU_Preview_D1_backup_2026-11-26.sql`, 177,637 bytes; SQLite loaded it in an isolated in-memory database for inspection.
- Current side: current Preview D1 `sqlite_master` and the committed snapshot `recovery/preview-d1-schema-snapshot.sql`.
- Worker source: `src/worker.js`.
- The historical export's embedded migration ledger ends at 0025; current Preview ledger reports 0001–0047 applied. The export is not the original migration SQL.

## Corrected object counts

The prior baseline/table-delta reports described the table counts as application-table counts but included the migration ledger in those figures. The corrected classification is:

| Snapshot | All non-internal table objects | Application tables (excluding `d1_migrations` and Cloudflare `_cf_KV`) |
|---|---:|---:|
| Historical backup | 44 | 43 |
| Current Preview | 56 | 54 |

Current Preview also contains 62 explicit indexes and four triggers. Historical backup contains 42 explicit indexes and no triggers.

## Table-definition comparison

All 43 historical application tables still exist in current Preview. Current Preview has 11 additional application tables:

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

Eight existing tables have added columns:

| Table | Added columns |
|---|---|
| `providers` | `qualification`, `experience_years`, `profile_photo_url`, `profile_photo_data` |
| `provider_applications` | `qualification`, `experience_years` |
| `service_requests` | `clinic_id`, `appointment_fee_paise_snapshot`, `appointment_fee_type`, `availability_publication_id`, `availability_revision` |
| `clinics` | `is_verified`, `maps_url` |
| `provider_clinics` | `practice_type`, `followup_fee`, `effective_from`, `effective_to`, `is_active` |
| `provider_availability` | `slot_capacity` |
| `telemedicine_encounters` | `patient_age`, `patient_sex`, `patient_history`, `diagnosis`, `doctor_guidelines_version`, `doctor_acknowledged_at`, `prescription_draft_json`, `follow_up_required`, `follow_up_date`, `record_version` |
| `diagnostic_status_history` | `event_key` |

The new `service_requests` fields include foreign keys:
- `clinic_id` references `clinics(id)` with `ON DELETE SET NULL`.
- `availability_publication_id` references `provider_availability_publications(id)` with `ON DELETE SET NULL`.

Three additional common-table definition changes were found even though their column names did not change:

1. `telemedicine_events.event_type`: the CHECK allow-list expanded from five to ten values, adding clinical-summary, Doctor-guideline acknowledgement, prescription, consultation-version, and prescription-access events.
2. `collection_agent_applications.email`: historical table-level `UNIQUE` was removed. Current Preview instead has a partial unique index, `idx_agent_applications_pending_email`, scoped to `status='pending'`. This changes uniqueness semantics and must be attributed to a source migration before reconstructing SQL.
3. `collection_agent_profiles.is_available`: default changed from `1` to `0`.

The remaining common table definitions show no detected CREATE-SQL change after whitespace normalization. The changed definitions above are observed deltas, not migration attribution.

## Index reconciliation

- Historical backup: 42 explicit indexes.
- Current Preview: 62 explicit indexes.
- 21 current indexes are new.
- One historical index is absent: `idx_active_provider_slot`.
- Existing index `idx_telemedicine_events_ref` has only a whitespace/formatting difference in its CREATE statement; its indexed columns are unchanged.

The new indexes are:

- `idx_agent_applications_pending_email`
- `idx_appointment_coordination_updated`
- `idx_availability_one_current_publication`
- `idx_availability_publication_history`
- `idx_availability_publication_sessions_lookup`
- `idx_clinic_closures_date_clinic`
- `idx_clinic_sessions_clinic_weekday`
- `idx_diagnostic_cash_ledger_date`
- `idx_diagnostic_cash_ledger_lab`
- `idx_diagnostic_status_history_event`
- `idx_doctor_schedule_exceptions_clinic_date`
- `idx_doctor_schedule_exceptions_provider_date`
- `idx_provider_availability_clinic_day_active`
- `idx_provider_availability_provider_day_active`
- `idx_provider_clinics_clinic_active`
- `idx_provider_clinics_provider_active`
- `idx_service_requests_availability_publication`
- `idx_service_requests_clinic_date_status`
- `idx_service_requests_global_idempotency`
- `idx_service_requests_provider_date_status`
- `idx_telemedicine_record_versions_request`

The removed `idx_active_provider_slot` was a partial unique index over active provider/date/time bookings. Current Preview has OPD-capacity triggers instead. This is a meaningful enforcement-model change; exact migration attribution remains unproven.

## Trigger validation

Current Preview has these four triggers:

- `trg_service_request_availability_publication_insert`
- `trg_service_request_availability_publication_update`
- `trg_service_request_opd_capacity_insert`
- `trg_service_request_opd_capacity_update`

The two publication triggers validate that the requested appointment is covered by the referenced availability publication and session. The two capacity triggers enforce OPD slot capacity on insert/update.

Read-only live `pragma_table_info` checks confirmed that the columns referenced by these triggers exist in:
- `service_requests`
- `provider_availability_publications`
- `provider_availability_publication_sessions`
- `provider_availability`
- `clinic_sessions`

No historical triggers were present in the 26-Nov export.

## Worker database-reference audit

Static inspection of `src/worker.js` found 533 SQL string literals and 47 distinct referenced table names. Every referenced table exists in the live Preview D1 schema.

Live CREATE definitions were retrieved for all 47 referenced tables. Explicit column lists in INSERT statements and direct column assignments in UPDATE statements were checked against those live definitions; no missing columns were found in that check.

This is not yet a complete column-reference certification: SELECT projections, JOIN predicates, WHERE/HAVING/ORDER BY expressions, dynamic SQL fragments, and every parameterized execution path still require a deeper statement-by-statement check. Do not mark the Worker-to-schema audit closed until that pass is complete.

`src/clinic-availability.js` contains the shared deterministic OPD slot calculation helper and no direct SQL literals; its database access is in Worker handlers.

## Original migration source recovery

The current repository tree has no `migrations/` directory or original migration SQL files. GitHub path history checks for canonical paths `migrations/0001_initial.sql`, `migrations/0025_system_error_diagnostics.sql`, and `migrations/0047_shared_availability_v2_clinic_publication_authority.sql` returned no commits. This does not prove no source archive exists elsewhere; it means the original SQL has not been recovered from this repository's current tree or those canonical path histories.

Do not reconstruct or apply migration SQL from the current schema snapshot alone. Continue searching available historical repositories/archives for original files; reconstruct only when supported by exact schema and migration-order evidence and separately reviewed.

## Remaining migration-recovery work

1. Finish Worker SQL column-reference validation, including SELECT/JOIN/filter/order expressions and dynamic query paths.
2. Validate every current index and trigger definition against Worker assumptions and identify the source migration where evidence exists.
3. Search historical repositories/archives for original migrations 0001–0047.
4. Reconstruct only individually evidenced missing migration files; keep reconstructions clearly labelled and separate from recovered originals.
5. Run migration tests only after the audit/recovery pass is ready for that stage.

No D1 writes, migrations, Worker deployment, Preview deployment, or Production changes were performed.
