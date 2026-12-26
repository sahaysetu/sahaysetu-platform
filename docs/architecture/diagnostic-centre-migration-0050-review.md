# Diagnostic Centre catalogue foundation — migration 0050

**Status:** Applied to SAHAYSETU Preview D1 on 2026-12-24 20:13:29 (as recorded in the live `d1_migrations` ledger). This file remains a review record, not proof of the original migration execution command.
**Target:** SAHAYSETU Preview D1.
**Baseline:** 93d6007d195e7e67f181a74ccf49469733c47935.

## What this adds

- Canonical department taxonomy for pathology, radiology/imaging, cardiac, pulmonary, urology and other diagnostics.
- Reusable service definitions, independent of provider pricing and capabilities.
- Optional physical branches linked to existing laboratory provider identity.
- Centre-specific service offers with price, discount, fulfilment flags, publication and verification state.
- Equipment/capability records with separate Admin verification metadata.
- Unique legacy mapping slots for existing lab_tests and lab_packages; no automatic backfill or duplicate commercial records.

## Integrity controls

- The migration does not impose provider-type ownership triggers or database-level centre-owner authorization.
- Admin authority is enforced by authenticated Worker role checks; Admin can manage all Diagnostic Centres.
- Basic foreign keys remain to prevent references to nonexistent providers, branches, departments, or legacy catalogue rows. A branch/provider composite foreign key prevents structurally attaching a branch to a different provider record; this is data integrity, not an Admin permission boundary.
- Generic offers are unique per centre, optional branch and service definition.
- Existing roles, tables, IDs, orders, prices, reports and tracking rows are unchanged.

## Deliberate exclusions

This migration does not yet add preparation/screening requirements, generic order items, service-specific schedules, patient search endpoints, or dashboard write controls. Those require separate migrations and tested API contracts. No service definitions are inferred from existing free-text test names.

## Verification required before approval

1. Apply the SQL to a disposable SQLite copy of the exact Preview schema snapshot.
2. Check foreign keys, indexes, and idempotent re-execution; confirm non-laboratory provider types are not blocked by ownership triggers.
3. Verify no existing rows or schema objects are changed.
4. Review the proposed initial department seeds.
5. The 0050 migration is already recorded as applied in Preview D1. Do not reapply it or infer the execution command from this review file.

The live ledger confirms 0050; migrations 0051–0053 remain unapplied. No additional D1 migration was run during the current reconciliation.
