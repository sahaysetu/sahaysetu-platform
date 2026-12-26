# Worker SQL, migration provenance and verification gate — 2026-12-21

## Checkpoint

- Repository: `sahaysetu/sahaysetu-platform`
- Branch: `repair/conditional-batch-integrity`
- Branch HEAD: `d3251008eefd00caae76fa4a54e66d8c73a01cb2`
- Candidate Worker: `src/worker.js`, Git blob `7a8e26ba17e4b1d5ccd52256c5009c98d423df68`, 280,560 bytes.
- Preview D1 schema snapshot: 56 tables, 62 explicit indexes, 4 triggers; all definitions match the live Preview catalog. The foreign-key check returned zero rows.
- PR #1 remains draft and unmerged.

## Worker SQL audit — current source inventory

A fresh source inventory of the exact branch-head Worker found:
- 521 `.prepare(` call sites.
- 54 `.batch(` call sites.
- A source-pattern heuristic found 70 prepare expressions with nearby string concatenation. This is an inventory signal, not a count of unique executable SQL shapes.
- The earlier 32-filter Admin appointment query had all 32 predicate combinations enumerated with matching placeholder/bind counts on an older Worker blob. Earlier audits also found 69 directly visible batch statements with matching placeholder/bind counts on an older source revision.

**Important revision boundary:** the previous detailed SQL/bind report audited Worker blob `ed27f4a7a97ed0aa94e7bff63b70785558a9c25c`; the conditional-batch repair report audited `a319aac4062582daf811d02ab8847dab3474fdbd`; current branch HEAD is `7a8e26ba17e4b1d5ccd52256c5009c98d423df68`. The earlier counts and findings must not be silently attributed to this newer blob.

The current Worker SQL-to-schema audit is **not closed**. This pass did not execute a complete SQL parser/prepare pass, prove every unqualified identifier, validate every runtime bind branch, or test every conditional batch branch. The 54 batch call sites remain subject to current-blob statement expansion and transaction-order review. The availability publication-table versus legacy Worker-path question also remains open pending original migration intent.

## Migration provenance — 0001–0047

The live Preview `d1_migrations` ledger verifies 47 migration names and applied timestamps. The historical 26-Nov-2026 SQL backup contains a database snapshot and ledger only through 0025; it is not original migration source. The current schema snapshot proves only the end-state definitions.

- Original SQL files recovered/authenticated: **0 of 47**.
- Migration names/timestamps verified from live ledger: **47 of 47**.
- Original SQL bodies: **unrecovered for 0001–0047**.
- Reconstructed replacement migrations created: **none**.

No fake original migration files were generated. The existing provenance register records every filename, timestamp and evidence classification:
`recovery/migration-history-provenance-register-2026-12-21.md`.

## Native test/build verification

The current package scripts are:
- `npm run check`: Worker and frontend JavaScript syntax checks.
- `npm test`: Node test runner over `tests/*.test.mjs`.
- `npm run verify`: check followed by test.

The repository contains seven `.test.mjs` files and 86 statically detected `test(...)`/`it(...)` declarations. **Static declaration count is not executed test evidence.**

The execution container has Node.js 22.16.0 and npm 10.9.2 but has no repository checkout or `.git` directory. Outbound GitHub access from that container is unavailable; the GitHub connector can read/write repository files but cannot provide a local shell checkout. Therefore:
- `npm run check`: NOT RUN.
- `npm test`: NOT RUN.
- `npm run verify`: NOT RUN.
- Build/type-check: no separate build or TypeScript check is defined in the current `package.json`; no build was run.

The previous lightweight assertion harness and static scans are not substitutes for the native Node test runner. Preserve that distinction. To unblock execution, supply/mount a ZIP or Git bundle of this exact branch HEAD (including the seven tests and public assets) into the execution container. Then run Node/npm version capture, `npm run check`, `npm test`, and `npm run verify`, preserving full logs and exit codes.

## Preview and six-role runtime verification gate

**Not authorized to proceed yet because the preceding gates are not satisfied.** No Preview deployment was performed in this pass. No D1 writes/migrations, Production changes, PR merge, or GitHub Actions runs were performed.

The six role workspaces (Admin, Staff Admin, Provider, Collection Agent, Doctor, Patient) must be tested only after:
1. current-blob SQL/dynamic-bind/conditional-batch reconciliation is complete;
2. migration provenance is resolved or explicitly accepted as unavailable with a separately reviewed baseline strategy;
3. native test/check/verify results pass;
4. any failures are repaired and the complete suite is rerun successfully.

## Decision

Recovery is partially complete, but the requested sequence has **not reached the Preview gate**. Do not deploy or claim six-role acceptance. The immediate hard blocker is a local checkout of the exact branch HEAD for native execution; original migration source remains unavailable and must not be fabricated.
