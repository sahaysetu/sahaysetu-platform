# Deployed SAHAYSETU Preview baseline manifest — 2026-12-21

## Purpose and preservation rule

This is the read-only reference baseline for the recovery reconciliation phase. The deployed Worker and the website it serves are the reference system. The repository is the candidate to reconcile against that system.

**This manifest does not authorize deployment, Worker mutation, D1 writes, migrations, Production changes, PR merge, or GitHub Actions execution.** No secret values were read. D1 inventory queries were SELECT-only and reported zero rows written.

## Capture identity

- Captured: 2026-12-21 (UTC; Cloudflare API capture timestamp 2026-12-21T16:18:29.926Z).
- Cloudflare account: `sahaysetu`
- Account ID: `13c08b52728508bc993b47ad8e352d4c`
- Worker: `sahaysetu-platform-preview`
- Public URL: https://sahaysetu-platform-preview.sahaysetu-recovery.workers.dev/
- Database: `sahaysetu-platform-preview-db`
- D1 database ID: `c165200b-6ce6-4465-93ba-22da0b30a0bf`
- Repository workspace: `sahaysetu/sahaysetu-platform`
- Branch at start of capture: `repair/conditional-batch-integrity`
- Branch HEAD at start of capture: `ff90370344f06041acc4cd64549484fbb8276f6f`
- PR #1: open, draft, unmerged.

## A. Deployed Worker identity

- Deployed version number: **112**
- Version ID: `02bc40a4-1852-460a-a63d-e102a9dbed55`
- Created: `2026-12-17T10:14:50.08304Z`
- Compatibility date: `2026-11-23`
- Usage model: `standard`
- Main module: `worker.js`
- Script ETag reported by version metadata: `e20a81ce33d7677f9432f6eb536c05b84730e7cccc3851162208c81cf6e592de`
- Worker version history endpoint reports **112 total versions**.

### Deployment lineage annotation

Version 112 records:
- Source repository: `https://github.com/sahaysetu2/sahaysetu-platform`
- Source commit: `e98152b7a03af9d04d34f45640a2d80af5bfa7b2`
- PR: #236
- PR URL: `https://github.com/sahaysetu2/sahaysetu-platform/pull/236`
- Message: `PR #236 direct doctor-card consultation chooser; complete PR-head Worker and static assets; Preview candidate only`

The old repository commit and PR both returned GitHub 404 through the connected GitHub access on this capture. Treat that lineage as deployed metadata, not as independently recovered source.

### Deployed bindings and asset behavior

- `ADMIN_SECRET`: secret_text binding exists; secret value intentionally not read.
- `ASSETS`: Workers assets binding.
- `DB`: D1 binding to database ID above.
- SPA not-found handling: `single-page-application`
- Serve assets directly: true
- Worker-first: false
- Asset base path: `/`

## B. Worker module comparison already established

Hashes below are SHA-1 Git-compatible blob hashes for repository files and the extracted complete deployed module bodies, as recorded by the prior complete Worker source comparison.

| Module | Deployed version 112 | Repository main | Repair branch |
|---|---|---|---|
| `worker.js` | 258,570 bytes; `ed741843c034584454c656790fa9e5ae5c07f02c` | `ed27f4a7a97ed0aa94e7bff63b70785558a9c25c` | `a53dd12caea698e48cc02eb88591f369af36f210` |
| `clinic-availability.js` | 4,103 bytes; `2c5cf94cdb30be83014b41b0f805370eb3389e96` | `9d219d4b9da8d7b91a5224fd9a7b6e55686555e7` | `9d219d4b9da8d7b91a5224fd9a7b6e55686555e7` |

**Status:** both deployed modules differ from the recovered repository versions. This is a reconciliation task, not proof that either side is automatically correct.

### Exact deployed source files now preserved

The complete version 112 modules are now stored at:
- `recovery/deployed-worker-v112/worker.js`
- `recovery/deployed-worker-v112/clinic-availability.js`

Both were re-fetched from the repository and compared character-for-character with a fresh Cloudflare Script Content v2 response. Both exact comparisons passed. Their Git blob IDs match the deployed module hashes shown above. The active Worker was not changed.

## C. Live website capture

A fresh read-only Cloudflare Browser Rendering content capture of the public root returned:
- HTTP/API success.
- HTML length: 77,955 characters.
- SHA-256 of returned HTML text: `db9e656c12eae17fae1e9fe251c03d4eb0eca068459a78306871a798b46f38c2`.
- Page title: `SAHAYSETU | Healthcare, connected`.
- Live stylesheet URL: `/styles.css?v=20261205-doctor-security-cascade-fix-2`.

The returned live page source must be retained as the baseline text before making changes. Browser Rendering rate-limited additional page captures during this session; do not retry until the service's stated cooldown has elapsed.

### Previously established live HTML and CSS discrepancies

