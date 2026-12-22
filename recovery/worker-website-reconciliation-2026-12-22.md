# Worker SQL and website asset reconciliation — 2026-12-22

## Checkpoint

- Repository: `sahaysetu/sahaysetu-platform`
- Branch: `main`
- Main HEAD before this report: `66c635a3d8adcbc7c5fadf7b34add799d5ef2962`
- Worker: `src/worker.js`
- Worker Git blob: `2305dfd0ffb501ae4f47b7648f9dd135a50827b1`
- Worker bytes: 281,958
- Regression file: `tests/admin-security-financial-regression.test.mjs`
- Regression file blob: `1f1e7b91777ae8deabd2244bc6cc041176d5d426`
- PR #1 was already merged into `main` on 2026-12-21. This checkpoint does not create or merge another PR.

No Worker deployment, Preview deployment, D1 write, migration, Production change, or GitHub Actions run was performed. All D1 SQL checks below used read-only `EXPLAIN` statements.

## 1. Worker SQL and bind reconciliation

### Current-source inventory

| Measure | Result |
|---|---:|
| `.prepare(` call sites | 523 |
| `.batch(` call sites | 54 |
| Static/literal SQL call sites | 510 |
| Dynamic/variable SQL expressions | 13 |
| Unique static SQL shapes | 377 |
| Directly bound static SQL call sites | 474 |
| Static placeholder/bind mismatches | 0 |
| Static SQL with placeholders but no direct bind | 0 |
| Explicit batch arrays with inline prepared statements | 32 |
| Prepared statements inside those arrays | 71 |
| Inline batch placeholder/bind mismatches | 0 |
| Batch calls using dynamically assembled statement arrays | 22 |

The remaining 36 static prepared statements have no placeholders and no direct bind. The 13 dynamic SQL expressions were inspected separately; the bind expressions were checked against their generated placeholder shapes, including the 32 combinations of the Admin appointment filter query.

### Read-only SQL preparation

- **377/377** unique static SQL shapes successfully prepared with `EXPLAIN` against the current Preview D1 schema.
- **50/50** expanded dynamic SQL shapes successfully prepared with `EXPLAIN`.
- The dynamic set included the 32 appointment-filter combinations, variable `IN (...)` lists, status-dependent SQL fragments, and date-range analytics queries.
- These checks establish SQL syntax, referenced table/column validity and prepared placeholder shapes against the current schema. They do not substitute for endpoint execution or data-dependent transaction tests.

### Conditional batch repairs made

The current source includes these additional replay/concurrency guards:

1. **Diagnostic cash analytics:** fixed the missing `l` alias in the date-range reconciliation count query.
2. **Cash confirmation:** ledger receipt, status-history and audit inserts now chain from the successful unpaid-to-paid order transition. A stale concurrent request cannot reuse an existing ledger row to create duplicate history/audit records.
3. **Privacy deletion review:** the user anonymisation transition is conditional on the still-pending deletion request and an active account. Booking de-identification, session revocation, retention event and request completion are tied to the unique anonymised email created by that winning transition.
4. **Doctor telemedicine acknowledgement:** an upsert cannot overwrite an acknowledgement that another concurrent request already recorded.
5. **Telemedicine record issuance:** revocation, completion/revision events and audit are tied to the exact newly inserted record version and access-token hash, not merely to a version number that another request may already have created.
6. **Collection-agent milestones:** collection history and audit inserts now depend on the status-history row inserted by the current successful transition, not on an older matching event key.
7. **Laboratory diagnostic status:** the audit row is conditional on the current status-history insert.
8. **Provider and Admin booking status:** audit inserts now immediately follow and depend on the winning conditional service-request status update, before subsequent collection-job mutations.
9. **Self-service patient deletion:** the account-disable write requires an active account; the retention event follows only a successful disable, and the endpoint checks the affected-row result.
10. **Admin cash-payment history:** the 300-order page now fetches status history in 100-reference chunks to stay within D1's SQL-variable limit.

The Admin cash-payment history page can return 300 orders. Its original single `IN (...)` history lookup exceeded Preview D1's SQL-variable limit at 300 references. It now processes references in chunks of 100; the 100-reference query passes read-only `EXPLAIN`. The 300-reference failure was reproduced before the repair.

The 54 batch call sites were inventoried. All 32 inline arrays (71 statements) have matching static placeholder/bind counts. The 22 dynamically assembled arrays were reviewed for their state-transition gates, audit ordering, and post-batch affected-row checks. The repairs above close the stale replay gaps identified in that review.

