# D1 original migration-source recovery — blocker assessment

Date: 2026-12-21

## Scope and safety

Read-only source discovery for original migration files 0001–0047. No D1 writes, migrations, database reset, Worker deployment, Production changes, PR merge, or GitHub Actions run.

Target Preview database: `sahaysetu-platform-preview-db` (`c165200b-6ce6-4465-93ba-22da0b30a0bf`).

## What is verified

1. Live Preview D1 reports 47 applied migration records, numbered continuously 0001–0047, with names and applied timestamps.
2. The current repository contains `recovery/preview-d1-schema-snapshot.sql`, which has now been compared object-by-object with live Preview `sqlite_master`: 56/56 tables, 62/62 indexes and 4/4 triggers match exactly after SQL normalization.
3. The Library contains a historical D1 SQL export, `SAHAYSETU_Preview_D1_backup_2026-11-26.sql` (177,637 bytes). Its embedded migration ledger ends at 0025. It is a database snapshot with schema and data, not a directory of original migration scripts.
4. The current repository Git tree has 63 paths and no `migrations/` directory or migration SQL files.
5. GitHub code search in the current repository for `0001_initial.sql` returned no results; the GitHub commit-history query for `migrations/0001_initial.sql` returned an empty result.
6. The deployed Worker version 112 annotation points to old repository `sahaysetu2/sahaysetu-platform`, commit `e98152b7a03af9d04d34f45640a2d80af5bfa7b2`, PR #236. GitHub reads of that commit and PR returned 404 through the connected account.
7. Cloudflare Worker version-list and version-detail APIs expose deployment metadata and script ETags, not the historical source bodies for versions 1–112. The current deployed Worker modules have been preserved separately, but this does not recover the migration scripts.

## What is not recoverable from the current evidence alone

The live `d1_migrations` ledger records only migration names and applied timestamps. The current schema snapshot records only the final CREATE definitions. The historical 26-Nov backup records a post-0025 database state and data.

These sources do not establish the exact contents or per-migration ordering of SQL 0001–0047. A final-state schema diff cannot prove whether an individual change was introduced by a particular migration, whether it was a data-only migration, or whether a migration contained transitional SQL that no longer appears in the final schema.

Therefore, generating files named `0001_...` through `0047_...` from the ledger and current schema would create inferred replacements, not recover the original history. It would be unsafe to label such files original or replay them as if they were the original migrations.

## Current classification

| Evidence | Status | Meaning |
|---|---|---|
| Live migration ledger | Verified | 47 migration names and timestamps |
| Historical backup through 0025 | Verified | Post-0025 schema/data snapshot, not source SQL |
| Current schema snapshot | Verified exact match | Final current schema definitions |
| Original migration SQL 0001–0047 | Not recovered | Source-history blocker |
| Original old GitHub repo commit | Inaccessible | 404 through current GitHub connection |
| Historical Worker versions | Metadata only | No historical module or migration source returned |

## Required next input / recovery route

The next best route is to obtain a byte-preserving source archive or read access to the original `sahaysetu2/sahaysetu-platform` repository at or before commit `e98152b7a03af9d04d34f45640a2d80af5bfa7b2`, including its `migrations/` directory and repository history.

Acceptable alternatives are:
- A ZIP/Git bundle of the original repository including `.git` history.
- The original `migrations/` directory exported from the old working copy.
- A deployment/build artifact that contains the original migration SQL files.
- A user-supplied archive of the exact original files.

If none can be obtained, the fallback must be a separately named and documented **reconstructed migration plan**, with provenance for every statement and explicit uncertainty. It must not be represented as original migration history. Any executable reconstruction must be replayed only in an isolated offline database first and separately reviewed before any future deployment or database action.

## Decision

**Migration-history recovery remains blocked pending original source evidence.** The exact current schema is already preserved and verified; do not recreate or apply migrations from the ledger alone.
