# Phase 1 design — legacy diagnostic catalogue bridge

**Status:** design prepared from read-only Preview evidence; no data migration executed.  
**Preview Worker:** version 158  
**D1 migration ledger:** 55 applied records; the repository currently has no SQL migration directory or migration runner.

## Goal

Populate the new Diagnostic Centre Platform from the existing active diagnostic test catalogue without changing any historical booking, centre identity, price, discount, fulfilment choice or patient record. The new platform remains the authoritative source for all new patient bookings after the catalogue and schedules pass acceptance.

## Existing schema already provides a compatibility bridge

The live `diagnostic_centre_services` table already contains:

- `legacy_lab_test_id`
- `legacy_lab_package_id`

It also has unique indexes on each non-null legacy ID. No additional mapping table is needed for test-offer compatibility.

All six current generic offers have both legacy ID columns null. Do not modify them until the explicit matching below is reviewed.

Existing service definition IDs/codes:

| Legacy catalogue ID | Existing generic definition | Action |
|---|---|---|
| `TC-001` — Complete Blood Count (CBC) | `DCS-052361ac-8425-4eff-ba11-9302ba368900` / `BLOOD-TEST` | Reuse |
| `TC-035` — Sputum AFB Smear | `DCS-6414a709-db8f-4b09-8d69-edabb13bdaca` / `SPUTUM-TEST` | Reuse; explicit reviewed mapping despite display-name variation |
| — | `DCS-63421b00-6ee4-4b6d-aabd-b2483aec043b` / `DIGITAL-XRAY` | Keep as a separate Radiology & Imaging definition |

The other 35 active catalogue tests need new generic definitions. All 37 catalogue entries are specimen/laboratory tests and should be reviewed under the existing **Blood tests and Specimen Test** department (`diag-dept-pathology`). Do not create duplicate CBC or Sputum definitions.

## Exact eligible provider scope

Only these four verified and active Diagnostic Centres are eligible for migration:

| Provider ID | Centre | Active legacy tests | Existing generic branch |
|---|---|---:|---|
| `LAB-APOLLO` | APOLLO DIAGNOSTICS | 37 | None; centre-wide offer until branch details are reviewed |
| `LAB-LUPIN` | LUPIN DIAGNOSTICS | 37 | None; centre-wide offer until branch details are reviewed |
| `LAB-MLJAIN` | ML JAIN DIAGNOSTICS | 37 | `DCB-fad69110-9f73-43c0-873c-95a14f512c4c` |
| `LAB-ORGAN` | ORGAN DIAGNOSTICS | 37 | `DCB-7b7666f3-c90d-471f-a4af-b293b49f1981` |

Do not migrate or publish the 37 active test rows belonging to `LAB-LALDIGHI`; its provider profile is pending and inactive.

## Offer migration arithmetic

- 37 canonical tests × 4 verified centres = 148 eligible legacy offers.
- Four offers already have an equivalent generic offer: CBC and Sputum AFB at ML JAIN and ORGAN.
- Link those four legacy IDs to the existing generic offers using `legacy_lab_test_id`. Preserve the current generic price, discount, fulfilment flags, branch and publication state. The old and new values differ; the new platform's existing values are authoritative.
- Create 144 additional generic offers for the remaining legacy test rows: 37 each for APOLLO and LUPIN, plus 35 each for ML JAIN and ORGAN.
- Add 35 generic service definitions; retain the existing CBC, Sputum and X-ray definitions. The resulting generic catalogue will contain 38 definitions and 150 offers (144 new drafts plus the six existing offers).

### Price and fulfilment handling

Among the 148 eligible legacy offers, 143 are price-on-request and five have numeric prices. Two of the price-on-request rows are the Sputum AFB rows already represented by generic offers; two numeric CBC rows are also already represented. Therefore the 144 new offers comprise 141 price-on-request rows and three numeric-price rows.

Preview version 158 adds explicit price-on-request support to the Admin offer create/edit UI and API. The nullable `price_paise` field must remain NULL for price-on-request. A blank numeric input must never become ₹0. A null-price offer remains visible as price-on-request but cannot enter priced checkout.

For the four existing generic offers, do not copy legacy price, discount or fulfilment flags over the current generic values. For the 144 new offers, copy the legacy source price (including NULL), discount and home-collection flag into **draft, pending, inactive** generic offers. Centre Visit eligibility and branch ownership must be reviewed by Admin before publication; do not publish on a guessed capability.

## Draft and publication rules

- New definitions are active catalogue definitions but should not make offers patient-visible by themselves.
- New offers begin as `publication_status='draft'`, `verification_status='pending'`, `is_active=0`.
- The four matched existing offers retain their current state and prices; only their legacy IDs are linked after the mapping is approved.
- The two X-ray offers remain unchanged and have no legacy test ID.
- No offer is made patient-bookable until its centre, branch (where applicable), fulfilment methods, price state and schedule have been reviewed and published.

## Schedule requirement

The generic schedule model is per service offer and fulfilment method. There are currently zero generic schedule publications. Branch operating hours at ML JAIN and ORGAN do not automatically make generic offers bookable. The existing legacy schedule publications apply only to ORGAN and are not interchangeable with generic schedule publications.

Before migrating 144 offers, implement and test either:

1. an Admin-controlled bulk schedule publication that applies reviewed branch/centre operating days and time ranges to all eligible offers for a selected fulfilment method; or
2. a reviewed branch-level schedule inheritance model.

The patient booking UI must continue to show no bookable availability for an offer/method until a real generic schedule is published. Do not create a time-slot grid; keep the Admin/patient-facing schedule experience to days, dates, opening/closing times and optional capacity.

## Patient cutover gates

1. All 37 definitions are mapped once, with no duplicate service codes.
2. All 148 eligible legacy offers have exactly one generic offer mapping; the four existing generic offers are linked, not duplicated.
3. The 37 Laldighi rows remain unpublished.
4. All 144 new offers remain drafts until reviewed; NULL prices remain NULL.
5. Existing six generic offer prices and discounts are unchanged.
6. Generic schedule publication and availability work for each supported method.
7. Patient Featured Laboratories, Featured Offers, Search Tests, cart and checkout use generic data only; no legacy catalogue fallback is used for new bookings.
8. One-centre-per-cart remains enforced.
9. The same generic booking reference is verified through Admin service requests, cash reconciliation, Diagnostic Centre dashboard, Agent assignment/dashboard, booking completion and patient tracking.
10. Legacy APIs/tables remain read-only compatibility for historical bookings until dependency scans and end-to-end acceptance pass.

## Migration execution gate

The repository has no recoverable SQL migration directory or migration runner, although Preview D1 reports 55 applied migrations. Reconstruct and review the migration source/ledger process first. The SQL/data bridge must be idempotent and previewed against the exact 148 eligible rows before any D1 write. Do not apply a migration or run an import against Preview D1 until the reviewed SQL, row counts, duplicate checks and rollback/recovery plan are approved.

## Explicit non-actions

- No Preview D1 records were written by this design work.
- No legacy price, discount, package, patient or booking data was changed.
- No Laldighi records were promoted.
- No Production resource was changed.
- The 30 inactive legacy packages remain inactive and preserved.
