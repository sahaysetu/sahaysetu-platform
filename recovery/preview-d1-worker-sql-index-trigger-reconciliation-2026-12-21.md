# Worker SQL, index, and trigger reconciliation — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform`
Branch audited: `main`
Worker blob: `ed27f4a7a97ed0aa94e7bff63b70785558a9c25c`
Schema snapshot blob: `cf1d0dacd2103bd8726ff6e337ccf12beacc695f`
Target: Preview D1 `c165200b-6ce6-4465-93ba-22da0b30a0bf`

## Safety

All Cloudflare D1 operations in this pass were read-only schema/catalog queries. They returned `changed_db=false` and `rows_written=0`. No migration, Worker deployment, Preview deployment, Production operation, or data mutation was performed.

## Worker SQL inventory and column-reference pass

Static source inventory of `src/worker.js`:

- 522 `.prepare(` call sites.
- 54 `.batch(` call sites.
- 527 SQL-looking quoted literal occurrences in the source scan; 385 distinct literal strings after deduplication.
- 47 distinct table names referenced by the SQL scan; all 47 exist in live Preview D1.
- The source contains a small amount of SQL assembled from string fragments, so source-literal count is not the same as the number of executable statements.

The dotted/qualified-column pass mapped table aliases from FROM/JOIN/UPDATE/INTO clauses and checked every resolved `alias.column` reference against the current table definition. It found zero missing dotted-column references across the 385 distinct literal strings. One qualifier token (`x`) could not be mapped as a table alias and was not treated as a confirmed missing column.

Earlier explicit INSERT column-list and UPDATE assignment checks also found zero missing columns.

### Important remaining limitation

This is not yet a complete SQL compilation or unqualified-column proof. A read-only D1 EXPLAIN compilation attempt encountered SQL literals that are fragments assembled with string concatenation, and the automated batch isolation exceeded the tool-call ceiling before a complete per-statement result set could be collected. The following are still required before the Worker SQL phase can be called complete:

1. Resolve the concatenated appointment-operations query into its final SQL shapes and validate each supported filter combination.
2. Inspect the remaining unqualified identifiers in SELECT, WHERE, GROUP BY, HAVING, ORDER BY, RETURNING and conflict clauses.
3. Validate every prepared statement's bind count and branch-specific SQL shape, including all 54 batch call sites.
4. Run a successful, fully enumerated read-only EXPLAIN/prepare compilation pass (without executing writes) or equivalent local SQLite compilation against a faithful current schema.

Do not mark the full Worker SQL audit closed on the basis of the zero dotted-column result alone.

## Index reconciliation

The current schema snapshot contains 62 explicit index definitions. All 62 names exist in live Preview D1, and live Preview has no extra explicit index absent from the snapshot.

After normalizing harmless SQL formatting and the snapshot's trailing semicolons, the 62 live index definitions match the committed schema snapshot. No substantive definition mismatch was found in this pass.

The six partial indexes and predicates are:

- Unique `idx_agent_applications_pending_email`: `status='pending'`.
- Unique `idx_availability_one_current_publication`: `status='published'`.
- Unique `idx_diagnostic_status_history_event`: `event_key IS NOT NULL`.
- Unique `idx_patient_addresses_one_default`: `is_default=1`.
- Unique `idx_service_requests_global_idempotency`: `idempotency_key IS NOT NULL`.
- Unique `idx_service_requests_idempotency`: `idempotency_key IS NOT NULL`.

Historical index delta remains:

- 42 explicit historical indexes.
- 62 current explicit indexes.
- 21 added current indexes.
- One historical index absent: `idx_active_provider_slot`.
- The pre-existing `idx_telemedicine_events_ref` definition has no semantic change; only formatting differed.

The missing historical `idx_active_provider_slot` was a partial unique active-slot index. Current Preview instead has insert/update OPD-capacity triggers. This is a real enforcement-model change and should be attributed to original migration evidence, not assumed to be equivalent merely because both relate to booking slots.

### Index-to-Worker observations

A static table-name/column-text cross-check found five indexes whose table is not directly referenced by `src/worker.js`:

- `idx_availability_one_current_publication`
- `idx_availability_publication_history`
- `idx_availability_publication_sessions_lookup`
- `idx_diagnostic_reports_request`
- `idx_password_recovery_attempts_email_time`

