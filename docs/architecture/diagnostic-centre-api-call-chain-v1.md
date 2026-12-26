# SAHAYSETU Diagnostic Centre v1 — API Call-Chain and Authorization Trace

**Status:** Read-only source trace; implementation-readiness evidence.  
**Repository:** `sahaysetu/sahaysetu-platform`, branch `main`  
**Source baseline:** `main` at `d4846763f628a4a45efc447105e70f7b6af82b13`  
**Inspected files:** `src/worker.js`, `public/app.js`, `public/admin-centre.js`  
**Safety:** Documentation only. No runtime source, D1 rows, migrations, Worker configuration, deployments, branches, PRs, or workflow runs changed.

## 1. Trace summary

The current Diagnostic Centre journey is implemented as a laboratory compatibility path. The same provider ID is used as the selected centre identity, stored in `lab_id` and `provider_id`, and carried through search, cart, checkout, scheduling, tracking, and operational dashboards.

The current implementation has a strong existing one-centre invariant for pathology test carts and booking validation. The next service expansion must introduce a canonical centre/service adapter without changing the meaning of those legacy identifiers.

## 2. Patient discovery and catalogue call chain

| User action / frontend caller | Worker endpoint | Main data dependencies | Current contract / authorization |
|---|---|---|---|
| Load featured diagnostics and centre list — `public/app.js` | `GET /api/v1/labs?q=` | `providers` | Returns verified, active providers with `provider_type='laboratory'`; public read. |
| Search test catalogue — `public/app.js` | `GET /api/v1/diagnostic-tests/search?q=` | `lab_tests`, `diagnostic_test_catalogue`, `providers` | Returns active catalogue-backed test offers for verified, active laboratory providers, including centre name/locality and calculated price/discount. |
| Load selected centre's tests — `public/app.js` | `GET /api/v1/labs/:id/tests` | `lab_tests`, `providers` | Centre-scoped active tests; provider must be verified, active and laboratory type. |
| Load selected centre's packages — `public/app.js` | `GET /api/v1/lab-packages?labId=` | `lab_packages`, `lab_package_tests`, `lab_tests`, `providers` | Centre-scoped active packages and their active test members. |
| Save account cart — account cart caller in `public/app.js` | `GET/PUT/DELETE /api/v1/account/diagnostic-cart` | `diagnostic_carts`, `diagnostic_cart_items`, `lab_tests`, `providers` | Patient account only. PUT requires one `labId`, unique test IDs and verifies every selected test belongs to that same centre before batching cart header/items. |

### Compatibility implications

- `/api/v1/labs` and `/api/v1/labs/:id/tests` are legacy names, not safe candidates for removal while the current frontend calls them.
- Search results are offer-centric: a catalogue match is joined to a specific centre-owned `lab_tests` row. The future service model must preserve this distinction between a generic service definition and a centre-specific offer.
- The account cart currently stores test IDs only. Generic services cannot be inserted into `diagnostic_cart_items.lab_test_id` without a separate generic item representation.
- Account cart persistence is patient-only. Anonymous cart continuity is handled in the frontend and must be retained across the login/register overlay.

## 3. Booking submission and order creation

| Step | Source | Current behaviour |
|---|---|---|
| Collect patient details and submit | `public/app.js` `submitDiagnosticBooking()` | Calls `POST /api/v1/requests`; sends `careType='diagnostic'`, selected provider ID, test IDs or one package ID, date/time, fulfilment method, patient details and confirmed final price. |
| Authenticate and idempotency preflight | `src/worker.js` `POST /api/v1/requests` | Rejects signed-in non-patient accounts. Checks idempotency key before mutable booking validation and returns the prior reference for a matching patient retry. |
| Resolve centre identity | Worker booking handler | Requires selected provider to be verified and active; diagnostic care must resolve to `provider_type='laboratory'`. |
| Validate selected tests/package | Worker booking handler | Every test is selected using `lab_id=providerId`; package is selected using `id` and `lab_id=providerId`. A package and a test-list booking cannot be mixed in the same request. |
| Recalculate payable amount | Worker booking handler | Calculates base price, discount and final price from current DB offers; rejects stale or unconfirmed `confirmedFinalPricePaise`. |
| Validate fulfilment and schedule | Worker booking handler | Accepts `visit` or `home`; home collection requires every selected test/package to support it. Requires a published centre/method schedule effective on the requested date. |
| Persist booking | Worker booking handler | Creates service request, diagnostic order, item/price snapshots, schedule linkage and collection job where applicable using the booking transaction/batch path. |
| Return tracking reference | Worker booking handler | Returns unique booking reference and status; idempotent retry returns the same reference rather than duplicating the booking. |

