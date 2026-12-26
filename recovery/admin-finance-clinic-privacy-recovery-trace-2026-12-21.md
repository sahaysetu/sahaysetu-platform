# Admin financial, documents, clinic operations, privacy and recovery trace — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform`
Branch: `main`
Sources reviewed: `src/worker.js`, `public/admin-centre.js`.
Scope: static source tracing of API permissions, request fields, data reads/writes, and frontend calls. No Preview API requests, D1 reads/writes, migrations, deployment, or Production changes were made.

## 1. Cash reconciliation and financial integrity

### Read endpoints and data
- `GET /api/v1/admin/diagnostic-cash-payments`: shared Admin gate. Returns up to 300 diagnostic orders, ordered unpaid first, including patient and lab labels, collection method, final booked price snapshot, payment status, paid amount, collector identity/role, paid timestamp and test names. Adds status history for returned references.
- `GET /api/v1/admin/diagnostic-cash-analytics?from=YYYY-MM-DD&to=YYYY-MM-DD`: shared Admin gate. Requires date strings matching YYYY-MM-DD, from <= to, and a span no greater than 90 days. Aggregates immutable `diagnostic_cash_ledger` receipts by India-local day, collector/role/method, test/package and payment record. Returns all-time unpaid diagnostic order totals and reconciliation counters.
- `GET /api/v1/admin/overview`: shared Admin gate; includes aggregate paid ledger cash and unpaid accepted/confirmed order totals.
- Cash UI explicitly describes the ledger analysis as read-only and says receipts must not be manually edited or duplicated. Its date-range refresh only re-reads analytics.

### Reconciliation checks currently implemented
- Missing receipt for a paid diagnostic order.
- Ledger amount differing from either `cash_paid_paise` or `final_price_paise_snapshot`.
- Collector ID/role differing from the order's recorded collector ID/role.
- Ledger receipt with no matching diagnostic order or whose order is not marked paid.

### Findings / limitations
1. The analytics date validation checks format and ordering but does not validate that each date is a real calendar date. Invalid calendar dates should be rejected explicitly.
2. The current reconciliation response does not expose a duplicate-receipt counter. The query assumes one ledger row per order; confirm that a database uniqueness constraint enforces this before treating receipt cardinality as proven.
3. The pending total in cash analytics counts every unpaid diagnostic order, whereas the overview's pending-cash figure filters service requests to accepted/confirmed. These are different populations and the UI should label them distinctly or align the filters.
4. Cash analytics is Admin-role accessible to Staff Admin as well as Super Admin through the shared gate. The Admin Centre exposes the cash section to both. No cash mutation endpoint was found in the reviewed UI path; payment confirmation is a separate diagnostic lifecycle operation and was not modified.
5. Ledger amounts are treated as paise and source methodology says package bookings remain at package level rather than allocating package price across included tests. This is a sound stated accounting boundary; do not derive package line revenue from the individual included tests.

## 2. Provider documents

- `GET /api/v1/admin/provider-documents`: shared Admin gate; lists document metadata, application/provider details, review state and upload timestamp.
- `POST /api/v1/admin/provider-documents/review`: shared Admin gate; accepts `{id,status,note}`, with status restricted to `accepted` or `rejected`, note limited to 500 characters, and only updates a currently pending document. Writes an audit log.
- `GET /api/v1/admin/provider-documents/:id`: shared Admin gate; retrieves the private object from `env.REPORTS`; responds 503 if storage is unconfigured or object missing; sends inline content with private/no-store and nosniff headers.
- Frontend exposes View, Accept and Reject to both Super Admin and Staff Admin. This matches backend permission. Collection Agent is rejected by the shared Admin actor gate.
- Review audit actor is recorded as literal `admin`, not the authenticated actor ID/role. This loses individual attribution and should be corrected in a later source fix.
- The route returns the uploaded MIME type and sanitizes the filename for Content-Disposition. It does not show an additional per-document provider ownership check, but the shared Admin boundary is the intended role boundary.

## 3. Clinic operations

| Operation | Worker authorization | UI observation |
|---|---|---|
| Read clinics, affiliations, availability, clinic sessions, closures, doctor exceptions | Admin roles | Available to both Admin roles |
| Create clinic / edit clinic | Super Admin only | Forms/actions are rendered in the shared Clinics section; no consistent Staff Admin disable/hide gate was found |
| Verify clinic | Super Admin only | Verification action is rendered without a clear role disable in the clinic table |
| Create provider-clinic affiliation | Super Admin only | Clinic workspace controls are shared; backend remains authoritative |
| Publish Admin availability | Super Admin only | Shared form is visible; Staff Admin submission is rejected by Worker |
| Create clinic OPD session | Admin roles | Available to both; validates active clinic, weekday, time range, capacity 1–500 and rejects overlap |
| Create clinic closure | Super Admin only | Shared form appears in Clinics section; backend rejects Staff Admin |
| Create doctor exception | Super Admin only | Shared form appears in Clinics section; backend rejects Staff Admin |
| Assign clinic to in-person appointment | Super Admin only | Backend PATCH uses Super Admin-only guard |