- Live collection-agent sign-in markup differs from current repair-branch `public/index.html`.
- Live main page uses the stylesheet cache key `20261205-doctor-security-cascade-fix-2`; repair branch uses `20261221-agent-portal-layout-1`.
- Extracted live stylesheet: 131,415 bytes; SHA-1 `892592b8071ea9e780fbd65d36d4a4000e49ba75`.
- Repair-branch `public/styles.css`: 133,298 bytes; Git blob `f9872725146b47fd97c744f1bad6183104e9545c`.
- The live CSS digest is for extracted Browser Rendering CSS text after removing the HTML `<pre>` wrapper and decoding common HTML entities. It is not represented as a Cloudflare asset ETag.

### Live script references observed on the main page

1. `/diagnostics.js?v=1`
2. `/journey-track.js?v=consolidated-1`
3. `/admin-login.js?v=20261130-isolated-1`
4. `/doctor-clinic-workspace.js?v=20261216-2`
5. `/app.js?v=20261216-availability-view-1`
6. `/telemedicine-catalogue.js?v=expanded-catalogue-1`
7. `/telemedicine.js?v=expanded-catalogue-1`
8. `/booking-option-b.js?v=20261125-manual-recovery-1`
9. `/consumer-booking.js?v=consumer-booking-redesign-1`
10. `/doctor-workspace.js?v=20261211-doctor-fullscreen-1`
11. `/doctor-role-router.js?v=20261211-doctor-fullscreen-1`

The references match the repository's script path names, but complete live JavaScript content comparison remains outstanding. The main page's script list is not the complete inventory of every page's scripts.

## D. Binary asset baseline

- Live path: `/sahaysetu-logo.png`
- Live response previously confirmed HTTP 200 and `image/png`.
- Dimensions: 1536 × 1024.
- ETag: `"8ed847b68ed8215453636bddcac7a4d1"`.
- Cache status: HIT.
- Original PNG bytes are **not recovered**. Browser content returned an HTML image-viewer wrapper rather than raw PNG bytes.
- Do not recreate, re-encode, screenshot, substitute, or upload a purported original logo.

Previously scanned local HTML/CSS/JavaScript references found no other explicit image/font-file reference, but dynamically assembled or API-returned assets remain possible.

## E. Live D1 inventory

Read-only `sqlite_master` inventory and migration queries returned:
- Tables: **56**
- Explicit indexes: **62**
- Triggers: **4**
- Migration ledger entries: **47**
- Migration sequence: continuous `0001` through `0047`
- Live D1 size reported by Cloudflare: 909,312 bytes.
- The migration query reported 47 rows read and zero rows written.
- The schema inventory query reported 304 rows read and zero rows written.

### Table names

`_cf_KV`, `account_recovery_requests`, `appointment_coordination`, `audit_logs`, `auth_attempts`, `auth_sessions`, `clinic_closures`, `clinic_sessions`, `clinics`, `collection_agent_applications`, `collection_agent_profiles`, `collection_job_history`, `collection_jobs`, `d1_migrations`, `diagnostic_cart_items`, `diagnostic_carts`, `diagnostic_cash_ledger`, `diagnostic_order_items`, `diagnostic_orders`, `diagnostic_reports`, `diagnostic_status_history`, `diagnostic_test_catalogue`, `doctor_schedule_exceptions`, `homepage_featured_diagnostics`, `lab_package_tests`, `lab_packages`, `lab_tests`, `password_recovery_attempts`, `password_recovery_codes`, `password_reset_attempts`, `password_reset_requests`, `password_reset_tokens`, `patient_addresses`, `privacy_requests`, `provider_applications`, `provider_availability`, `provider_availability_publication_sessions`, `provider_availability_publications`, `provider_availability_revisions`, `provider_clinics`, `provider_documents`, `provider_telemedicine_fees`, `providers`, `retention_events`, `service_requests`, `staff_accounts`, `staff_password_reset_tokens`, `staff_sessions`, `system_error_logs`, `telemedicine_consents`, `telemedicine_encounters`, `telemedicine_events`, `telemedicine_fee_settings`, `telemedicine_record_versions`, `telemedicine_sessions`, `users`.

### Explicit index names

