# SAHAYSETU — Generic Diagnostic Service Scheduling (Migration 0052)

**Status:** Source-only migration draft committed to `main`; not applied to D1.  
**Migration:** `recovery/migrations/0052_diagnostic_service_schedules.sql`  
**Provenance:** Newly authored from the read-only Preview D1 schema and established SAHAYSETU scheduling requirements.  
**Safety:** No D1 writes, migration execution, Worker deployment, Preview/Production configuration changes, GitHub Actions, branches or PRs were performed.

## Design

Generic service availability is separate from legacy pathology scheduling. A publication belongs to one centre service, optional branch and fulfilment method (Centre Visit or Home Collection). It has an effective date range, timezone, revision and publication state.

Availability is represented as:
- weekly days and opening time ranges;
- date-specific closures or replacement time ranges;
- a capacity value for each published time window.

The patient-facing journey remains simple: choose a date and time within available operating hours. No generated slot catalogue or separate slot-system UI is introduced.

The generic booking context records the exact schedule publication, window and revision used at submission. Legacy pathology schedule tables and their API contract remain untouched.

## Integrity and operational rules

- Schedule publication must match the selected centre-service offer and provider.
- An optional branch must belong to the same provider.
- One currently published schedule is allowed per service, branch and fulfilment method.
- New publication revisions supersede the prior published revision; this transition must be performed atomically by the Worker.
- Date exceptions support a full closure or explicit replacement opening window.
- The Worker must validate the service offer's supported fulfilment method, effective dates, branch, weekday, local time and remaining capacity at booking.
- The Worker must not trust client-submitted schedule IDs, capacity or price.
- Generic booking idempotency must be checked before schedule availability so retries return the original reference.

## Verification performed

Migration 0052 was executed in a disposable in-memory SQLite database after migration 0051, using parent-table definitions derived from the read-only Preview D1 schema inspection. The SQL executed successfully and `PRAGMA foreign_key_check` returned no violations.

This is a focused SQLite schema check, not a full migration suite or Worker integration test. The migration has **not** been applied to Preview D1. No live D1 data or migration ledger was changed.

## Next implementation gate

The next source work is the Worker API and Admin/patient UI integration: publish/revise schedules, read available dates and windows, validate capacity during booking, and expose only verified, active, published offers. Generic patient checkout must remain unavailable until this work and the centre/Admin/Agent tracking paths pass regression tests.