The first three support the new availability-publication schema and are used by the database triggers / may be used by code outside the Worker file. The latter two are not referenced by the audited Worker source. This is not proof that either is redundant; their ownership and lifecycle should be traced to migrations and other repository components.

A notable alignment gap was found: `src/worker.js` contains no references to `provider_availability_publications`, `provider_availability_publication_sessions`, or `availability_publication_id`, although the current D1 schema and triggers implement publication-aware availability. The Worker does reference legacy `provider_availability` and `provider_availability_revisions`. This needs explicit investigation: determine whether Preview is intentionally operating through the legacy fallback or whether the publication-based V2 write/read path is missing from this Worker source. Do not change the schema or disable the triggers to mask the discrepancy.

## Trigger reconciliation

All four live trigger names exist in the committed current schema snapshot. Full trigger definitions were compared after extracting each complete trigger body (including nested CASE END clauses) and normalizing whitespace/quoting. All four match exactly in substance:

1. `trg_service_request_availability_publication_insert`
2. `trg_service_request_availability_publication_update`
3. `trg_service_request_opd_capacity_insert`
4. `trg_service_request_opd_capacity_update`

The four triggers reference only columns that exist on their target `service_requests` table; the publication and capacity trigger queries reference existing columns on `provider_availability_publications`, `provider_availability_publication_sessions`, `provider_availability`, and `clinic_sessions`.

### Trigger behaviour reviewed

- Publication insert/update guards run for non-diagnostic service requests when `availability_publication_id` is non-null.
- They require publication/provider/revision/type/clinic scope to match, enforce effective date bounds, match weekday, require the complete slot to fit inside the published session, and enforce slot alignment.
- OPD insert/update capacity guards count existing pending, accepted and confirmed bookings for the same provider/clinic/date/time.
- When a publication id is supplied, capacity comes from the matching published session.
- Without a publication id, telemedicine falls back to capacity one; clinic OPD uses the intersecting active provider availability and active clinic session capacities.
- The update trigger excludes the row being updated by `OLD.id` before counting, avoiding self-counting.

No trigger body changes were made. The source-to-trigger integration question above remains open because the Worker source currently does not populate or read the publication id.

## Recovery phase status

Completed in this pass:
- Live index inventory and definition comparison: 62/62 matched snapshot.
- Live trigger inventory and complete-body comparison: 4/4 matched snapshot.
- Trigger target-column existence checks: no missing columns.
- Worker table inventory: 47/47 tables exist.
- Qualified alias.column checks: zero missing references.
- Index historical delta preserved and reviewed.

Still open:
- Full Worker SQL compilation / unqualified-column and bind-shape proof.
- Availability V2 publication path integration versus intentional legacy fallback.
- Migration attribution for the removed active-slot unique index and changed collection-agent uniqueness/default semantics.
- Migration-by-migration reconstruction of original SQL 0001–0047 from original evidence.

No migrations or deployments should be considered authorized by this report. Keep all further verification read-only until the recovery phase is complete.


## Follow-up SQL compilation and query-shape checks

A further read-only pass was performed against the same Preview D1 and current `main` Worker source.

- Re-enumerated 509 direct double-quoted `.prepare("...")` calls, representing 373 distinct literal SQL strings. One dynamic prepared statement remains: the Admin appointment-operations query assembled from five optional filters.
- Enumerated all 32 combinations of those five optional filters. In every generated branch, the number of SQL placeholders equals the number of values appended to the bind array. This validates the source's branch-construction logic; it is not a runtime test of every branch.
- Read-only SQLite `EXPLAIN QUERY PLAN` compilation succeeded for seven representative joined SELECTs: Admin appointment operations (unfiltered and all five filters), diagnostic cart, diagnostic order detail, Doctor appointment list, laboratory order list, provider-clinic listing, and Doctor exception listing.
- Read-only SQLite `EXPLAIN` compilation succeeded for six representative DML statements: clinic session update, clinic closure update, Doctor exception update, guarded availability insert, diagnostic cash-ledger insert, and guarded service-request status update.
- The joined-query unqualified-column heuristic surfaced candidates, but manual triage found no confirmed ambiguous-column failure in the sampled statements. Most candidates were unqualified columns belonging to the outer DML target or to the single source table in an INSERT…SELECT. This heuristic is not a substitute for a complete parser/prepare pass.
- All above SQL checks were read-only; no statement was executed as a write.

