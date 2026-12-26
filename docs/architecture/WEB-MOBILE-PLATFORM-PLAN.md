# SAHAYSETU Web + Mobile Architecture Plan

**Status:** Architecture baseline for implementation planning  
**Repository:** `sahaysetu/sahaysetu-platform`  
**Branch:** `main`  
**Scope:** Current responsive website and a future Android/iOS application  
**Safety boundary:** This document does not authorise production deployment, D1 writes, migrations, paid services, or changes to live patient data.

## 1. Product direction

Build one SAHAYSETU platform with multiple clients:

- Responsive public website.
- Future patient mobile application.
- Future role-specific mobile experiences where justified (Doctor, Provider/Laboratory, Collection Agent).
- Separate protected Admin and Staff Admin workspaces.

The website and mobile clients must share backend APIs, authentication rules, lifecycle transitions, pricing rules, booking constraints, and privacy enforcement. Do not fork business logic into client applications.

## 2. Target architecture

```text
Responsive Website       Future Mobile App(s)
        |                       |
        +------ Versioned API --+
                    |
           Cloudflare Worker
     Auth / RBAC / Validation / Workflows
                    |
             D1 + secure storage
                    |
        Notifications / external services
```

The Worker remains the authoritative boundary for access control and business rules. Clients are presentation and interaction layers only.

## 3. Non-negotiable domain rules

- Patient, Doctor, Provider/Laboratory, Collection Agent, Admin and Staff Admin roles remain isolated.
- A diagnostic cart belongs to exactly one selected diagnostic centre/provider; no cross-centre cart.
- Admin coordination rules remain authoritative for appointment confirmation and rejection.
- Patient tracking must verify ownership or an approved access mechanism server-side.
- Clinical documents and prescriptions require role-appropriate access; AI-assisted content must not be finalised without explicit Doctor review.
- Pricing, fees, discounts, availability, appointment state and diagnostic request state are server-authoritative.
- Clients must not infer success from a button click; only confirmed API responses can produce success states.

## 4. API readiness work

Before mobile development, audit and document existing endpoints and contracts. Do not invent parallel endpoints when existing contracts are suitable.

For each endpoint, capture:

- Method, path, role/authorization requirements.
- Request and response schema.
- Validation and error shape.
- Pagination and filtering behaviour.
- Idempotency requirements for mutations.
- Lifecycle transitions and side effects.
- Privacy classification and data minimisation.
- Compatibility expectations for older clients.

Introduce an explicit API versioning policy before making breaking changes. Preserve current routes while compatibility is required; use additive evolution and contract tests. Versioning strategy should be chosen after the current route inventory is complete, not by blindly moving every route.

## 5. Authentication and mobile session design

Audit the existing authentication implementation before selecting a mobile token strategy.

Requirements:

- No secrets or privileged credentials embedded in web or mobile bundles.
- Server-side role checks on every protected operation.
- Short-lived access credentials and a secure refresh/revocation design if the current session model needs adaptation.
- Secure device storage for mobile credentials (platform secure storage; never plain preferences or local files).
- Logout and server-side revocation behaviour.
- Password reset and account recovery via verified server workflows.
- Device/session management and suspicious-session handling considered in the security review.
- Deep links for password reset and booking/tracking notifications must be validated and must not bypass authentication or ownership checks.

Do not weaken the current authentication model merely to make mobile integration easier.

## 6. Mobile client technology decision

Do not commit to a framework before the API and UX audits. Evaluate React Native/Expo and Flutter against:

- Android-first delivery and practical iOS support.
- Accessibility and low-end device performance.
- Secure storage, deep links, push notifications and document upload support.
- Build/release workflow and zero-cost development constraints.
- Shared team skills and long-term maintenance.
- Ability to keep role workspaces isolated.

Record the decision in a separate Architecture Decision Record after a small technical feasibility spike. Avoid paid dependencies and avoid requiring a custom domain.

## 7. Mobile capability preparation

Design APIs and workflows to support these capabilities without making them prerequisites for the website:

