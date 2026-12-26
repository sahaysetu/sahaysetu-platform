# SAHAYSETU Diagnostic Centre Platform v1 — Compatibility Contract

**Status:** Design baseline only. Not an implementation or deployment authorization.  
**Target repository:** `sahaysetu/sahaysetu-platform`, default branch `main`  
**Safety boundary:** No database writes, migrations, Worker deployment, Preview/Production configuration changes, workflow runs, branches, or pull requests are part of this document.

## 1. Primary objective

Expand the existing laboratory-oriented diagnostic workflow into a multi-department Diagnostic Centre marketplace without breaking the currently working patient journey or operational workflows.

The patient-facing entry points remain exactly:
- **Find a Doctor**
- **Search Tests**

“Search Tests” may discover pathology, radiology/imaging, cardiac, pulmonary, urology, and future investigation services. The UI may use “Diagnostic Centre” as the product term, but internal legacy identifiers and API contracts remain supported until a separately tested migration proves they can be retired.

## 2. Non-negotiable compatibility guarantees

1. Preserve the current patient registration/login, search, centre comparison, cart, booking, tracking, and Admin coordination journey.
2. A cart and booking contain services from **one selected Diagnostic Centre only**. Cross-centre additions must be rejected server-side, not merely hidden in the UI.
3. Preserve existing identifiers and data relationships during the compatibility period:
   - `diagnostic_labs`
   - `lab_id`
   - `lab_test_id`
   - `lab_package_id`
   - existing `lab_tests` and `lab_packages` records
4. Preserve existing API routes and response shapes, including laboratory routes, as compatibility adapters while new centre/service APIs are introduced.
5. Do not reinterpret or silently rewrite historical orders, payment snapshots, report references, tracking references, or audit records.
6. Existing Admin, centre/laboratory, Doctor, and Collection Agent authorization boundaries must remain intact. New capabilities require explicit permission checks and least-privilege data access.
7. Existing pathology sample collection, home collection, centre visit, scheduling, status transitions, report handling, and agent assignment behaviour must continue to work.
8. Existing idempotency, conflict detection, price snapshots, and booking coordination rules must not regress.
9. No destructive migration, table rename/drop, bulk data rewrite, or identifier removal is permitted as part of the initial expansion.
10. No Preview D1 mutation or migration and no Worker deployment until separately and explicitly approved.

## 3. Domain model direction

### 3.1 Identity and terminology

Initially, existing laboratory provider records remain the source of truth for centre identity. Where current provider/account constraints store `provider_type='laboratory'`, expose a presentation/API mapping to “diagnostic_centre” without changing stored values or role semantics in the first compatibility phase.

Do not change existing user roles or provider constraints until a complete authorization and account migration plan, including rollback, has been reviewed and tested.

### 3.2 Additive service catalogue

Introduce a canonical, expandable service taxonomy, separate from centre-specific commercial offers:

- Department/category: pathology, radiology & imaging, cardiac, pulmonary, urology, and extensible “other”.
- Service definition: stable code, display name, department, modality where applicable, description, and active/version metadata.
- Centre offer: centre, optional branch, service definition, centre-specific price, discount/validity, availability, supported fulfilment methods, and active state.
- Legacy mapping: optional references to existing `lab_tests` and `lab_packages` rows so existing pathology offers can be represented without duplicating or losing their identity.

The catalogue must distinguish a generic service definition from an offer that a particular centre actually provides. Search and comparison must show only eligible active offers.

### 3.3 Centre branches and capabilities

Additive entities may represent:
- Centre branches and their addresses/contact details.
- Departments available at each centre/branch.
- Service capabilities and supported fulfilment methods.
- Equipment and modality capability records, including verification status and evidence metadata.

Do not claim a centre has a modality, equipment, accreditation, or capability until the relevant evidence has been reviewed by an authorized Admin. Keep accreditation/registration verification separate from ordinary profile text.

### 3.4 Preparation and clinical screening

Service-specific requirements must be configurable by centre and service, versioned, and presented before booking confirmation. They may include preparation instructions, screening questions, required patient information, contraindication warnings, and documents.

Persist a versioned snapshot of the requirements shown at booking so later edits do not rewrite the historical booking context. Clinical suitability decisions remain with qualified healthcare professionals; the platform must not autonomously diagnose or clear a patient for a procedure.

### 3.5 Orders and booking snapshots

The existing diagnostic order model remains authoritative for existing orders. Extend additively for generic service offers, branch, department/modality, and versioned requirement snapshots. Preserve legacy `lab_test_id` and `lab_package_id` for existing pathology items and historical records.

Every booked item should retain immutable snapshots sufficient to explain:
- centre and branch selected;
- service identity and display label;
- department/modality;
- quoted price, discount, and final price;
- fulfilment method;
- relevant preparation/screening version;
- schedule/publication revision.

A new generic order lifecycle may be introduced only as an additive layer. Existing pathology sample/tracking states and collection-agent states must remain readable and operational.

## 4. Booking journey contract

The expanded journey must preserve the current sequence and familiar interaction model:

