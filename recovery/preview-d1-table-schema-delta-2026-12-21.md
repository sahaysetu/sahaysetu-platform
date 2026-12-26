# Preview D1 table-by-table schema delta — historical backup vs current

Date: 2026-12-21
Related baseline: `recovery/preview-d1-migration-reconciliation-baseline-2026-12-21.md`

## Safety

All Preview D1 access in this comparison was read-only. The 26-Nov-2026 SQL backup was loaded into an isolated in-memory SQLite database for schema inspection. No rows from that backup were copied into the repository. No D1 writes, migrations, resets, Worker deployment, or Production changes occurred.

## Comparison method

- Historical side: CREATE statements parsed by SQLite from Library file `SAHAYSETU_Preview_D1_backup_2026-11-26(1).sql`, whose embedded migration ledger ends at 0025.
- Current side: live Preview D1 `sqlite_master` CREATE statements, read directly through the D1 query API.
- Compared table names and top-level declared column names for every application table present in both snapshots.
- Constraints, defaults, indexes and triggers remain separate comparison dimensions; matching column names alone is not proof of full table equivalence.

## Results

### Tables

- 44 historical application tables (excluding `d1_migrations`).
- 55 current application tables.
- 11 current application tables are new relative to the historical backup:
  `appointment_coordination`, `clinic_closures`, `clinic_sessions`, `diagnostic_cash_ledger`, `doctor_schedule_exceptions`, `provider_availability_publication_sessions`, `provider_availability_publications`, `provider_availability_revisions`, `provider_telemedicine_fees`, `telemedicine_fee_settings`, `telemedicine_record_versions`.
- No historical application table was missing from current Preview.

### Column additions on tables that already existed in the historical backup

| Table | Added current columns |
|---|---|
| `providers` | `qualification`, `experience_years`, `profile_photo_url`, `profile_photo_data` |
| `provider_applications` | `qualification`, `experience_years` |
| `service_requests` | `clinic_id`, `appointment_fee_paise_snapshot`, `appointment_fee_type`, `availability_publication_id`, `availability_revision` |
| `clinics` | `is_verified`, `maps_url` |
| `provider_clinics` | `practice_type`, `followup_fee`, `effective_from`, `effective_to`, `is_active` |
| `provider_availability` | `slot_capacity` |
| `telemedicine_encounters` | `patient_age`, `patient_sex`, `patient_history`, `diagnosis`, `doctor_guidelines_version`, `doctor_acknowledged_at`, `prescription_draft_json`, `follow_up_required`, `follow_up_date`, `record_version` |
| `diagnostic_status_history` | `event_key` |

For the other 35 common application tables, the comparison found no added or removed top-level column names. Their CREATE SQL can still differ through constraints, defaults or other definition changes; those require the next pass.

### Indexes and triggers

- Historical backup: 42 explicit indexes.
- Current Preview: 62 explicit indexes.
- Historical backup: no triggers.
- Current Preview: four triggers:
  - `trg_service_request_availability_publication_insert`
  - `trg_service_request_availability_publication_update`
  - `trg_service_request_opd_capacity_insert`
  - `trg_service_request_opd_capacity_update`

Index and trigger definitions are directly available from the respective schema snapshots. Exact attribution to migrations 0026–0047 is not possible from the ledger alone.

## Interpretation (not migration-source proof)

The additions are consistent with the subjects named by later applied migrations: Doctor qualification/experience, clinic operations and coordination, appointment snapshots, telemedicine fee and record lifecycle, diagnostic cash/event tracking, and shared availability V2. This is a schema-delta observation only. It does not prove which migration introduced each individual field or index.

## Next exact action

Continue with a definition-level comparison of the 35 common tables whose column names did not change, plus constraints/defaults/FKs on the eight altered tables. Then validate every Worker SQL column/table reference against current Preview schema. Do not generate or apply replacement migrations until exact source SQL is found or a reviewed reconstruction is separately approved.