`idx_account_recovery_requests_email_time`, `idx_account_recovery_requests_staff`, `idx_account_recovery_requests_status_time`, `idx_agent_applications_pending_email`, `idx_agent_applications_status`, `idx_agent_profiles_availability`, `idx_applications_status`, `idx_appointment_coordination_updated`, `idx_auth_attempts_email_time`, `idx_availability_one_current_publication`, `idx_availability_provider`, `idx_availability_publication_history`, `idx_availability_publication_sessions_lookup`, `idx_clinic_closures_date_clinic`, `idx_clinic_sessions_clinic_weekday`, `idx_collection_history_request`, `idx_collection_jobs_agent`, `idx_collection_jobs_status_date`, `idx_diagnostic_cart_items_user`, `idx_diagnostic_cash_ledger_date`, `idx_diagnostic_cash_ledger_lab`, `idx_diagnostic_cash_payment`, `idx_diagnostic_catalogue_name`, `idx_diagnostic_order_items_request`, `idx_diagnostic_orders_lab_status`, `idx_diagnostic_reports_request`, `idx_diagnostic_status_history_event`, `idx_diagnostic_status_history_order`, `idx_doctor_schedule_exceptions_clinic_date`, `idx_doctor_schedule_exceptions_provider_date`, `idx_lab_tests_catalogue_lab`, `idx_lab_tests_public`, `idx_password_recovery_attempts_email_time`, `idx_password_reset_attempts_email_time`, `idx_password_reset_tokens_user`, `idx_patient_addresses_one_default`, `idx_patient_addresses_user`, `idx_privacy_requests_status`, `idx_provider_availability_clinic_day_active`, `idx_provider_availability_provider_day_active`, `idx_provider_clinics_clinic_active`, `idx_provider_clinics_provider_active`, `idx_provider_documents_application`, `idx_provider_documents_user`, `idx_providers_public`, `idx_requests_patient_user`, `idx_requests_reference_phone`, `idx_requests_status_date`, `idx_sahaysetu_seed_lab_tests`, `idx_service_requests_address_id`, `idx_service_requests_availability_publication`, `idx_service_requests_clinic_date_status`, `idx_service_requests_global_idempotency`, `idx_service_requests_idempotency`, `idx_service_requests_provider_date_status`, `idx_sessions_expiry`, `idx_sessions_user`, `idx_staff_password_reset_tokens_staff`, `idx_staff_sessions_token`, `idx_system_error_logs_occurred`, `idx_telemedicine_events_ref`, `idx_telemedicine_record_versions_request`.

### Trigger names

- `trg_service_request_availability_publication_insert`
- `trg_service_request_availability_publication_update`
- `trg_service_request_opd_capacity_insert`
- `trg_service_request_opd_capacity_update`

### Migration names in live ledger

```text
0001_initial.sql
0002_marketplace_operations.sql
0003_email_password_auth.sql
0004_diagnostics_reports.sql
0005_scheduling_telemedicine.sql
0006_provider_documents.sql
0007_packages_privacy_telemedicine.sql
0008_home_collection_operations.sql
0009_staff_roles_agents_history.sql
0010_diagnostics_marketplace.sql
0011_berhampore_diagnostics_catalogue.sql
0012_collection_agent_operations.sql
0013_diagnostic_order_items.sql
0014_correct_unverified_lab_seed.sql
0015_patient_diagnostic_carts.sql
0016_patient_checkout_foundation.sql
0017_password_recovery_codes.sql
0018_email_password_reset.sql
0019_manual_account_recovery.sql
0020_service_request_addresses.sql
0021_diagnostic_cash_collection.sql
0022_diagnostic_tracking_workflows.sql
0023_staff_account_recovery.sql
0024_homepage_featured_diagnostics.sql
0025_system_error_diagnostics.sql
0026_diagnostic_live_event_ledger.sql
0027_link_precreated_laboratory_accounts.sql
0028_global_booking_idempotency.sql
0029_correct_apollo_seed_name.sql
0030_whatsapp_telemedicine_prescriptions.sql
0031_telemedicine_prescription_access_audit.sql
0032_doctor_experience_years.sql
0033_clinic_operations_v1.sql
0034_clinic_verification_and_appointment_location.sql
0035_appointment_manual_coordination.sql
0036_opd_slot_capacity_guards.sql
0037_opd_full_slot_capacity_guards.sql
0038_admin_profile_photo_and_clinic_maps_url.sql
0039_doctor_profile_photo_data.sql
0040_admin_telemedicine_fee_setting.sql
0041_doctor_telemedicine_fee_and_appointment_price_snapshot.sql
0042_doctor_self_service_telemedicine_fee_dates.sql
0043_provider_availability_revisions.sql
0044_shared_availability_publications_v2.sql
0045_backfill_shared_availability_v2.sql
0046_shared_availability_capacity_guards.sql
0047_shared_availability_v2_clinic_publication_authority.sql
```

### Exact live schema comparison — verified

A complete read-only comparison was subsequently performed between all live `sqlite_master` objects and the repository snapshot, comparing object names and normalized SQL definitions.

- Live: 56 tables, 62 explicit indexes, 4 triggers.
- Snapshot: 56 tables, 62 explicit indexes, 4 triggers.
- Missing live objects in snapshot: **0**.
- Snapshot-only objects: **0**.
- SQL definition differences: **0**.

All four trigger definitions also matched after parsing the complete trigger bodies through their outer `END;` (the earlier preliminary comparison had stopped at an inner `CASE END;` and therefore produced a false difference).

