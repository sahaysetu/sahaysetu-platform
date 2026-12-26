# SAHAYSETU Diagnostic Centre v1 — Additive Schema Proposal

**Status:** Proposal for review; not executed.  
**Basis:** Read-only inspection of the connected Preview D1 schema and current `main` source.  
**Critical:** This document does not authorize D1 writes, migration execution, Worker deployment, or configuration changes.

## 1. Existing schema constraints that shape the design

The current Preview D1 schema confirms several hard compatibility boundaries:

- `providers.provider_type` permits only `doctor` and `laboratory`.
- `users.role` permits `patient`, `doctor`, and `laboratory`.
- `provider_applications.provider_type` permits only `doctor` and `laboratory`.
- `lab_tests` and `lab_packages` are centre-owned through `lab_id`.
- `diagnostic_orders.lab_id` references `providers(id)`; its collection method is constrained to `visit` or `home`.
- `diagnostic_order_items.lab_test_id` is currently NOT NULL and references `lab_tests(id)`; uniqueness is currently one row per `request_ref, lab_test_id`.
- Existing diagnostic schedule publications are centre-level and collection-method-level, with weekday sessions and capacity.
- `service_requests.care_type` includes `diagnostic`; it also carries patient age and sex fields.
- Existing diagnostic order sample statuses and tracking/payment/report fields are pathology/collection oriented.

These constraints mean a global rename, widening a CHECK constraint in place, or changing existing order-item semantics would be risky. The first schema expansion must be additive.

## 2. Proposed additive entities

Names below are proposals, not existing tables. Final names and keys must be checked against the complete schema and source dependency map before creating migrations.

### 2.1 `diagnostic_centre_branches`

Purpose: represent physical branches without changing the existing centre/provider identity.

Proposed fields:
- `id` primary key
- `provider_id` FK to `providers(id)`
- `branch_code`, `name`
- address/locality/contact fields
- `is_active`, verification state, timestamps

Rule: an existing centre with no branch records continues to operate as its current single location. Do not require a branch selection for legacy bookings.

### 2.2 `diagnostic_departments`

Purpose: canonical department taxonomy (pathology, radiology/imaging, cardiac, pulmonary, urology, other).

Proposed fields:
- `id`, unique stable `code`, display name, description
- active state, sort order, timestamps

### 2.3 `diagnostic_service_definitions`

Purpose: reusable definition of an investigation independent of any centre's offer.

Proposed fields:
- `id`, unique stable `service_code`
- `department_id`
- display name, description
- modality/category metadata where relevant
- active state and definition version

Do not encode centre price or centre capability in this global definition.

### 2.4 `diagnostic_centre_services`

Purpose: centre- or branch-specific offer/capability.

Proposed fields:
- `id`, `provider_id`, nullable `branch_id`
- `service_definition_id`
- centre-specific price/discount/validity
- supported fulfilment flags (centre visit, home collection)
- active/publication/verification state
- optional legacy mapping columns: `legacy_lab_test_id`, `legacy_lab_package_id`
- timestamps and offer revision

Constraints:
- Unique active offer rules must prevent accidental duplicate offers for the same centre/branch/service/revision.
- A legacy pathology offer maps to its existing `lab_tests` or `lab_packages` record; do not copy it into a second independent commercial record without an explicit reconciliation rule.
- Only published, active and verified offers appear in patient search.

### 2.5 `diagnostic_service_requirements`

Purpose: versioned preparation, screening, and patient-input requirements by centre offer/service.

Proposed fields:
- `id`, `centre_service_id`, revision
- structured form definition (validated JSON)
- preparation instructions and patient-facing warnings
- effective dates, publication state, author and timestamps

A booking must snapshot the exact published requirement revision shown to the patient. Do not treat a form response as clinical clearance.

### 2.6 `diagnostic_centre_equipment` and capability records

Purpose: record equipment and modality evidence separately from marketing/profile text.

Proposed fields:
- centre/branch, department and optional service references
- equipment category, make/model and capability attributes
- evidence/document reference, verification state, verifier and timestamps

Only Admin-verified capabilities may be represented as verified in patient-facing search.

## 3. Booking/order compatibility extension

Do not alter the NOT NULL `diagnostic_order_items.lab_test_id` constraint in the first migration. Existing pathology item insertion depends on it.

Instead, introduce a parallel generic item table for new service types, for example `diagnostic_order_service_items`, with:
- `id`, `request_ref`
- `centre_service_id`, optional `branch_id`
- service code/name/department/modality snapshots
- price, discount and final-price snapshots
- requirement revision and accepted-requirement snapshot
- fulfilment method and schedule revision references
- timestamps

Keep existing `diagnostic_order_items` intact for pathology compatibility. During transition, pathology may continue to use the existing table; new non-pathology services use the generic table. A future consolidation is a separate project requiring verified migration and rollback.

