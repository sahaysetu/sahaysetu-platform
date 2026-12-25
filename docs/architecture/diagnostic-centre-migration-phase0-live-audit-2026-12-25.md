# Diagnostic Centre Platform migration — Phase 0 live audit

**Audit date:** 2026-12-25 (Asia/Kolkata)  
**Repository:** `sahaysetu/sahaysetu-platform`, default branch `main`  
**Audited source baseline:** `c843e2b8ef234fa78e21db5b2c6b7eead4346761`  
**Preview Worker:** `sahaysetu-platform-preview`  
**Current Preview version after static-asset repair:** `44b31c09-ff2b-4d95-8d19-bf116ae15a73` (version 158)  
**Preview D1:** `c165200b-6ce6-4465-93ba-22da0b30a0bf`

## Executive finding

The Diagnostic Centre Platform is a working additive backend foundation, but it is not yet the single source of truth for the patient diagnostic journey. The patient homepage still reads its featured laboratory cards and featured offers from legacy diagnostics endpoints. Search Tests currently queries both the legacy test catalogue and the new generic service catalogue. The cart and booking UI still supports two separate item/booking paths.

The new generic booking path is connected to shared operational records (service requests, diagnostic orders, generic order-item snapshots, schedule reservations and home-collection jobs). Admin service requests, cash reconciliation, laboratory dashboard, collection-agent dashboard and patient tracking contain queries that can read generic order items. This is useful integration groundwork, but no generic service booking has yet been recorded in Preview, so end-to-end fulfilment has not been demonstrated.

## Live Preview evidence

All database checks below were read-only. D1 query metadata reported `changed_db=false` and `rows_written=0`.

| Data / state | Live Preview finding |
|---|---:|
| D1 migration ledger | 55 records |
| Active canonical legacy diagnostic test catalogue | 37 |
| Active legacy centre-specific test rows (`lab_tests`, including inactive provider) | 185 |
| Active test offers at verified, active centres | 148 (37 each at Apollo, Lupin, ML Jain and Organ) |
| Active verified-centre offers marked price-on-request | 143 of 148 (Apollo 35, Lupin 37, ML Jain 36, Organ 35) |
| Active verified-centre offers with a numeric price | 5 of 148 |
| Active test rows attached to pending/inactive Laldighi profile | 37 (must not be republished) |
| Legacy package records | 30, all inactive |
| Generic diagnostic departments | 6 |
| Generic service definitions | 3 |
| Generic centre service offers | 6 |
| Centres represented in generic offers | 2 (ML JAIN DIAGNOSTICS and ORGAN DIAGNOSTICS) |
| Verified active generic branches | 2 |
| Generic service schedule publications | 0 |
| Generic order service items | 0 |
| Diagnostic service requests | 1 (confirmed) |
| Collection jobs | 0 |
| Diagnostic cash ledger rows | 0 |

All six generic offers are active, verified and published. However, their supported fulfilment flags do not make them bookable by themselves: the generic availability API requires a published generic schedule.

### Scheduling evidence

- The two saved generic branch records contain operating hours:
  - ML JAIN DIAGNOSTICS: all seven weekdays, 09:00–15:00.
  - ORGAN DIAGNOSTICS: Monday–Saturday, 08:00–15:00.
- The legacy schedule family has four publication records (two current published revisions and two superseded revisions), all for ORGAN DIAGNOSTICS. The current legacy publications contain 11 weekday schedule sessions.
- The new `diagnostic_service_schedule_publications` table has zero rows.
- Read-only availability requests against real published generic offers returned HTTP 404 for the tested centre-visit and home-collection combinations, with the message that the service is not available for the selected date and fulfilment method.

**Consequence:** do not switch the patient booking journey to generic-only until generic schedules are published and verified for every offer/method intended to be bookable. Do not infer a schedule solely from an offer's `supports_*` flag.

## Patient frontend call-chain findings

The current patient homepage still uses legacy endpoints:

