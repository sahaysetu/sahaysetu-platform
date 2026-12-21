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