### Regression coverage and execution status

- The eight repository test files now contain **98 statically detected** `test(...)`/`it(...)` declarations.
- The Admin/security/financial regression file contains 61 declarations, including new assertions for privacy deletion, cash receipt idempotency, telemedicine version-token binding, agent milestone replay, provider/Admin status audits, Doctor acknowledgement and self-service deletion.
- The newly added source predicates were manually checked against the current Worker text. `tests/live-preview-frontend-reconciliation.test.mjs` adds six source-contract tests spanning the changed homepage, Agent authentication/session cleanup, rejected-assignment Worker-to-journey mapping, cash reconciliation and V2 availability guard. Static in-memory source assertions passed 6/6; this is not Node test execution.
- **Native Node test execution has not been run.** The repository checkout is not available in the execution container through the connected GitHub file API. Static assertions and D1 `EXPLAIN` results are not represented as a passing `node --test` run.
- Current package scripts remain `npm run check`, `npm test`, and `npm run verify`; no separate build or TypeScript-check script is defined.

## 2. Website asset inventory and exact comparison

The preserved Preview capture contains four HTML entry pages and 16 JavaScript/CSS resources. All 20 captured text files were compared by Git blob SHA-1 against the current `public/` candidate.

- HTML pages: **3/4 exact**.
- JavaScript/CSS resources: **12/16 exact**.
- Combined: **15/20 exact**.
- Missing linked candidate files: **0**. All script and stylesheet references in the four current candidate HTML pages resolve to files in `public/`.

### Five intentional/semantic differences requiring runtime acceptance

| Captured reference | Current candidate | Reference → candidate bytes | Reference → candidate blob | Observed difference |
|---|---|---:|---|---|
| `pages/index.html` | `public/index.html` | 78,089 → 77,246 | `1d9711e81669a0c75405626eba1aae4da09140a3` → `9ee7f24c4b487cabf5cc790b8f184bd57a756135` | Candidate improves the Agent sign-in heading/intro and adds a direct Create an account shortcut; it also removes the obsolete single-session Admin availability form from the homepage. |
| `assets/admin-centre.js` | `public/admin-centre.js` | 85,006 → 90,988 | `7922d867b5af20293ea3ce45481a7e4ae5299d50` → `76d822c7fc60ab43af3a4f7fb23c915c783b4f8d` | Base cash analytics already exists in the reference; candidate adds the duplicate-receipt anomaly count, OPD session edit/deactivation, and clinic-closure / Doctor-exception edit/remove controls. |
| `assets/app.js` | `public/app.js` | 190,246 → 190,433 | `3656bc660d875d491bab4ed958c861fa8b283ed8` → `1689eae3daa8011a411cfd7d9b3300d52fc6d5e2` | Candidate removes the legacy single-session Admin availability writer and adds logout of a just-issued staff session when a non-Agent role is entered in Agent sign-in. The read-only Admin availability GET remains; schedule writes use the revision-checked V2 Control Centre. |
| `assets/journey-track.js` | `public/journey-track.js` | 6,219 → 6,344 | `8d1de1ad5c2284fad92948be58d4d9a9c4efe216` → `bdc6f5ceaaccb0bc0c88f131e82d7aa9e40e5dc2` | Candidate recognises `agent_assignment_rejected` and displays the awaiting-reassignment state. |
| `assets/styles.css` | `public/styles.css` | 131,415 → 133,354 | `892592b8071ea9e780fbd65d36d4a4000e49ba75` → `f9872725146b47fd97c744f1bad6183104e9545c` | Candidate adds the responsive Collection Agent sign-in/forgot-password layout. |

The other 15 text files have identical Git blob IDs. The captured originals remain preserved under `recovery/live-preview-reference-2026-12-21/`; no candidate was overwritten with the older reference.

### Binary logo

- `public/sahaysetu-logo.png` is present in the current repository.
- Size: 332,161 bytes.
- PNG signature is valid; dimensions: 1536 × 1024.
- Git blob: `8ed847b68ed8215453636bddcac7a4d1e0d25f3d`.
- The previously captured Preview response recorded ETag `8ed847b68ed8215453636bddcac7a4d1`.
- This supersedes the older recovery-manifest note that the logo bytes were still missing.