### Write payloads and checks
- Clinic OPD session: `{clinicId,sessionName,weekday,startTime,endTime,slotCapacity}`; validates active clinic, time syntax/order, weekday 0–6, capacity 1–500, and overlap against active sessions. Inserts session.
- Clinic closure: `{clinicId,closureDate,startTime,endTime,note}`; requires active clinic, future valid date, and either no times (full day) or a complete valid time range. Inserts closure and audit row.
- Doctor exception: `{providerId,clinicId,exceptionDate,exceptionType,startTime,endTime,note}`; types are `leave`, `blocked`, `extra_session`; leave must not include times; other types require valid start/end. Requires verified active Doctor and active clinic if supplied. Inserts exception and audit row.
- Admin availability bulk writes are version-checked and Super Admin-only. Existing appointment conflicts are returned for coordination; the publication helper is designed to avoid partial publication on failed batches.
- Clinic create/update and affiliation write details were traced to their Super Admin guards, but full side-effect and rollback analysis remains for a later pass.

### Findings
- There is a repeated usability mismatch: Staff Admin can see some Super Admin-only clinic/availability controls and only learns of the restriction after submission. This is not an authorization bypass, but it is confusing and should be fixed in the UI.
- OPD session creation is intentionally broader than closures/exceptions/availability publication: Staff Admin can create sessions. Confirm this is the intended Staff Admin scope.
- OPD session creation has no visible audit-log insert in the handler, unlike closure and doctor exception writes. This should be considered for operational traceability.
- Clinic closure and doctor exception handlers create audit rows, but source review alone does not prove patient slot calculations correctly consume every closure/exception type. That requires route/lifecycle and runtime tests.

## 4. Privacy requests — authorization defect

- `GET /api/v1/admin/privacy-requests` and `POST /api/v1/admin/privacy-requests/review` are inside the shared `/api/v1/admin/*` gate, so both Super Admin and Staff Admin pass authentication.
- Unlike account recovery, agent applications, staff management and featured settings, these privacy handlers do **not** perform an explicit `actor.role === 'super_admin'` check.
- The Admin Centre hides the Privacy section from Staff Admin, but that is only a frontend restriction. A Staff Admin with a valid session can call these endpoints directly.
- **This is a backend authorization gap:** privacy requests should be Super Admin-only if that is the intended policy already expressed by the UI. Do not treat UI hiding as protection.

### Privacy completion side effects
- Review payload: `{id,decision,note}`; decision is `completed` or `rejected`.
- For completed deletion requests, the handler only supports patient accounts. Provider deletion is rejected with HTTP 409 pending manual provider/document retention review.
- Patient anonymisation updates linked service requests (name, phone, notes and patient_user_id), replaces account email/name/password material, clears phone, deactivates the user, and deletes auth sessions. It then records a retention event.
- The privacy request is marked completed/rejected and an audit row is inserted.
- The handler's patient lookup is assumed to return a user; a missing user row should be handled explicitly before dereferencing `user.role`.
- The anonymisation and request-status/audit writes are separate operations, not one batch. A failure after anonymisation but before request completion could leave a partially processed request. This needs transactional treatment or explicit recovery semantics.
- The retained booking references and minimum operational history are deliberate in-code policy notes; no claim is made here that a complete legal retention policy has been implemented.

## 5. Account recovery

- `GET /api/v1/admin/account-recovery-requests`: Super Admin-only explicit role check; lists pending requests with account existence/type.
- `POST /api/v1/admin/account-recovery-requests/issue`: Super Admin-only explicit role check; accepts `{id}`, checks pending status and matching active account, closes invalid requests, and issues a single-use 30-minute reset token for valid accounts.
- For staff reset, the target is an active Collection Agent staff account. For user reset, roles allowed are Doctor, Laboratory and Patient.
- Existing unused reset tokens for the account are invalidated before the new token is inserted. The response contains a reset URL; UI prompts the Admin to confirm independent identity verification and then displays the one-time URL.
- The recovery queue is hidden from Staff Admin and backend-enforced Super Admin-only. This matches.
- The claim/update of the recovery request is conditional on pending status, preventing two admins from issuing links for the same request. The subsequent token/audit inserts are separate batch work; failure handling after claiming should be reviewed to avoid a stuck `issued` request without a usable token.
- Recovery link is not emailed automatically; the UI instructs manual sharing through an independently verified contact channel.

## Consolidated findings

### Security / correctness defects
1. **Privacy request endpoints lack Super Admin backend enforcement**, despite being hidden from Staff Admin in the UI. Highest-priority authorization defect.
2. Provider document review audit records literal `admin` instead of the actual actor.
3. Privacy deletion flow has a missing-user dereference risk and non-atomic anonymisation/status/audit sequence.
4. Cash reconciliation lacks an explicit duplicate-receipt metric; uniqueness must be confirmed at schema/index level.
5. Cash analytics accepts impossible calendar dates.
6. Cash pending totals and overview pending totals use different status populations without a sufficiently explicit distinction in the UI.

### UI permission mismatches
- Staff Admin can see Super Admin-only clinic creation/edit/verification, availability publication, closure and doctor-exception controls. Backend blocks writes, but the UI should gate them.
- Diagnostic package update/publish is still Staff Admin-enabled and backend-allowed, unlike diagnostic test publishing. This remains an explicit role-policy decision.

### Runtime and tests not performed
No Preview workflow, live cash reconciliation, authenticated role test, D1 query, mutation, migration, deployment, or Production action was performed. These findings are source-level only.

## Exact next action

Apply focused source fixes for the confirmed privacy authorization defect, provider-document actor attribution, privacy missing-user handling/atomicity, cash date validation and reconciliation visibility. Before changing Staff Admin clinic or package permissions, confirm the intended permission policy. Then add focused regression tests and continue the remaining lifecycle trace.