- Push notifications for booking updates, coordination and reminders.
- Deep links to a specific booking, tracking result or account recovery flow.
- Camera/document upload with file type, size, malware and access controls.
- Location permission only when required for home collection or agent coordination; request it contextually.
- Secure prescription and diagnostic document delivery.
- Offline-friendly read-only presentation of previously retrieved non-sensitive information where safe; never treat stale cached availability or prices as current.
- Accessible forms, large touch targets, loading, empty, error and retry states.
- Network interruption and duplicate-submit resilience.

## 8. Shared workflow modules

The following workflows must remain consistent across website and mobile clients:

1. Patient registration, sign-in, recovery and profile.
2. Doctor discovery, availability and appointment request.
3. Diagnostic search, centre comparison, centre-specific cart and checkout.
4. Home Collection versus Centre Visit fulfilment.
5. Request tracking for appointment and diagnostic request types.
6. Patient documents and prescription access.
7. Doctor schedule, appointments and prescription lifecycle.
8. Provider onboarding, verification, catalogue and operational workspace.
9. Collection Agent application, verification, assignment and collection workflow.
10. Admin/Staff Admin coordination and operational controls.

Each workflow needs role-specific authorization, contract tests and lifecycle tests.

## 9. Delivery roadmap

### Phase A — Baseline and inventory
- Inventory all current frontend routes, API endpoints, roles, forms and workflows.
- Record the existing request/response contracts and auth behaviour.
- Identify browser-only assumptions in frontend code.
- Establish a source-of-truth workflow map and API contract catalogue.
- No production changes and no D1 writes.

### Phase B — Website foundation
- Complete the responsive navigation, patient account separation and professional access separation.
- Improve booking validation, idempotency UX, cart synchronisation and tracking.
- Keep business rules in the Worker and use shared testable modules where appropriate.
- Add tests for every changed journey.

### Phase C — API hardening
- Add contract tests for every client-facing workflow.
- Standardise errors, pagination and idempotency where the audit shows gaps.
- Add API compatibility/versioning policy.
- Audit authentication, authorization, privacy and document delivery.
- Verify no frontend-only security assumptions.

### Phase D — Mobile feasibility spike
- Compare candidate frameworks using a small non-production prototype.
- Validate secure storage, deep links, API client, network retry, accessibility and build process.
- Confirm zero-cost toolchain feasibility.
- Record the selected framework and rationale in an ADR.

### Phase E — Patient mobile MVP
- Patient authentication and profile.
- Find a Doctor and request appointment.
- Search Tests, centre selection, centre-specific cart and booking.
- Home Collection/Centre Visit selection.
- Secure tracking and notifications.
- Add document access only after security controls pass.

### Phase F — Professional mobile workspaces
- Doctor workflow.
- Provider/Laboratory workflow.
- Collection Agent workflow.
- Admin mobile access only if operational requirements justify it; otherwise retain a secure responsive web workspace.

### Phase G — Release and maintenance
- Automated unit, API contract, integration and device tests.
- Internal Preview/beta testing with synthetic data.
- Privacy/security review and accessibility review.
- Staged release, rollback plan, crash monitoring and compatibility policy.

## 10. Testing and acceptance evidence

Keep these evidence categories separate:

1. Static/source checks.
2. Unit and regression tests.
3. API contract and authorization tests.
4. Preview runtime tests.
5. Device/browser UX tests.
6. Security/privacy tests.
7. Release and rollback evidence.

A passing build does not prove a workflow works. A workflow is accepted only after its real runtime path is exercised with authorised synthetic test data and the expected result is observed.

## 11. Constraints and release protections

- Continue on the authorised `main` branch; do not create branches or PRs without permission.
- Do not deploy to Production.
- Preserve the existing working Preview and its rollback reference.
- Do not write to D1, create test accounts in the connected database, or apply migrations without explicit approval.
- Prefer the existing Cloudflare Worker/D1 and free-tier-compatible tooling.
- No paid services or custom domain are prerequisites.
- Do not claim mobile readiness until API, authentication, privacy and workflow contract checks are evidenced.

## 12. Immediate next engineering task

Complete Phase A as a read-only audit:

1. Enumerate all Worker routes and their authorization requirements.
2. Map frontend workflows to those routes.
3. Identify browser-only dependencies and duplicated business rules.
4. Document request/response contracts and lifecycle state transitions.
5. Produce a gap list for mobile compatibility, ranked by security and workflow risk.

Only after this inventory should implementation begin on API changes or a mobile framework prototype.
