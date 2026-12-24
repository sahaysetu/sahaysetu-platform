# Diagnostic Centre catalogue foundation — migration 0050

**Status:** Authored on main; not applied to any database.
**Target:** SAHAYSETU Preview only, after separate migration approval.
**Baseline:** 93d6007d195e7e67f181a74ccf49469733c47935.

## What this adds

- Canonical department taxonomy for pathology, radiology/imaging, cardiac, pulmonary, urology and other diagnostics.
- Reusable service definitions, independent of provider pricing and capabilities.
- Optional physical branches linked to existing laboratory provider identity.
- Centre-specific service offers with price, discount, fulfilment flags, publication and verification state.
- Equipment/capability records with separate Admin verification metadata.
- Unique legacy mapping slots for existing lab_tests and lab_packages; no automatic backfill or duplicate commercial records.

## Integrity controls

- New centre, branch, equipment and offer ownership is constrained to existing providers with provider_type='laboratory'.
- Composite branch/provider foreign keys and triggers reject cross-centre branch assignments.
- Legacy test/package mappings must point to records owned by the same centre.
- Generic offers are unique per centre, optional branch and service definition.
- Existing roles, tables, IDs, orders, prices, reports and tracking rows are unchanged.

## Deliberate exclusions

This migration does not yet add preparation/screening requirements, generic order items, service-specific schedules, patient search endpoints, or dashboard write controls. Those require separate migrations and tested API contracts. No service definitions are inferred from existing free-text test names.

## Verification required before approval

1. Apply the SQL to a disposable SQLite copy of the exact Preview schema snapshot.
2. Check foreign keys, trigger behaviour, indexes, and idempotent re-execution.
3. Verify no existing rows or schema objects are changed.
4. Review the proposed initial department seeds.
5. Obtain explicit approval before any Preview D1 migration.

No D1 migration was run while creating this file.