## Updated remaining limitation

The representative EXPLAIN checks do not cover every one of the 373 distinct SQL literals, all bind expressions, or all 54 total `.batch(` call sites. The direct literal scan sees 33 batch calls with inline array literals; additional batch calls use prebuilt arrays or other expressions. A complete statement-by-statement compile and bind audit remains open. No claim is made that all Worker SQL has been compiled or executed.


## Batch and bind-argument audit — follow-up

Worker source audited: `src/worker.js`, blob `ed27f4a7a97ed0aa94e7bff63b70785558a9c25c`.

### Bind-count results

- Re-enumerated all 54 `.batch(` call sites.
- The 32 call sites with directly visible prepared statements contain 69 prepared statements.
- All 69 directly visible statements have matching SQL placeholder counts and `.bind()` argument counts.
- A source-wide pass covered 522 `.prepare(` call sites. It found no static SQL statement with placeholders but no direct `.bind()` call.
- The apparent count mismatches in dynamically assembled SQL are not confirmed defects:
  - weekday replacement SQL adds one placeholder for each selected weekday and spreads the same `days` values into `.bind()`;
  - diagnostic test/cart queries add one placeholder per selected test ID and spread the same ID arrays into `.bind()`;
  - diagnostic cash analytics inserts the two date placeholders through a shared SQL fragment and binds `from,to`;
  - the Admin appointment-operations query appends a matching bind value whenever it appends a filter predicate. All 32 combinations of its five optional filters were enumerated previously and had matching placeholder/bind counts.
- Other dynamic IN-list queries use arrays bounded by the route's current maximum result/test counts. This pass confirms the construction pattern, not a runtime test at every possible array length.
- 22 batch call sites pass preconstructed statement arrays or other expressions and therefore require branch/array-expansion review beyond counting the directly visible statements.

### Confirmed transaction-logic risk requiring repair and regression coverage

**Telemedicine record issuance — source line 394**

The batch at lines 391–399 performs:
1. an optimistic-version guarded update of `telemedicine_encounters`;
2. a conditional insert of the new `telemedicine_record_versions` row, guarded by `changes()=1`;
3. an unconditional revocation of older record versions.

If the first guarded update affects zero rows because the encounter version changed concurrently, the second insert is skipped, but the third statement still revokes existing versions. The batch can therefore complete successfully, after which the handler detects the failed first/second result and returns HTTP 409. The older prescription links may nevertheless already have been revoked by the committed batch.

This is a real control-flow defect in the current source, not a bind-count mismatch. The repair should ensure old versions are revoked only when the new version was successfully inserted in the same successful issuance path, and add a concurrency regression test proving that a rejected stale issuance leaves the previous valid version and access token untouched. No source change was made during this audit.

### Additional transaction edge case to keep under review

**Home-collection plan update — source lines 749–756**

The batch first updates `collection_jobs`, then updates `service_requests` only when the preceding statement changed a row. The handler checks both results after the batch has returned. If the job update succeeds but the linked service-request update affects zero rows, the handler returns 409 after the first update has already committed. The normal foreign-key and lifecycle invariants may make this state uncommon, but the code does not make the two affected-row conditions a rollback condition. Add a regression case for a missing/inconsistent parent row or otherwise enforce the invariant before treating the batch as fully atomic.

### Batch patterns reviewed in this pass

The visible and constructed batches cover password reset/session revocation, account registration and deletion, consultation/prescription issuance, provider request status, diagnostic cart and order creation, laboratory status updates, collection-agent assignment/collection lifecycle, cash payment ledger creation, account recovery, provider application review, clinic scheduling/closures/exceptions, availability publication, diagnostic catalogue/package creation, and privacy-request review.

The source uses sequential `changes()=1` guards in several batches to conditionally apply dependent writes and audit rows. These guards must be reviewed as ordered statement chains: an intermediate statement affecting zero rows can suppress later dependent history/audit statements even when an earlier business-state update has already succeeded. A complete per-branch runtime test is still outstanding.

### Corrected representative EXPLAIN count