This closes the captured 20-file text inventory and confirms all current HTML script/style references resolve. It does not establish browser/runtime acceptance for the five changed files or rule out assets loaded dynamically from API responses.

## 3. Remaining gates

1. Run `npm run check`, `npm test`, and `npm run verify` natively against this exact `main` checkpoint, preserve full logs and repair/re-run any failures.
2. Original migration SQL bodies 0001–0047 remain unrecovered (0/47 authenticated originals). The live migration ledger and current schema snapshot do not reconstruct historical SQL bodies; no fabricated migrations were added.
3. Only after native checks and the migration-baseline decision should isolated Preview deployment and six-role runtime acceptance be considered.

Production remains untouched. Preview D1 has not been written or migrated during this reconciliation.


## 4. Follow-up semantic review and executed verification — 2026-12-22

### Five-file review

The preserved reference files were compared directly with the candidate files. Candidate-only and reference-only line counts are:

| File | Reference lines | Candidate lines | Reference-only lines | Candidate-only lines |
|---|---:|---:|---:|---:|
| `index.html` | 47 | 47 | 5 | 5 |
| `admin-centre.js` | 161 | 161 | 6 | 6 |
| `app.js` | 864 | 862 | 10 | 8 |
| `journey-track.js` | 54 | 54 | 3 | 3 |
| `styles.css` | 1,155 | 1,199 | 0 | 36 |

Line counts are informational; several source files contain very long/minified lines. The semantic review confirmed:

- **Homepage:** the candidate changes the Collection Agent sign-in presentation and adds a direct application shortcut. The existing patient account forms and main entry-point structure remain present. The candidate removes the retired Admin single-session availability form.
- **Admin centre:** cash analytics now includes duplicate-receipt anomaly reporting. Candidate UI adds edit/deactivate controls for clinic OPD sessions and edit/remove controls for clinic closures and Doctor exceptions. The Worker has corresponding routes; session deactivation is Admin-gated and appointment-conflict guarded, while closure and Doctor-exception updates/deactivation require Super Admin.
- **Shared app:** the candidate removes the legacy Admin single-session availability submitter. Agent sign-in now calls the staff logout endpoint to revoke a just-issued session if the returned role is not `collection_agent`. Agent assignment response controls call `POST /api/v1/agent/job/respond`; the Worker route is present and records rejection/history before reassignment.
- **Journey tracking:** `agent_assignment_rejected` is mapped to the assigned/reassignment stage and shown as “Agent declined assignment — awaiting reassignment”. This matches the Worker rejection transition and avoids displaying the rejected assignment as an active collection.
- **Stylesheet:** the candidate adds Agent sign-in and forgot-password layout rules, including flexible form sizing, focus visibility, and a narrow-screen media query. CSS source inspection does not establish actual rendered layout at tablet/mobile widths.

No unexplained semantic defect was confirmed in this five-file source review. The five candidate differences remain intentionally preserved. This is not a browser acceptance result.

### Test coverage and latest run

The existing `tests/live-preview-frontend-reconciliation.test.mjs` contains six source-contract tests covering:
- Separate Agent application, sign-in and recovery forms.
- Agent application/login/forgot-password caller-to-Worker route alignment.
- Revocation of a newly issued wrong-role staff session.
- Rejected-assignment Worker transition and patient journey rendering.
- Read-only Admin cash reconciliation and duplicate-receipt reporting.
- Revision-checked V2 Admin availability publishing and retirement of the legacy writer.

The latest Cloudflare Workers Build for the exact `main` checkpoint ran `npm run verify` and completed successfully:
- Build ID: `be979a4e-805a-4bb9-804d-df14212c7a1a`
- Test runner: **101 tests, 101 passed, 0 failed**
- The `verify` script includes Worker and frontend JavaScript syntax checks followed by `npm test`.
- The configured deploy command is a no-op verification message; this build did not deploy the Worker.

This is executed verification in Cloudflare Workers Builds, not a local/native run from a developer checkout and not live browser/runtime acceptance.

### Current remaining blockers and safety

1. Browser/runtime acceptance of the five changed frontend resources and six role workspaces remains pending.
2. A Preview Worker deployment is required to test the candidate against the existing Preview environment. It has not been authorised or performed in this step.
3. Original migration SQL files 0001–0047 remain unauthenticated/unrecovered. Do not reconstruct them from the current schema snapshot or apply any migration as part of this audit.
4. Preview D1 remains unchanged; Production remains untouched.