**Correction to preliminary recovery notes:** the claim that six indexes were absent from the current repository snapshot was incorrect. All six named indexes are present and their definitions match the live D1 objects.

The snapshot is therefore a verified current-schema artifact. It is still not the original migration history. Original migration SQL files 0001–0047 remain unrecovered; the live ledger provides names and timestamps only.

## F. Repository-side baseline files

At the start-of-capture branch HEAD:
- `public/index.html`: Git blob `f403d9b6ca22f25b3a3291bb33f368e5f44ed5d8`, 78,330 characters.
- `public/styles.css`: Git blob `f9872725146b47fd97c744f1bad6183104e9545c`, 133,298 characters.
- `package.json`: Git blob `167153688de0d42627e15ee56ea988783cb8dd1e`.
- `wrangler.jsonc`: Git blob `2b1ab24dca3ce2624da6de0e8038429e533292e7`.
- Reconstructed package scripts include `check:worker`, `check:frontend`, `check`, `test`, and `verify`; these are not claimed to be original build configuration.
- Wrangler config points to `src/worker.js`, the Preview Worker name, the captured compatibility date, the `public` assets directory and the captured D1 ID.

## G. Known verification state

- Earlier static harness: 51/51 test callbacks passed; not native Node test-runner execution.
- Earlier JavaScript syntax parse: 17/17 passed.
- Earlier prepared-statement placeholder/bind scan: 473 statements, zero count mismatches.
- Native `npm run verify` has not been run.
- No GitHub Actions run/status check has been started for the current repair checkpoint.
- No role-based Preview acceptance has been completed.

## H. Initial reconciliation register

| Component | Baseline evidence | Repository comparison | Status | Next action |
|---|---|---|---|---|
| Worker `worker.js` | Version 112, 258,570 bytes, deployed hash above | Different on main and repair branch | Mismatch confirmed | Recover historical source and classify semantic diff |
| Worker `clinic-availability.js` | Version 112, 4,103 bytes, deployed hash above | Different on main and repair branch | Mismatch confirmed | Recover historical source and classify semantic diff |
| Main HTML | Live content hash and length above | Repair-branch file differs in length, CSS query and agent login markup | Mismatch confirmed | Capture all page HTML and compare normalized/raw bytes |
| Other HTML pages | Not yet recaptured in this pass | Files exist in repository | Incomplete | Capture live `admin.html`, `admin-centre.html`, `prescription.html` |
| Main CSS | Live extracted digest/length above | Repair branch differs | Mismatch confirmed | Obtain stable raw asset bytes and full diff |
| Admin CSS | Live body not recaptured in this pass | Repository file exists | Incomplete | Capture and compare |
| JavaScript | Main page references enumerated | Paths align; content hashes not yet compared | Incomplete | Compare every script on every page |
| Logo | Live HTTP 200, PNG, 1536×1024, ETag above | Original bytes absent | Blocked | Find raw asset export or original deployment artifact |
| Other assets | No explicit references in inspected local source | Dynamic/API-returned assets not ruled out | Incomplete | Crawl pages and inspect network/resource URLs |
| D1 tables | 56 live tables enumerated | All 56 present | Exact SQL definition match | Preserve snapshot and recover migration origins |
| D1 indexes | 62 live indexes enumerated | All 62 present | Exact SQL definition match | Recover migration origins; preserve snapshot |
| D1 triggers | Four live triggers enumerated | All four present | Exact SQL definition match | Preserve snapshot and recover migration origins |
| Migration ledger | 47 exact names enumerated | Original SQL absent | History metadata present; source missing | Recover SQL from history/artifacts and verify checksums |
| Build config | Live Worker metadata captured | Package/Wrangler reconstructed | Unverified | Recover lockfile/toolchain and establish deterministic build |
| Native tests | Not run | Static harness only | Pending | Restore shell/local verification without Actions minutes |
| Role acceptance | Not completed | Prior audits exist | Blocked by recovery gates | Resume after reconciliation passes |

## I. Immediate next work

1. Preserve this manifest as the baseline record.
2. Complete for version 112: preserve the exact deployed Worker modules in `recovery/deployed-worker-v112/` and verify character-for-character; continue historical-source recovery and semantic comparison before proposing any source change.
3. Capture all live HTML pages and all linked JS/CSS bodies after Browser Rendering rate limits clear.
4. Recover the original logo from the original asset package or another byte-preserving source.
5. Export the complete D1 `sqlite_master` definitions and compare them object-by-object to the repository snapshot.
6. Recover migration SQL 0001–0047 from historical source/artifacts; construct an offline replay only.
7. Restore and execute a reproducible build/test process without GitHub Actions.
8. Resume role-based acceptance only after the above gates pass.

**No deployed resource was modified by this capture.**
