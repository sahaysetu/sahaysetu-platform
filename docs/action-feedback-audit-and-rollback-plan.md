# SAHAYSETU Action Feedback System — Audit and Rollback Plan

Baseline before this work
- Branch: main
- Baseline commit: ede92abd13901c873ac64b926f0dc25ab7ebbd46
- Preview Worker: sahaysetu-platform-preview
- Preview D1: unchanged; no schema or data work is part of this initiative.

## Objective

Give every user-triggered operation a truthful, consistent outcome:
- Processing: operation started and is still pending.
- Success: only after the existing server or browser operation confirms completion.
- Failed: the actual safe reason from validation, API, browser or network failure.
- Not confirmed: outcome is ambiguous (for example, network loss after a state-changing request); do not invite a blind retry.
- Informational: navigation, selection and non-mutating actions that do not need a success toast.

Do not change business rules, permissions, booking/payment semantics, API contracts or persistence merely to add feedback.

## Static entry-point inventory

The following counts were observed in HTML entry points on the baseline commit. They are static source counts, not a count of every dynamically rendered button:
| Entry point | Forms | Static buttons | Main script |
|---|---:|---:|---|
| Public website | 29 | 102 | app.js, consumer-booking.js, booking-option-b.js, diagnostics.js, mobile-navigation.js |
| Admin centre | 3 | 21 | admin-centre.js, doctor-clinic-workspace.js, admin-appointment-terms.js |
| Doctor dashboard | 0 | 4 | doctor-dashboard.js, doctor-clinic-workspace.js |
| Laboratory dashboard | 6 | 20 | laboratory-dashboard.js |
| Admin legacy entry | 2 | 19 | admin-centre.js |
| Prescription page | 0 | 1 | prescription.js |
| **Total static markup** | **40** | **167** | Dynamic actions are additional. |

## Code surfaces to audit

1. Public/customer flows: public/app.js, consumer-booking.js, booking-option-b.js, diagnostics.js, journey-track.js, mobile-navigation.js, prescription.js.
2. Admin flows: admin-centre.js, admin-login.js, admin-appointment-terms.js, doctor-clinic-workspace.js.
3. Doctor flows: doctor-dashboard.js and doctor-clinic-workspace.js.
4. Laboratory flows: laboratory-dashboard.js.
5. Server truth: src/worker.js API response shapes, status codes and error messages.
6. Embedded assets: src/client-assets.js must stay synchronized wherever public/app.js or dashboard bundles are embedded.

## Audit findings from the initial pass

- Feedback is currently inconsistent: some actions use alert(), some write to dashboard status elements, some use inline message helpers, and some catch errors silently or display only generic text.
- Several API helpers throw based on response message, but non-JSON responses and network failures may be reduced to generic errors.
- Some successful actions reload a panel or dashboard without explicitly reporting what was completed.
- Some UI actions are navigation/selection only and should not generate success notifications.
- Admin, patient, doctor, laboratory and public flows have distinct auth and API wrappers; a common visual component must not bypass those wrappers.
- A global document click interceptor is not recommended. Instrument the existing action handlers and form submit paths instead.

## Target design

A tiny shared client utility, loaded only by pages that use it, with:
- showPending(target, message)
- showSuccess(target, message)
- showFailure(target, message, safeNextStep?)
- showUnconfirmed(target, message, safeNextStep?)
- clear(target)

Prefer inline feedback near the initiating control or form. Use a small, accessible toast only for cross-page or asynchronous completion. Use role=status / aria-live=polite for routine updates and role=alert for actionable failures. Respect reduced-motion settings. No polling, no new third-party library, no new database table, and no extra verification request where the existing response already confirms the result.

For state-changing operations, distinguish:
- server-confirmed success;
- explicit server rejection / validation failure;
- transport failure before request dispatch;
- ambiguous transport failure after a mutation may have reached the server (show Not confirmed and tell the user to check current state before retrying).

Never expose tokens, credentials, raw SQL, stack traces, secrets or private patient details. Preserve useful server-provided error IDs when safe.

## Phased implementation

Phase 1 — complete action inventory (no runtime changes)
- Catalogue each user-facing action by page, handler, endpoint (if any), mutation/read-only classification, current pending/success/failure feedback and missing states.
- Identify generated/dynamic buttons as well as static markup.
- Map each API helper's response and error contract.
- Mark high-risk payment, refund, booking, appointment, clinical record, report and profile actions for manual review.

Phase 2 — shared utility and tests
- Add one small utility and unit tests for rendering, accessibility, timeout cleanup, safe text insertion and state transitions.
- No API or database changes.
- Add integration tests for existing API helper patterns.

Phase 3 — integrate one dashboard at a time
- Admin first, then Patient/Public, then Doctor, Laboratory and other provider/agent surfaces.
- Preserve each action's current request, payload, authorization and refresh behaviour.
- Replace alert() only where an equivalent in-context feedback surface is safe and clear.

Phase 4 — verification and performance
- Full npm run verify through the existing Cloudflare Build trigger.
- Add regression tests for critical action outcomes and duplicate-submit protection.
- Compare before/after asset size and page-load/interaction measurements; no polling or recurring timers.
- Preview-only rollout; no production deployment without separate explicit approval.

## Rollback plan

Baseline: ede92abd13901c873ac64b926f0dc25ab7ebbd46.