### Booking invariants to preserve

1. Patient age and sex are mandatory for diagnostic bookings and must remain present in patient, Admin, centre and agent views where applicable.
2. The selected centre is the order's single owner. Each test/package must belong to that centre at booking time.
3. Never trust client-submitted prices, discounts, centre identity, home-collection eligibility or schedule availability.
4. Preserve idempotency preflight and retry semantics.
5. Preserve patient address validation for diagnostic bookings and saved-address ownership checks.
6. Preserve the existing authentication overlay and cart state during sign-in/register.
7. Keep Doctor appointment clinic selection and Doctor availability separate from diagnostic service fulfilment.

## 4. Tracking and patient history

| Frontend caller | Worker endpoint | Dependencies | Contract |
|---|---|---|---|
| Patient tracking form — `public/app.js` | `POST /api/v1/track` | `service_requests`, `providers`, `diagnostic_orders`, `diagnostic_order_items`, `lab_tests`, `lab_packages`, `diagnostic_status_history`, collection joins | Requires booking reference and patient phone. Returns centre/provider name, date/time, status, fulfilment, tracking history and test/package display labels. |
| Signed-in patient booking history — `public/app.js` | `GET /api/v1/account/requests` | `service_requests`, `providers`, `diagnostic_orders`, `collection_jobs`, `staff_accounts`, status history | Patient role only; scoped to `patient_user_id`; includes age/sex, centre name, collection assignment and diagnostic tracking/payment/report fields. |

### Known snapshot limitation

The patient tracking fallback for a package with no item snapshots resolves the package name from the current `lab_packages` catalogue. That is a compatibility fallback, not an immutable historical name snapshot. A future additive order-header snapshot (for example, `package_name_snapshot`) should be evaluated before package renames or deletion are supported. Do not backfill or migrate this field without a separately reviewed migration.

## 5. Centre workspace and operational APIs

| Frontend / user | Worker endpoint | Data / access boundary |
|---|---|---|
| Laboratory/centre account schedule view — `public/app.js` | `GET /api/v1/account/provider/diagnostic-schedule` | Requires signed-in `laboratory` role; queries only publications for providers linked to that user. Read-only to centre account. |
| Centre profile and diagnostic orders — `public/app.js` | `GET /api/v1/account/provider` | Requires provider account role; provider row is selected by `user_id`; diagnostic orders are restricted to that provider ID. Unverified/inactive providers receive no orders. |
| Collection Agent dashboard — `public/app.js` | `GET /api/v1/agent/dashboard` | Requires `collection_agent` staff role; orders/jobs are scoped to `agent_staff_id`, active accepted/confirmed requests, and collection operations. |
| Agent accepts/rejects assignment — `POST /api/v1/agent/job/respond` | `src/worker.js` | Requires Collection Agent role and an assignment linked to that agent; state transition must be validated against current assignment. |
| Agent updates collection progress — `POST /api/v1/agent/job/update` | `src/worker.js` | Requires assigned agent, home-collection method, accepted assignment and valid ordered transitions (en route → arrived → collected). |
| Admin request and cash/collection dashboards — `public/app.js` | Admin request/cash/collection route families | Admin authorization; centre name, patient age/sex, order/package labels and operational states are consumed by Admin views. |
| Centre-side order status — `POST /api/v1/account/provider/diagnostic-status` | `src/worker.js` | Requires laboratory account; order must belong to that provider and request must be accepted/confirmed; ordered status transitions and history/audit writes are enforced. |

### Privacy requirements for the expansion

- Centre account queries must remain scoped to the signed-in provider/centre and eventually to branch where applicable.
- Agent queries must remain scoped to assignments. Do not expose full clinical notes, reports, unrelated patient history, or finance details unless a specific operational task requires a narrowly defined field.
- Patient tracking must continue requiring both reference and phone; do not expose public search by reference alone.
- Report object access must remain private and ownership/role checked. The current `REPORTS` binding requirement is an existing deployment/configuration concern and is not changed by this trace.

## 6. Admin management and publication