The earlier follow-up section says seven representative joined SELECTs. The actual checks included **eight** successful joined-query plans: Admin appointment operations (unfiltered and all five filters), diagnostic cart, diagnostic order detail, Doctor appointment list, laboratory order list, provider-clinic listing, and Doctor exception listing.

### Status

- Static placeholder/bind count: **no confirmed mismatch** in the directly bound static SQL.
- Dynamic SQL: construction reviewed; no confirmed placeholder mismatch in the enumerated cases.
- Batch call-site inventory: **54/54 enumerated**.
- Directly visible batch statements: **69/69 placeholder counts match bind argument counts**.
- Batch transaction semantics: **not closed**; at least one confirmed telemedicine stale-version revocation defect requires repair and regression coverage.
- No Worker source, D1 data, schema, migration, or deployment was changed in this audit update.


## Conditional-write ordering review — remaining batch branches

This pass reviewed the remaining batch construction and result-handling branches in `src/worker.js` at blob `ed27f4a7a97ed0aa94e7bff63b70785558a9c25c`. This is a source-level control-flow audit; no endpoint was invoked and no database row was changed.

### Confirmed defects: dependent writes can be skipped or partial success can be reported

1. **Account recovery token issuance — lines 687–701 (confirmed deterministic first-issuance defect).**

   The first batch statement marks the recovery request as `issued`. The next statement updates existing unused reset tokens. The new token INSERT is then guarded by `WHERE changes()=1`, which refers to that preceding UPDATE, not to the recovery-request UPDATE.

   When the account has no prior unused reset token, the token-revocation UPDATE affects zero rows. The new token INSERT is consequently skipped, and the audit INSERT is skipped too. The handler checks only the first result, sees that the recovery request was marked issued, and returns a reset URL whose token was never stored. This affects both staff and ordinary-user branches.

   Required repair/test: make token insertion depend on successful request issuance (or otherwise use a guard that does not depend on whether an old token existed); test first issuance with zero prior tokens and replacement issuance with one or more prior tokens for both staff and user flows.

2. **Telemedicine record issuance — lines 391–401 (confirmed stale-version revocation defect; also recorded above).**

   The guarded encounter update and conditional new-version insert are followed by an unconditional revocation of older versions. A stale optimistic-version update can fail while old access tokens are still revoked. The handler then returns 409 after the revocation has committed.

   Required repair/test: condition revocation on successful new-version insertion and prove stale/replayed submissions preserve the previous valid prescription link.

3. **Provider/laboratory request cancellation — lines 420–427 (confirmed conditional-chain gap).**

   The service-request status update runs first. For a home-collection cancellation, the collection-job update is guarded by `changes()=1`; the diagnostic-order cancellation is in turn guarded by the collection-job update's change count. The handler checks only the first result.

   The route permits a home-collection order whose joined collection-job status is null. In that case the service request can be cancelled, the collection-job update affects zero rows, and the diagnostic-order update is skipped. The handler still returns success because the first service-request update succeeded. The booking can therefore show a cancelled service request while its diagnostic tracking state remains requested/accepted.

   Required repair/test: define and enforce the expected missing/already-cancelled job policy, ensure diagnostic-order state is reconciled independently of an optional job row where appropriate, and test missing job, already-cancelled job, and stale job states.

4. **Collection-agent progress update — lines 624–631 (confirmed partial-batch response risk).**

   The first statement updates `collection_jobs`. The second updates `diagnostic_orders` only if the first changed a row and the diagnostic tracking status still equals the value read before the batch. If that tracking status has changed since the pre-read, the second statement affects zero rows. The handler returns 409 after the first job update has already committed; D1 does not roll back a batch merely because a later statement matched zero rows.

   Required repair/test: guard the first job update against the same current diagnostic state or use a transaction-safe conditional design that cannot commit the job transition unless the diagnostic transition succeeds. Add a stale-tracking-state concurrency regression.

5. **Admin home-collection cancellation — lines 878–887 (confirmed conditional-chain gap).**

   This repeats the provider cancellation pattern: the service request is changed first; collection-job and diagnostic-order cancellation are conditional on successive `changes()=1` values. The handler validates only the service-request update. If the job row is missing or not in one of the eligible statuses, the diagnostic-order update and status-history insert are skipped, but the endpoint returns success.

   Required repair/test: align the cancellation preconditions and result checks across service request, collection job and diagnostic order; test missing and already-cancelled job rows.