1. Search services directly or browse departments/categories.
2. Compare eligible centres and their offers.
3. Select one centre (and branch where applicable).
4. Add eligible services from that centre only.
5. Select home collection only where the centre and service support it; otherwise offer centre visit.
6. Select an available date and timing appropriate to the service and fulfilment method.
7. Enter patient details and service-specific clinical/preparation information.
8. Present login/create-account in the existing overlay pattern without discarding the in-progress journey.
9. Show a final review of centre, branch, services, prices, fulfilment, schedule, and preparation requirements.
10. Submit with existing idempotency protections and return a unique tracking reference.
11. Continue through the existing Admin coordination process and role-specific operational dashboards.

No separate “slot system” should be introduced where the established days, dates, and timing model is sufficient. Scheduling must still prevent overbooking and conflicting allocations.

## 5. Workspace and role boundaries

The centre-facing workspace should evolve from the existing laboratory operations experience rather than create a disconnected replacement. It may progressively add overview, profile/branches, departments/services, catalogue/prices, equipment/capabilities, availability, bookings, patient records, reports, collection, and finance.

The Super Admin interface remains distinct from the centre workspace. Admin controls centre onboarding, verification, service publication, and operational oversight. Centre users see only their own centre/branch data. Collection Agents see only the minimum patient, collection, and assignment information needed to complete assigned work; they do not receive unnecessary clinical reports or financial/admin data. Doctors retain their separate workspace and existing appointment lifecycle.

## 6. API compatibility strategy

- Keep existing `/api/v1/labs`, diagnostic search, lab package, request, order, schedule, and admin routes working while clients depend on them.
- Introduce additive centre/service endpoints or versioned response fields; do not change an existing route's meaning in place.
- Centralize legacy-to-canonical mapping in server-side adapters rather than scattering string replacements through the frontend.
- Validate centre ownership, offer eligibility, branch relationship, fulfilment support, schedule availability, and role permissions on the server.
- Preserve stable error semantics where existing clients rely on them. Add explicit errors for cross-centre cart attempts and unsupported fulfilment.
- Keep API and database terminology changes separate from user-visible label changes.

## 7. Migration and data safety rules

1. First inspect the live schema, migration ledger, current Worker source, deployed Worker reference, and all read/write paths.
2. Treat the current migration history as incomplete until original SQL provenance is established. Never fabricate historical migrations.
3. New schema work must use new, clearly named, additive migration files with explicit provenance and forward/rollback notes.
4. Before any migration is proposed for execution, verify table/column/index/trigger preconditions against the actual Preview D1 schema and test against a disposable/local copy.
5. Do not run migrations against Preview D1 as part of this phase. Preserve all Preview D1 rows and migration records.
6. Do not modify Production, deploy a Worker, alter bindings/secrets, or enable/run GitHub Actions.
7. Keep work on the existing `main` branch. Do not create branches or pull requests.

## 8. Required regression and acceptance tests

The existing workflow is the baseline. Before rollout, tests must prove:

- Existing pathology search, centre comparison, single-centre cart, checkout, booking, tracking, and report flows still pass.
- Adding an item from a second centre is rejected without corrupting the cart.
- Existing `lab_test_id`, `lab_package_id`, and historical order references remain valid.
- Existing Admin coordination and appointment/booking approval rules remain unchanged.
- Centre users cannot access another centre's patients, orders, reports, catalogue, or finance.
- Agents cannot access unassigned collections or unnecessary clinical/financial information.
- Doctor workspace and patient-facing journey remain separated.
- Home collection is offered only for supported centre/service combinations.
- Preparation requirements are shown and the accepted version is snapshotted.
- Service-specific scheduling prevents conflicts and respects capacity.
- Idempotent retries return the original booking outcome and do not create duplicate orders.
- Price, discount, and payment snapshots remain stable after catalogue edits.
- Accessibility, responsive layouts, and Android/iOS app-publication compatibility are checked.

## 9. Phased delivery gates

**Phase A — Compatibility contract and dependency map:** identify every legacy table, identifier, API, UI component, permission check, status transition, and report/collection dependency. No runtime behaviour changes.

**Phase B — Additive domain/schema design:** prepare versioned schema and data-mapping proposals. Review constraints, indexes, foreign keys, rollback, and provenance. No D1 execution.

**Phase C — Read-only catalogue/API adapters:** implement and test compatibility adapters without changing the existing booking flow.

**Phase D — New service types and booking extensions:** add service-specific capabilities behind explicit feature gates while the pathology path remains unchanged.

**Phase E — Centre workspace and operations:** progressively expose centre branches, departments, services, equipment, schedules, reports, and operational views with strict authorization.

**Phase F — Acceptance and rollout proposal:** run all regression suites, compare against the deployed reference, inspect Preview safely, and present evidence. Deployment and any Preview D1 migration require separate explicit approval.

## 10. Definition of success

The work is successful only when the existing patient and operational workflows remain intact, all existing pathology records remain accessible, a centre cannot be mixed with another centre in one cart, and new diagnostic departments can be added through the new service model without creating a parallel or fragmented booking experience.

**Default decision when uncertain:** preserve the existing behaviour and data contract; defer the change until compatibility is demonstrated.