| Admin action / caller | Worker endpoint | Current authorization and data |
|---|---|---|
| Create centre draft — `public/admin-centre.js` | `POST /api/v1/admin/laboratories` | Super Admin only. Creates unpublished `providers.provider_type='laboratory'` draft; does not automatically verify/publish. |
| Verify/publish or deactivate provider — Admin frontend | `POST /api/v1/admin/providers/status` | Super Admin only. Explicit verification and active state; writes audit record in batch. |
| Read centre schedules — Admin frontend | `GET /api/v1/admin/diagnostic-schedules?labId=` | Admin authorization; reads published visit/home schedule revisions, sessions and closed dates. |
| Publish diagnostic schedules — `public/admin-centre.js` | `POST /api/v1/admin/diagnostic-schedules/publish` | Admin actor required and Super Admin publish permission. Requires both Visit and Home schedules in the same publication request; only verified active centre. |
| Withdraw schedules — Admin frontend | `POST /api/v1/admin/diagnostic-schedules/withdraw` | Admin actor required; schedule publications are superseded and audit logged. |
| Create test offer — `public/admin-centre.js` | `POST /api/v1/admin/lab-tests` | Super Admin only; verifies provider identity and creates catalogue/test offer with audit. |
| Create package — `public/admin-centre.js` | `POST /api/v1/admin/lab-packages` | Super Admin only; every package test must be active and belong to the selected centre; package, members and audit are batched. |
| Update test/package offers — Admin frontend | `POST /api/v1/admin/lab-tests/update`, `POST /api/v1/admin/lab-packages/update` | Admin actor required; offer changes are audited. Verify exact role gates and ownership before extending. |

## 7. High-priority compatibility gaps and design decisions

### G1 — Generic service items cannot use the legacy item table

`diagnostic_order_items.lab_test_id` is currently a required legacy relationship. Do not create fake test IDs for imaging/cardiac/pulmonary/urology services. Use a separate generic order-service-item table in an additive migration, preserving the existing pathology table and read paths.

### G2 — One-centre invariant must cover generic items and branches

Current cart and checkout scope test IDs to one provider/centre. A generic service cart must carry a canonical centre ID and optional branch ID; the Worker must validate every offer and branch against the selected centre before persistence. Frontend-only checks are insufficient.

### G3 — Current schedules are centre + fulfilment method scoped

The existing schedule publication requires both `visit` and `home` schedules together. A future service may support only centre visit, or may have modality-specific capacity. Do not force every service into both methods. Add a separate service/branch schedule family or a carefully reviewed optional scope.

### G4 — Package display name is not frozen

Tracking fallback reads the live package name. Add an immutable package-name snapshot only after schema lineage and migration preconditions are established.

### G5 — Current centre role and provider type remain laboratory-specific

Provider and user constraints currently use `laboratory`. Keep the existing stored values and role checks behind a canonical Diagnostic Centre adapter during the compatibility period. Any role migration requires a complete login/session/authorization and rollback plan.

### G6 — Centre and Admin surfaces are not interchangeable

`public/admin-centre.js` is the Super Admin management UI. The centre-facing workspace is currently rendered through the patient app shell and provider account path. New service-management controls must be exposed only through the correct role workspace and must not leak Super Admin controls to centre users.

### G7 — Home collection must not become a default for every new service

Collection jobs are specifically home-collection operations and agent state transitions are tied to home fulfilment. Centre-visit imaging or other in-centre services must not create collection jobs. Fulfilment capability belongs to each centre-service offer.

### G8 — Admin publication currently couples visit and home schedules

The existing publish API requires both methods together. This is a legacy contract for pathology scheduling, not a universal rule for new services. Keep it unchanged for legacy clients and define new service-specific publication semantics separately.

## 8. Required implementation sequence after this trace

1. Add automated contract tests for the current frontend-to-Worker call chains and role boundaries.
2. Introduce a server-side canonical centre identity adapter that maps verified `laboratory` providers to the product concept “Diagnostic Centre”; do not change DB values.
3. Add read-only generic service-definition and centre-offer APIs behind compatibility boundaries.
4. Design the generic cart item and generic order-service-item paths; preserve existing pathology `lab_test_id` writes.
5. Design service/branch-specific scheduling, fulfilment and preparation snapshots.
6. Extend centre and Admin workspaces only after endpoint contracts and permission tests are in place.
7. Run the approved zero-cost local verification path. Do not invoke GitHub Actions.
8. Present Preview validation evidence separately; no Preview D1 migration or Worker deployment without explicit approval.

## 9. Evidence limits

- This is a source trace of the current `main` snapshot, not a live request trace against the deployed Worker.
- The full source has not been executed as an integration environment in this task.
- Endpoint and SQL dependencies are summarized from the inspected handlers; they are not a substitute for a complete schema-level foreign-key/index/trigger audit.
- This document does not claim the full test suite passed.
