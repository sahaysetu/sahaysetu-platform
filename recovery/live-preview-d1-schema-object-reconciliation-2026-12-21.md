# Live Preview D1 schema object reconciliation — 2026-12-21

## Scope

A fresh, read-only comparison was performed between Cloudflare Preview D1 `sqlite_master` and the committed schema snapshot:

- Database: `sahaysetu-platform-preview-db`
- Database ID: `c165200b-6ce6-4465-93ba-22da0b30a0bf`
- Account ID: `13c08b52728508bc993b47ad8e352d4c`
- Snapshot: `recovery/preview-d1-schema-snapshot.sql`
- Branch at start of comparison: `repair/conditional-batch-integrity`
- Branch HEAD at start: `8257b4f07ac170b377355127c127b9d3383ae47e`

No D1 write, migration, import, restore, Worker deployment, Production change, PR merge or GitHub Actions workflow was performed.

## Live schema object inventory

The live `sqlite_master` read returned **122 objects**:

| Object type | Live count | Snapshot count | Result |
|---|---:|---:|---|
| Tables | 56 | 56 | All names and definitions match |
| Explicit indexes | 62 | 62 | All names and definitions match |
| Triggers | 4 | 4 | All names and full bodies match |
| **Total** | **122** | **122** | **No missing or extra objects** |

The inventory includes Cloudflare's `_cf_KV` table and `d1_migrations`. The live D1 Studio table inventory also returned the expected 56 table names.

## Definition-level comparison

- **Tables:** all 56 live CREATE TABLE definitions match the committed snapshot. This compares the declared columns, data types, nullability, defaults, primary keys, UNIQUE constraints, CHECK constraints and foreign-key clauses.
- **Indexes:** all 62 explicit CREATE INDEX definitions match the snapshot, including uniqueness and partial-index predicates.
- **Triggers:** all four complete CREATE TRIGGER bodies match the snapshot. The initial semicolon-delimited parser stopped at an internal trigger-body semicolon and falsely flagged four differences; a corrected full-trigger-body comparison confirmed all four match. The only residual textual difference is a final semicolon/formatting convention.
- **Object inventory:** no live object is missing from the snapshot, and no snapshot object is absent from live Preview D1.

This closes the live-schema-object-to-snapshot reconciliation for the current Preview database. The snapshot remains a current-schema reconstruction, not original migration history.

## Foreign-key consistency

The read-only table-valued pragma query `SELECT * FROM pragma_foreign_key_check` returned **zero rows**. No current foreign-key violations were reported by that check.

The D1 Studio interface refused `PRAGMA integrity_check` / `pragma_integrity_check` with a not-authorized response. Therefore a full SQLite integrity-check result is **not claimed**.

## Worker SQL-to-schema reconciliation remains separate

The earlier static SQL inventory recorded:
- 47 distinct table names referenced by Worker SQL; all 47 exist in live Preview D1.
- 522 `.prepare(` call sites and 54 `.batch(` call sites.
- Directly visible bind counts matched in the previously enumerated statements.
- Remaining open work: resolve dynamic/concatenated SQL shapes, inspect unqualified identifiers, enumerate every branch-specific bind shape and finish batch conditional-write semantics.

The current schema match does not close those Worker SQL execution/transaction checks. The audit remains open until those are completed with source-level evidence and executed regression coverage.

## Migration provenance remains unresolved

- The recovered migration ledger records 47 historical migration entries.
- Original migration SQL files 0001–0047 have not been fully recovered.
- This report does not reconstruct or claim original migration source.
- The current schema snapshot must not be applied as a migration.
- Any reconstructed migration must be clearly labelled, evidence-backed and replay-tested offline before any future Preview migration is considered.

## Result and next action

**Schema snapshot reconciliation: complete for current live object definitions.**

Remaining recovery gates:
1. Finish Worker SQL-to-schema and batch semantics audit.
2. Recover original migration SQL or establish documented evidence that it is unavailable.
3. Keep schema snapshot and migration reconstruction separate.
4. Execute the consolidated native build/test suite before Preview verification.

No D1 rows were written by the schema and foreign-key reads. Production was untouched.