| Patient UI area | Current source |
|---|---|
| Featured laboratory cards | `GET /api/v1/labs` |
| Featured laboratory/test pins | `GET /api/v1/featured-diagnostics` |
| Featured test offers | `GET /api/v1/featured-diagnostics` |
| Browse tests inside a laboratory card | `GET /api/v1/labs/:id/tests` |
| Browse packages | `GET /api/v1/lab-packages?labId=...` |
| Search Tests | Calls both `GET /api/v1/diagnostic-tests/search` and `GET /api/v1/diagnostic-services/search` |
| Legacy pathology cart | `/api/v1/account/diagnostic-cart` |
| Generic service cart | `/api/v1/account/diagnostic-service-cart` |
| Legacy diagnostic submission | `POST /api/v1/requests` |
| Generic service submission | `POST /api/v1/diagnostic-services/book` |

Live API checks confirmed that the legacy featured endpoint returns two featured centres and two featured offers. The legacy laboratory directory returns four centres. The generic catalogue search returns six offers in total (two matching CBC). Therefore the screenshot's featured cards/offers are still being supplied by the legacy catalogue, not the new platform.

The 30 legacy package rows are currently all inactive. They must remain preserved, but they are not an active patient-facing migration blocker unless packages are reactivated or explicitly brought back into scope. Of the 185 active legacy test rows, 148 belong to the four verified, active centres (37 each at Apollo, Lupin, ML Jain and Organ); the remaining 37 belong to Laldighi Medical Centre, whose provider profile is pending and inactive. Those 37 must not be republished by the migration. Of the 148 verified-centre offers, 143 are currently price-on-request and only five have numeric prices. The generic offer UI/API can display a null price as price-on-request, but the current Admin create/edit handler converts a blank price to zero instead of supporting an explicit price-on-request state. That Admin capability must be fixed before migrating the 143 records.

## Backend call-chain findings

The generic booking handler writes into the shared operational model:

1. `service_requests` booking header.
2. `diagnostic_orders` operational/fulfilment header.
3. `diagnostic_order_service_items` immutable generic service, price, discount and requirement snapshots.
4. `diagnostic_service_schedule_reservations` capacity reservations.
5. `collection_jobs` for home-collection bookings.
6. `diagnostic_status_history` and audit log events.

Existing downstream handlers have generic-item support:

- Admin service requests include generic item names via `diagnostic_order_service_items`.
- Admin cash reconciliation reads the shared `diagnostic_orders` header and includes generic item names.
- Laboratory account dashboard merges generic service items into the displayed order items.
- Collection-agent dashboard includes generic service names and uses shared collection jobs.
- Patient tracking returns generic service items and their preparation instructions.
- The laboratory status workflow and cash confirmation use the shared diagnostic order/tracking/payment records.

These are source-level integration findings, not proof of a successful generic end-to-end booking. The generic booking count is currently zero. A controlled test booking must be performed against a dedicated test fixture or approved test record before the new path is accepted.

## Preview asset incident and repair

During the audit, the current version 156 asset manifest was found to omit `/app.js`. The Preview homepage consequently returned HTML for that JavaScript request and raised `SyntaxError: Unexpected token '<'`.

This was repaired in Preview version 157 by restoring the repository's `public/app.js` asset and re-attaching the complete 23-path asset manifest while preserving the current Admin assets and Worker source. Version 158 then added explicit price-on-request support to the Diagnostic Centre offer create/edit form and API. No D1 migration or D1 write was performed.

Cloudflare Browser Rendering verification after repair confirmed:

- Homepage HTTP 200.
- `/app.js` HTTP 200 with `application/javascript` content type.
- `app.js` returned JavaScript (237,638 characters) and passed a browser syntax parse.
- Two featured laboratory cards and two featured test-offer cards rendered.
- No browser page errors or console errors were reported.

Those rendered featured cards/offers are still legacy-backed, as described above.

Version 158 adds an explicit **Price on request** control to new and edited generic offers. The Worker now preserves a null `price_paise`, rejects an empty numeric price when that control is not selected, and continues to prevent null-price offers from entering priced checkout. The offer table labels null values as **Price on request**. Regression assertions were added for Admin offer create/edit and the booking guard. Admin JavaScript and Worker source passed static syntax parsing, and the Preview deployment metadata confirms version 158 is at 100%. Cloudflare Browser Rendering subsequently returned a rate-limit response, so the version-158 browser interaction check remains pending; no claim of browser verification is made for that feature.

## Logs and build verification limits

