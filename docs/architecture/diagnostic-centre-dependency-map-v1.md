# Diagnostic Centre Expansion — Current Dependency Map

**Status:** Read-only source/dependency inventory, committed as documentation only.  
**Repository:** `sahaysetu/sahaysetu-platform`, branch `main`  
**Source baseline inspected:** Worker `9fbde15f64f2a9b25ceff5f3f8ac1d8a6b41ba53`; frontend `77029cf7c7885e036e8cca191c57e5828af346e7`; Admin `40df50e0874c49f19d41a3d78c7d05cf43a5071f`.  
**No runtime code, database rows, migrations, bindings, or deployments were changed.**

## 1. Executive finding

The current product is not a set of independent diagnostic pages. Its laboratory identity is embedded across the Worker authorization model, provider/application roles, catalogue and package ownership, cart state, order headers/items, schedule publication, Admin CRUD, patient-facing workspace, tracking, reporting, and collection operations.

Therefore, terminology and service expansion must be implemented through compatibility adapters and additive service entities. A broad search-and-replace or direct conversion of provider roles would break assumptions in multiple layers.

## 2. Source ownership map

| Area | Current source(s) | Diagnostic dependency / responsibility | Safe evolution |
|---|---|---|---|
| Worker API and authorization | `src/worker.js` | Laboratory/provider role checks; lab/test/package routes; order creation and tracking; schedule publication; Admin review and operational decisions; collection/report/payment logic | Centralize centre identity mapping and add new service routes beside legacy routes. Preserve existing request/response contracts. |
| Patient app and cart | `public/app.js` | Patient-facing search and booking; `diagnosticCartLab`; centre-bound cart state; laboratory workspace rendering; diagnostic order views | Keep cart ownership semantics; add generic service offers behind same selected-centre invariant. |
| Main patient shell | `public/index.html`, `public/styles.css` | Search entry points, navigation, overlays, dashboard containers and labels | Change visible terminology carefully; do not change navigation or overlay lifecycle while relabelling. |
| Admin operations | `public/admin-centre.js`, `public/admin-centre.html`, `public/admin-centre.css` | Super Admin centre/laboratory management; test/package catalogue management; provider/application review and operational controls | Extend Admin management with new service entities; retain legacy lab management until migration complete. |
| Authentication and booking overlay | `public/booking-option-b.js`, `public/admin-login.js` | Auth state, patient address, login/register overlays and preservation of booking state | Ensure generic service cart survives auth overlay and retries; do not fork auth flows. |
| Diagnostic journey tracking | `public/journey-track.js` and tracking code in `public/app.js` | Tracking reference and patient-facing progress | Add service-specific labels/status rendering without changing legacy tracking identifiers. |
| Booking and scheduling UI | `public/app.js`, `public/doctor-clinic-workspace.js`, `public/doctor-workspace.js` | Existing diagnostic schedule and separate Doctor scheduling/workspace | Keep diagnostic schedule isolated from Doctor OPD/telemedicine availability. |
| Agent operations | `src/worker.js`, `public/app.js`, Admin UI | Collection job assignment, response, update, history and limited patient details | Preserve assignment scoping and least-privilege access; generic centre-visit services must not accidentally become agent jobs. |
| Doctor and telemedicine | `public/consumer-booking.js`, `public/doctor-role-router.js`, `public/doctor-dashboard.html`, `public/doctor-workspace.js`, `public/telemedicine*.js` | Doctor discovery, availability, separate Doctor workspace, consultation and prescription | Keep separate from Diagnostic Centre identity and scheduling; avoid shared role/router regressions. |
| Availability helper | `src/clinic-availability.js` | Clinic/Doctor availability helper; diagnostic path is minimal | Do not merge diagnostic service scheduling into OPD helper without explicit contract and tests. |
| Deployment/config | `wrangler.jsonc`, `package.json` | Worker entry point, assets, Preview D1 binding, scripts | No config or deployment changes in this phase. |

## 3. Current data and contract dependencies

### 3.1 Identity and account constraints

Current schema checks constrain:
- `providers.provider_type`: `doctor` or `laboratory`.
- `users.role`: `patient`, `doctor`, or `laboratory`.
- `provider_applications.provider_type`: `doctor` or `laboratory`.

Impact: “Diagnostic Centre” must initially be a presentation/API mapping over existing laboratory provider identity. Changing stored role values or CHECK constraints is a separate, high-risk migration.

### 3.2 Catalogue and offer ownership

- `lab_tests` are centre-owned through `lab_id`, with price, home-collection, active state, catalogue reference, discount and validity.
- `lab_packages` are centre-owned through `lab_id`, with price, home-collection and active state.
- `lab_package_tests` connects packages to tests.
- `diagnostic_test_catalogue` is the current generic catalogue reference, but does not by itself represent the full multi-department centre-specific service/capability model.

Impact: generic service definitions and centre-specific offers need separate additive entities. Existing tests/packages remain authoritative for their current records until explicit mapping is validated.

### 3.3 Cart and order invariants

- Frontend cart state includes the selected laboratory/centre identity (`diagnosticCartLab`).
- `diagnostic_orders.lab_id` references `providers(id)`.
- `diagnostic_order_items.lab_test_id` is NOT NULL and references `lab_tests(id)`.
- Order items snapshot test name, price, discount and final price.
- Existing order header stores collection method, sample/tracking status, payment/report data and schedule revision.