- Keep the baseline commit SHA and current Preview Worker version recorded before the first runtime deployment.
- Keep all work on the existing main branch and existing Preview Worker only.
- If the user rejects the result, stop further rollout, restore the Preview Worker to the recorded baseline version using the supported Cloudflare deployment/version rollback operation, then revert only this initiative's commits on main. Do not reset unrelated later commits or force-move main.
- Do not touch Preview D1; no migration is planned.
- Verify the restored deployment's 100% traffic allocation and run a smoke check after rollback.
- Keep the audit document as historical record unless the user requests its removal.

## Acceptance criteria

- Every audited mutating action has pending, confirmed success, explicit failure and ambiguous-outcome handling where applicable.
- No success message is shown merely because a click occurred.
- Error text is specific, safe and actionable; unknown errors are labelled honestly.
- Existing workflows, payloads, permissions and API semantics remain unchanged.
- No new database migration, third-party dependency, polling loop or global click interceptor.
- Full verification passes and Preview performance does not materially regress.


## Completed source-level action inventory (main at 301eaec3)

The first complete source scan covered the current main-branch client scripts and Worker router. Counts below are static source observations; dynamic runtime paths and conditionally rendered controls still require regression tests.

### Client handler surface

| Client script | addEventListener calls | onclick assignments | Forms in JS markup | fetch calls | alert calls | confirm calls | catch blocks |
|---|---:|---:|---:|---:|---:|---:|---:|
| public/app.js | 180 | 6 | 6 | 5 | 28 | 10 | 103 |
| public/admin-centre.js | 74 | 0 | 30 | 4 | 42 | 26 | 60 |
| public/doctor-dashboard.js | 22 | 0 | 4 | 4 | 7 | 3 | 26 |
| public/laboratory-dashboard.js | 19 | 0 | 0 | 5 | 3 | 0 | 13 |
| public/doctor-clinic-workspace.js | 15 | 0 | 2 | 0 | 0 | 3 | 5 |
| public/consumer-booking.js | 6 | 13 | 2 | 3 | 0 | 0 | 9 |
| public/booking-option-b.js | 5 | 0 | 3 | 1 | 2 | 1 | 7 |
| public/diagnostics.js | 2 | 0 | 0 | 1 | 0 | 0 | 1 |
| public/mobile-navigation.js | 7 | 0 | 0 | 0 | 0 | 0 | 0 |
| public/admin-login.js | 1 | 0 | 0 | 1 | 0 | 0 | 2 |
| public/prescription.js | 3 | 0 | 0 | 2 | 0 | 0 | 0 |
| public/journey-track.js | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

These are syntactic counts, not unique actions. One delegated listener can dispatch many distinct actions, and some controls are generated from data at runtime. `src/client-assets.js` embeds copies of customer/admin/laboratory assets and must be kept synchronized when those source assets change.

### Dynamic action families identified

- Public/customer: doctor discovery and booking; diagnostic service search, availability and single-centre cart; checkout authentication and request submission; account/profile/address management; patient request tracking; receipt access; privacy/account closure; prescription access; agent job response and progress.
- Admin: request/appointment coordination and rescheduling; payment confirmation and refunds; provider/application/document review; doctor and clinic management; diagnostic centre definitions, branches, services, offers, departments and schedules; availability/exception management; collection jobs and agent decisions; staff access; account recovery; privacy request review; appointment terms.
- Doctor: consultation acknowledgement/start/end/completion; arrival and service outcome; clinical note/encounter; prescription creation/revision/link; profile photo upload/removal; weekly and date-specific availability, sessions and exceptions.
- Laboratory/provider: authentication and profile; diagnostic centre workspace; service/booking group status; service-not-completed reporting; account and provider document actions.
- Agent: application, assigned job response/update, account export and closure.
- Read-only/navigation/selection controls (tabs, carousel, modal close, filters, calendar date selection, accordion toggles, open-details and print) should not receive mutation-success notifications. Data refresh/search actions need loading and failure feedback, but not “saved” success.

### Server API response contract scan

The Worker router contains 166 explicit method/path dispatch checks: 93 POST, 62 GET, 6 PATCH, 3 DELETE and 2 PUT checks across 143 distinct route paths. The API helper patterns generally parse JSON and use server `message` fields for non-2xx responses; the Worker frequently returns `{ok:false,message:...}` with 4xx/5xx status for validation, authorization, conflict and persistence failures. This supports specific inline failure feedback when the server returns a safe message.

Important implementation distinction: a successful HTTP response is not by itself sufficient if the JSON body reports `ok:false`; helpers must preserve each route's existing success predicate. Conversely, a request rejected by the browser/network after dispatch can have an ambiguous mutation outcome and must be shown as Not confirmed rather than Failed unless the transport layer proves it never reached the server.

### High-risk action groups requiring focused regression coverage

1. Payment confirmation, refunds and receipt creation/download.
2. Patient doctor/diagnostic booking and idempotent resubmission.
3. Appointment coordination, reschedule, consultation lifecycle and service completion.
4. Clinical notes, prescriptions and revision/link actions.
5. Doctor/provider availability publication, exception removal and schedule deletion.
6. Provider verification, document review, staff deactivation and account recovery.
7. Diagnostic catalogue/offer/branch/department and published schedule mutations.
8. Patient/provider/agent privacy, account export and account closure.

### Test and packaging constraints confirmed

`npm run verify` runs worker/frontend syntax checks followed by `node --test tests/*.test.mjs`. No test, build, dependency, Worker or D1 changes were made during this inventory. The final integration must add regression coverage for the response contracts and duplicate-submit/ambiguous-outcome handling before Preview rollout.