- A Cloudflare Workers Observability query for the string `diagnostic` over the preceding 24 hours returned zero matching events. This is not evidence that no errors occurred; it means no matching telemetry events were available from that query.
- The Cloudflare Builds API reported no build configuration associated with `sahaysetu-platform-preview`. No build was triggered.
- No GitHub Actions workflow was run.
- Browser Rendering and read-only D1/API checks were used for this audit.

## Migration gaps

1. **Catalogue coverage:** the generic catalogue has only three definitions and six offers, compared with 37 active canonical legacy test names and 148 active offers at verified centres. Two generic centres are represented; the patient directory currently returns four verified legacy centres. The 37 active test rows attached to pending/inactive Laldighi must not be republished.
2. **Department mapping:** the generic department taxonomy exists (six departments), but the 37 canonical tests need reviewed mappings to those departments before they are exposed through the new catalogue.
3. **Branch and offer mapping:** preserve each existing provider/test ID through an explicit compatibility mapping. Do not map by fuzzy name alone or invent centre-specific prices, fulfilment support or branch ownership.
4. **Price-on-request support:** implemented in Preview version 158 and regression assertions added. The migration must preserve null prices and must not coerce blank Admin fields to ₹0. Existing generic prices also differ from legacy values for overlapping services (for example, CBC and Sputum AFB), so the migration must not overwrite the new platform's already-entered price/discount values.
5. **Schedules:** generic schedule publications must be created and tested. The generic schedule API is per service offer and per fulfilment method; branch operating hours do not automatically make an offer bookable. A reviewed bulk-publish workflow or branch-level schedule inheritance is needed before scaling to the full catalogue. Existing branch hours and legacy schedules are source evidence for an Admin-reviewed migration, not automatic permission to publish availability.
6. **Packages:** all 30 legacy package records are inactive. Preserve them; do not reactivate or migrate them without a separate product decision.
7. **Single patient path:** after coverage and schedules pass acceptance, make the generic catalogue/cart/booking path authoritative for all new diagnostic bookings. Keep legacy read compatibility for historical bookings.
8. **End-to-end verification:** verify Admin coordination, cash reconciliation, centre status/report workflow, home collection assignment, agent milestones, completion and patient tracking using the same generic booking reference.
9. **Migration source and documentation drift:** the live D1 ledger contains 55 entries, but the current repository tree has no SQL migration directory and `package.json` has no migration runner or Cloudflare Build configuration. Earlier architecture notes also describe generic migrations and routes as not yet applied/deployed. Reconstruct and review the migration source before authoring or applying another D1 migration; reconcile the old notes with the live ledger and Preview version.

## Safe implementation sequence

1. Freeze the current Preview baseline and preserve the existing legacy tables/records.
2. Reconstruct and review the missing migration source/ledger process before adding a new D1 schema change.
3. Build an explicit mapping from the 37 canonical test catalogue records to reviewed generic service definitions/departments.
4. Map each active legacy centre-specific test offer to a generic offer, preserving provider identity, price, discount, fulfilment flags, activity state and offer history. Use a compatibility mapping table rather than changing historical IDs.
5. Review branch coverage and implement a controlled bulk schedule publisher or branch-level schedule inheritance from Admin-approved hours/windows. Keep the patient booking UI unavailable for an offer/method until a real schedule is published.
6. Add the patient-facing featured-centre/featured-offer read model on the new platform and switch homepage cards to it.
7. Switch Search Tests to generic-only after all active offers are represented and searchable. Preserve the one-centre-per-cart rule and existing login/create-account overlay.
8. Make all new bookings use the generic booking endpoint and verify the same reference across Admin, cash, centre, agent and tracking workflows.
9. Retain legacy APIs/tables as read-only compatibility for historical requests until dependency scans and acceptance tests prove they are no longer required. Retire redundant code only after that gate passes.

## Explicit non-actions

- No D1 rows were changed and no migration was applied during the audit.
- No historical booking, price, cash or patient record was deleted or rewritten.
- No Production Worker, Production D1, secret, binding or Worker configuration was changed.
- No GitHub Actions workflow was triggered.
- No automated commission settlement or payout functionality is in scope.
- Email verification remains deferred until the final product-completion stage.