Impact: keep the existing pathology item table and insert path intact. New non-pathology items require a generic item model; do not invent fake lab-test IDs or weaken the existing NOT NULL constraint in the first migration. Enforce one centre per order server-side.

### 3.4 Scheduling

Existing `diagnostic_schedule_publications` and `diagnostic_schedule_sessions` are centre-level and collection-method-specific (`visit`/ `home`). Their current uniqueness and lookup indexes are tied to `lab_id`, method and revision.

Impact: new service/branch-specific scheduling should use an additive schedule family or explicitly scoped extension. Do not silently change the meaning of legacy publications.

### 3.5 Operational status, reports and finance

Diagnostic order lifecycle currently combines pathology sample states with report completion, cash payment, and tracking fields. Collection operations have separate job/history records and agent endpoints.

Impact: introduce a generic service lifecycle as an additive view/state layer. Preserve legacy sample status, report delivery, cash ledger, collection job and tracking paths for existing pathology orders.

## 4. API dependency groups to preserve

The source and regression inventory identify these existing route families as compatibility-sensitive:

- Discovery and requests: `/api/v1/labs`, `/api/v1/diagnostic-tests/search`, `/api/v1/requests`, `/api/v1/account/requests`, `/api/v1/track`.
- Catalogue and packages: `/api/v1/lab-packages`, `/api/v1/admin/laboratories`, `/api/v1/admin/lab-tests`, `/api/v1/admin/lab-packages`.
- Provider account: `/api/v1/account/provider`, `/api/v1/account/provider/config`, `/api/v1/account/provider/diagnostic-schedule`.
- Diagnostic scheduling: `/api/v1/admin/diagnostic-schedules/publish`.
- Reports, payment and finance: diagnostic report and cash-payment route families, including `/api/v1/diagnostics/cash-payment/confirm` and `/api/v1/admin/diagnostic-cash-analytics`.
- Collection agent: `/api/v1/agent/dashboard`, `/api/v1/agent/job/respond`, `/api/v1/agent/job/update`, Admin collection job/history/report routes.
- Applications and verification: `/api/v1/provider/register`, `/api/v1/account/applications`, `/api/v1/admin/applications/review`, `/api/v1/admin/providers/status`.

This is a dependency-group inventory, not a complete endpoint specification. Before modifying a route, inspect its handler, authorization helper, SQL statements, frontend caller, response contract, and regression coverage.

## 5. Existing regression suites to retain as release gates

| Test file | Protected behaviour |
|---|---|
| `tests/diagnostic-checkout-schedule-regression.test.mjs` | Diagnostic checkout and schedule publication |
| `tests/admin-security-financial-regression.test.mjs` | Admin security, privacy, financial, diagnostic and collection operations |
| `tests/fee-application-diagnostic-route-reconciliation.test.mjs` | Provider application, fee and diagnostic route contracts |
| `tests/caller-worker-contract-regression.test.mjs` | Frontend caller and Worker contract compatibility |
| `tests/worker-v112-route-reconciliation.test.mjs` | Recovered/deployed Worker route compatibility |
| `tests/live-preview-frontend-reconciliation.test.mjs` | Frontend reference reconciliation |
| `tests/admin-clinic-agent-lifecycle-regression.test.mjs` | Admin/clinic/agent lifecycle boundaries |
| `tests/frontend-html-escaping-regression.test.mjs` | Frontend output safety |

These tests are not a substitute for new tests. New tests must cover multi-department service offers, branch ownership, preparation snapshots, generic order items, service-specific schedule capacity, and cross-centre cart rejection.

## 6. Recommended implementation order

1. **Freeze baseline:** record exact current `main` SHA and source file hashes; do not deploy.
2. **Trace critical call chains:** follow patient search → offer selection → cart mutation → auth overlay → checkout → order transaction → tracking; follow Admin catalogue/schedule and agent assignment separately.
3. **Add contract tests first:** prove current pathology behaviour and one-centre cart rule before touching implementation.
4. **Implement server-side compatibility adapter:** canonical centre identity mapped from existing laboratory provider without changing DB role values.
5. **Add catalogue/service entities:** behind new endpoints and feature gates; legacy catalogue remains functional.
6. **Add generic order item and schedule paths:** only after tests and additive migration review; no Preview migration until explicit approval.
7. **Extend Admin/centre workspace:** new departments, offers, branches, capabilities and requirements while preserving existing centre dashboard functions.
8. **Enable patient discovery gradually:** existing Search Tests flow gains categories and offers without changing its entry point or authentication overlay.
9. **Run full regression and security review:** no deployment until separately approved.

## 7. Known evidence limits and required next inspection

- This map inventories source ownership and key contracts; it is not yet a line-by-line SQL call graph.
- Full handler-by-handler mapping is still required for every diagnostic route and every SQL write path.
- The exact frontend caller-to-handler mapping must be verified for all cart and checkout actions.
- Existing tests need to be run through the approved zero-cost verification path; this document does not claim they passed.
- The currently deployed Worker v112 reference and the current candidate Worker are different sources. Changes must be compared against both before any rollout.
- Migration provenance remains incomplete for the earlier historical migration sequence. Do not fabricate missing migration bodies.

## 8. Explicit non-actions

No source code was edited. No D1 rows or migration ledger entries were written. No migration was executed. No Worker or site was deployed. No binding, secret, or Production resource was changed. No GitHub Actions workflow was run. No branch or pull request was created.

**Compatibility rule:** if an implementation choice risks changing an existing successful pathology booking or operational workflow, preserve the legacy path and defer the new behaviour until a safe adapter is demonstrated.
