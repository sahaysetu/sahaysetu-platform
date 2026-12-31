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
