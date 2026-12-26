# Preview D1 migration ledger (read-only inventory)

Database: `sahaysetu-platform-preview-db`
Database ID: `c165200b-6ce6-4465-93ba-22da0b30a0bf`

This inventory was read from the existing Preview D1 `d1_migrations` table. It records which migrations the database reports as applied. It is **not** a copy of the migration SQL files and must not be used as a substitute for those files.

| # | Migration | Applied at (UTC database timestamp) |
|---:|---|---|
| 0001 | `0001_initial.sql` | 2026-12-12 18:21:28 |
| 0002 | `0002_marketplace_operations.sql` | 2026-12-12 18:21:28 |
| 0003 | `0003_email_password_auth.sql` | 2026-12-12 18:21:29 |
| 0004 | `0004_diagnostics_reports.sql` | 2026-12-12 18:21:29 |
| 0005 | `0005_scheduling_telemedicine.sql` | 2026-12-12 18:21:29 |
| 0006 | `0006_provider_documents.sql` | 2026-12-12 18:21:30 |
| 0007 | `0007_packages_privacy_telemedicine.sql` | 2026-12-12 18:21:30 |
| 0008 | `0008_home_collection_operations.sql` | 2026-12-12 18:21:30 |
| 0009 | `0009_staff_roles_agents_history.sql` | 2026-12-12 18:21:31 |
| 0010 | `0010_diagnostics_marketplace.sql` | 2026-12-12 18:21:31 |
| 0011 | `0011_berhampore_diagnostics_catalogue.sql` | 2026-12-12 18:21:32 |
| 0012 | `0012_collection_agent_operations.sql` | 2026-12-12 18:21:32 |
| 0013 | `0013_diagnostic_order_items.sql` | 2026-12-12 18:21:33 |
| 0014 | `0014_correct_unverified_lab_seed.sql` | 2026-12-12 18:21:33 |
| 0015 | `0015_patient_diagnostic_carts.sql` | 2026-12-12 18:21:33 |
| 0016 | `0016_patient_checkout_foundation.sql` | 2026-12-12 18:21:34 |
| 0017 | `0017_password_recovery_codes.sql` | 2026-12-12 18:21:34 |
| 0018 | `0018_email_password_reset.sql` | 2026-12-12 18:21:34 |
| 0019 | `0019_manual_account_recovery.sql` | 2026-12-12 18:21:35 |
| 0020 | `0020_service_request_addresses.sql` | 2026-12-12 18:21:35 |
| 0021 | `0021_diagnostic_cash_collection.sql` | 2026-12-12 18:21:35 |
| 0022 | `0022_diagnostic_tracking_workflows.sql` | 2026-12-12 18:21:36 |
| 0023 | `0023_staff_account_recovery.sql` | 2026-12-12 18:21:36 |
| 0024 | `0024_homepage_featured_diagnostics.sql` | 2026-12-12 18:21:36 |
| 0025 | `0025_system_error_diagnostics.sql` | 2026-12-12 18:21:37 |
| 0026 | `0026_diagnostic_live_event_ledger.sql` | 2026-12-12 18:21:37 |
| 0027 | `0027_link_precreated_laboratory_accounts.sql` | 2026-12-12 18:21:37 |
| 0028 | `0028_global_booking_idempotency.sql` | 2026-12-12 18:21:38 |
| 0029 | `0029_correct_apollo_seed_name.sql` | 2026-12-12 18:21:38 |
| 0030 | `0030_whatsapp_telemedicine_prescriptions.sql` | 2026-12-12 18:21:38 |
| 0031 | `0031_telemedicine_prescription_access_audit.sql` | 2026-12-12 18:21:39 |
| 0032 | `0032_doctor_experience_years.sql` | 2026-12-12 18:21:39 |
| 0033 | `0033_clinic_operations_v1.sql` | 2026-12-12 18:21:39 |
| 0034 | `0034_clinic_verification_and_appointment_location.sql` | 2026-12-12 18:21:40 |
| 0035 | `0035_appointment_manual_coordination.sql` | 2026-12-12 18:21:40 |
| 0036 | `0036_opd_slot_capacity_guards.sql` | 2026-12-12 18:21:40 |
| 0037 | `0037_opd_full_slot_capacity_guards.sql` | 2026-12-12 18:21:41 |
| 0038 | `0038_admin_profile_photo_and_clinic_maps_url.sql` | 2026-12-14 08:10:17 |
| 0039 | `0039_doctor_profile_photo_data.sql` | 2026-12-14 14:33:50 |
| 0040 | `0040_admin_telemedicine_fee_setting.sql` | 2026-12-15 08:04:46 |
| 0041 | `0041_doctor_telemedicine_fee_and_appointment_price_snapshot.sql` | 2026-12-15 10:24:30 |
| 0042 | `0042_doctor_self_service_telemedicine_fee_dates.sql` | 2026-12-15 18:30:02 |
| 0043 | `0043_provider_availability_revisions.sql` | 2026-12-16 11:13:58 |
| 0044 | `0044_shared_availability_publications_v2.sql` | 2026-12-16 18:35:46 |
| 0045 | `0045_backfill_shared_availability_v2.sql` | 2026-12-16 18:35:51 |
| 0046 | `0046_shared_availability_capacity_guards.sql` | 2026-12-16 18:35:55 |
| 0047 | `0047_shared_availability_v2_clinic_publication_authority.sql` | 2026-12-16 19:04:07 |
| 0048 | `0048_diagnostic_schedule_publication.sql` | 2026-12-24 05:38:14 |
| 0049 | `0049_diagnostic_patient_demographics.sql` | 2026-12-24 18:12:12 |
| 0050 | `0050_diagnostic_centre_catalogue_foundation.sql` | 2026-12-24 20:13:29 |

## Recovery status

- 50 applied migration records were observed in the latest read-only Preview D1 ledger check.
- Original SQL files have not yet been recovered.
- This file records ledger metadata only; the 0050 SQL is present in the repository but this ledger is not proof of its exact execution body or command.
- Migrations 0051–0053 were not present in the live ledger at the latest read-only check.
- No SQL was executed and no database rows were changed during the current reconciliation.
- Do not generate replacement migrations from this ledger alone. Recover the exact source SQL or perform a separately reviewed schema-diff reconstruction first.