The order header should receive only additive nullable references/fields, such as selected branch, booking channel/version, and generic lifecycle metadata. Existing `lab_id`, `lab_test_id`, `package_id`, sample status, report fields, payment fields and tracking fields remain unchanged.

For generic multi-service bookings, enforce one centre across the header and every item using server-side transaction logic and, where feasible, database constraints/triggers. The invariant must not depend solely on frontend cart state.

## 4. Scheduling compatibility

Do not repurpose the existing `diagnostic_schedule_publications` table in place. It currently models centre-level schedules by `visit` or `home`.

For the first expansion, either:
1. add a nullable service/branch scope to a new schedule-publication table, leaving legacy publications untouched; or
2. introduce a separate generic `diagnostic_service_schedule_publications` family keyed to centre, branch, service offer and fulfilment method.

The second option is preferred for isolation. It avoids silently changing the meaning of existing schedules.

Scheduling must validate:
- centre and branch ownership;
- service offer active/publication state;
- fulfilment support for that service;
- effective date range and timezone;
- published session and exception rules;
- capacity and conflict checks;
- idempotent booking retries.

Do not introduce a separate patient-facing “slot system” if the current days/date/timing interaction can be preserved.

## 5. Cart compatibility

The current cart is centre-specific. Preserve its centre ownership and all existing API semantics.

During migration:
- treat current `lab_id` as the legacy storage key for the selected centre provider ID;
- new cart/service records must carry the same centre identity;
- reject a second centre's service before adding it;
- re-check the invariant server-side at checkout;
- preserve cart contents through authentication overlays and retries;
- do not merge carts across centres or silently discard an item.

A future rename from `lab_id` to `diagnostic_centre_id` is not part of this proposal.

## 6. Identity, roles and API adapters

Do not widen provider/user CHECK constraints in the first migration. Map the existing laboratory provider identity to the “Diagnostic Centre” product label at the API/presentation boundary.

Before any role/schema change, map every login, session, permission, provider application, Admin action, dashboard route, and ownership check. The centre workspace should initially reuse the existing authorized laboratory account path behind a clearly named compatibility adapter.

New endpoints should be additive. Existing lab endpoints remain available until every frontend and operational consumer is migrated and regression-tested.

## 7. Migration sequencing proposal

Each migration must be new, additive, idempotency-aware where applicable, and separately provenance-labelled. The exact migration number must be selected only after re-reading the live migration ledger and current repository migration files.

1. **Schema foundation:** departments and service definitions; no existing rows changed.
2. **Centre structure:** branches, capabilities and equipment; legacy centres continue to function without branch rows.
3. **Centre offers:** centre-service offers and optional legacy mapping; no automatic destructive backfill.
4. **Requirements:** versioned preparation/screening definitions.
5. **Generic order items:** new item table and additive order-header metadata.
6. **Service schedules:** separate service/branch-scoped schedule family.
7. **Indexes and integrity checks:** centre ownership, active offer lookup, order-item joins and schedule conflict paths.

No migration may run until:
- the complete current schema and migration ledger are rechecked;
- original migration provenance gaps are documented;
- SQL is tested against a disposable copy of the actual schema;
- foreign keys, uniqueness, CHECK constraints, triggers, indexes and rollback are validated;
- all existing pathology regression tests pass.

## 8. Data mapping rules

- Existing provider rows are not rewritten. A verified `laboratory` provider is presented as a Diagnostic Centre through an adapter.
- Existing `lab_tests` and `lab_packages` remain the canonical records for their current offers until a deterministic mapping to generic definitions/offers is reviewed.
- Do not infer a department or modality from ambiguous free-text names without an explicit mapping review.
- Existing orders and order items remain untouched and are rendered through their current read paths.
- No automatic creation of branch records from addresses until duplicate/identity rules are agreed.
- No equipment, accreditation or capability is marked verified based solely on existing profile text.

## 9. Required tests before migration approval

- Existing database opens and all current rows remain readable.
- Existing pathology order insertion still satisfies the NOT NULL `lab_test_id` constraint.
- Legacy APIs and frontend continue to create and track pathology orders.
- Generic non-pathology order items can be created without fake `lab_test_id` values.
- Every order item belongs to the order's one selected centre.
- A branch belongs to its parent centre.
- A service offer belongs to its centre/branch and references a valid definition.
- Unsupported home collection is rejected.
- Preparation requirement snapshots remain immutable after later edits.
- Schedule revisions, date exceptions, capacity and idempotency are enforced.
- Role and centre ownership checks prevent cross-centre access.
- No existing report, payment, collection-agent, or Admin coordination path regresses.

## 10. Approval boundary

This is a schema proposal only. It does not authorize:
- D1 writes or migration execution;
- changing Preview D1 data or migration ledger;
- changing Worker bindings, secrets, or deployment configuration;
- deploying a Worker or website;
- Production access or modification;
- GitHub Actions runs;
- branches or pull requests.

**Default safety rule:** keep the existing schema and workflow operational until the additive replacement path has passed the full compatibility suite.
