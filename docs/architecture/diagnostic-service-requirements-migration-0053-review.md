# SAHAYSETU — Diagnostic Service Preparation & Screening (Migration 0053)

**Status:** Source-only migration committed to `main`; not applied to D1.  
**Migration:** `recovery/migrations/0053_diagnostic_service_requirements.sql`  
**Provenance:** Newly authored from the established Diagnostic Centre workflow requirements and the generic order-item snapshot columns introduced in migration 0051.  
**Safety:** No D1 writes, migration execution, Worker deployment, Preview/Production configuration changes, GitHub Actions, branches or PRs were performed.

## Design

Each Diagnostic Centre service offer can have one active preparation/screening guidance revision. A new Admin publication deactivates the previous revision but preserves it for historical orders.

Guidance has three concise fields:
- preparation instructions;
- screening information;
- patient acknowledgement text.

This is intentionally a small text-based model, not a complex questionnaire builder. Suitability and clinical interpretation remain with qualified Diagnostic Centre staff.

## Booking behaviour

- Patient Search Tests results and the account cart carry the active requirement revision and text.
- Checkout displays the preparation and screening information before the patient submits.
- The patient must acknowledge the current revision.
- The Worker independently checks the submitted revision against the currently active revision.
- Generic order items snapshot the exact revision, preparation text, screening text and acknowledgement text.
- If a centre changes its guidance after a service was added to a cart, checkout refreshes the current cart revision and displays the latest guidance.

## Integrity

- Revision numbers are unique per centre service.
- At most one active requirement revision exists per centre service.
- Previous revisions remain available for audit/history.
- Order snapshots are stored in the generic order-item requirement snapshot fields; later Admin edits do not rewrite historical bookings.

## Verification and release gate

Focused source-contract assertions and syntax checks cover the Admin API/UI, patient acknowledgement, server-side revision validation and order snapshots. The full repository Node test suite and Worker integration tests have not been run.

Migration 0053 has **not** been applied to Preview D1. It must be applied only after explicit user approval, together with the approved preceding source migrations in order. No Worker deployment is authorized by this document.