6. **Admin collection-plan update — lines 749–756 (confirmed partial-batch response risk for an inconsistent/missing linked request).**

   The collection-job update is first. The service-request date/time update is guarded by `changes()=1`, but its own affected-row count is checked only after the batch has completed. If the collection job changes but the referenced service request is absent, the first update remains committed, the second affects zero rows, and the handler returns 409. This is not an all-or-nothing business operation despite the response text.

   Required repair/test: make the linked service-request existence/status a precondition of the first update or otherwise enforce both changes as one conditional state transition. Add a test for an orphaned job / missing linked request.

7. **Collection-agent application approval — line 704 (confirmed race-sensitive orphan-account risk).**

   After an earlier read of a pending application, the batch inserts a staff account and profile, then conditionally updates the application only while it remains pending. If another review changes the application between the read and the batch, that conditional update affects zero rows. The batch nevertheless commits the newly inserted staff account/profile and an unconditional approval audit; the handler does not inspect the application-update result and returns success. This can create an agent login for an application that was not approved by this operation.

   Required repair/test: make staff/profile creation contingent on a successful pending-to-approved transition, check the transition result, and test two concurrent reviews of the same application.

### Confirmed misleading-audit / audit-coverage gaps

These are not the same as a partial business-state transition, but they should be addressed in the same transaction review:

- **Agent application rejection — line 704:** the pending-to-rejected UPDATE is conditional, but the audit INSERT is unconditional and the result is not checked. A stale concurrent review can create a rejection audit even when this request changed no application row, while returning success.
- **Lab test offer update — line 806:** the UPDATE may affect zero rows, but the audit INSERT is unconditional. The handler then returns 404 based on the first result, leaving a false update audit.
- **Clinic update — line 894:** the clinic is read before the batch, but the UPDATE and audit INSERT are both unconditional. If the clinic disappears between the read and batch, the update can affect zero rows while the audit is still inserted; the handler returns success without checking affected rows.
- **Telemedicine fee unpublish — line 895:** the DELETE is followed by an unconditional “Fee unpublished” audit. If no fee row exists, the audit still records an unpublish event. The fee-set branch uses an UPSERT and is not affected by this specific no-op.
- **Staff deactivation — line 608:** the staff deactivation is followed by session deletion guarded by `changes()=1`, then audit insertion guarded by the session-deletion change count. If the staff row is deactivated but there are no active sessions to delete, the audit row is skipped. The account state change succeeds without its intended audit record.

### Conditional chains reviewed and no equivalent confirmed defect in this pass

- Provider application verification/rejection (lines 833–859): provider/application dependent writes use pending/verified predicates; the handler checks the application transition result before returning success.
- Provider document review (line 761), provider status (line 778), lab package update (line 808), appointment clinic assignment (line 810), clinic session create/update/deactivate (lines 812–814), clinic closure update/deactivate (lines 816–817), Doctor exception update/deactivate (lines 819–820), clinic closure create (line 890), and Doctor exception create (line 891): their audit statements are guarded by the preceding statement's change count, and their handlers check the primary mutation result.
- Diagnostic status, agent assignment, diagnostic payment, and related event-history batches use sequential guards. No additional confirmed partial-write defect was established from the reviewed branches in this pass; this does not replace concurrency/runtime regression testing.

### Audit conclusion and boundaries

The source-level review now has these confirmed repair candidates:
- First-time account recovery can issue an unusable reset URL because a zero-row old-token revocation suppresses insertion of the new token.
- Stale telemedicine issuance can revoke previously valid prescription versions.
- Home-collection cancellation chains can update the service request but skip job/diagnostic state changes.
- Agent progress and collection-plan batches can commit their first state change but return 409 after a later conditional update affects zero rows.
- Collection-agent approval can create a staff account/profile despite losing the application-status race.

The audit also identified the misleading-audit and missing-audit cases listed above. These should be treated separately from the confirmed state-transition defects.

No source code was modified. No migration was run. No Preview D1 or Production data was changed. No Worker or Preview deployment was performed. These findings are documented for repair planning; the SQL/batch recovery phase remains open until each repair has source-level evidence, executed regression tests, and separate Preview verification.
