# Web/API mobile-readiness audit — 2026-12-22

**Repository:** `sahaysetu/sahaysetu-platform`  
**Branch:** `main`  
**Scope:** Read-only source and contract audit of the current Worker and web clients.  
**Commit context:** Architecture baseline `a1ea53fd40f0fa828bcc356f750e779799778c5e`.  
**Safety:** No Preview runtime calls, D1 writes, migrations, deployments, test-account creation or production changes were performed.

## 1. Executive result

The current platform already has a substantial shared Worker API surface. The website is not a collection of isolated forms: patient, Doctor, Provider/Laboratory, Collection Agent and Admin workflows call shared Worker endpoints. This is a useful foundation for a future mobile client.

However, **the platform is not yet certified mobile-ready**. The key remaining work is contract formalisation, authentication/session adaptation, endpoint-by-endpoint authorization and lifecycle testing, and replacing browser-only assumptions in client code with a portable API-client boundary.

This is a source audit, not proof of runtime behaviour.

## 2. Existing route and workflow inventory

The recovered route inventory records these major API families:

| Domain | Existing route family / examples | Mobile relevance |
|---|---|---|
| Health | `GET /api/health` | Basic service health |
| Patient auth | `/api/v1/auth/register`, `login`, `logout`, `me`, `forgot-password`, `reset-password` | Patient sign-in and account recovery |
| Patient account | `/api/v1/account/profile`, `addresses`, `requests`, `diagnostic-cart`, `export`, `delete` | Profile, saved addresses and privacy |
| Discovery | `/api/v1/doctors`, `doctors/availability`, `labs`, `diagnostic-tests/search`, `featured-diagnostics`, `lab-packages` | Doctor and test discovery |
| Booking/tracking | `POST /api/v1/requests`, `POST /api/v1/track` | Appointment and diagnostic request journeys |
| Doctor/Provider | `/api/v1/provider/register`, `/api/v1/account/provider/*` | Onboarding, availability, consultations and documents |
| Collection Agent | `/api/v1/agent/apply`, `agent/dashboard`, `agent/job/*`, `agent/profile` | Application and collection operations |
| Admin | `/api/v1/admin/*` | Coordination, verification, scheduling, finance and privacy |
| Staff | `/api/v1/staff/login`, `logout`, `forgot-password`, `change-password` | Staff Admin and Agent authentication |

The inventory is based on literal path extraction and does not itself prove HTTP method, authorization, payload or runtime compatibility. Dynamic paths and conditional dispatch need dedicated tracing.

## 3. Confirmed source-level contracts and important findings

### 3.1 Patient authentication

- Patient registration uses `POST /api/v1/auth/register`; the Worker requires the submitted role to be `patient`.
- Login uses `POST /api/v1/auth/login`; identity resolution uses `GET /api/v1/auth/me`.
- The web client stores the bearer token in `sessionStorage.ss_account_token`.
- Password recovery is a manual Admin-reviewed process: `POST /api/v1/auth/forgot-password` records a recovery request and returns a generic 202 response. It does not itself send an email reset link.
- Reset uses `POST /api/v1/auth/reset-password`; successful reset revokes existing user sessions.
- The primary and checkout patient auth forms use the same Worker auth routes.

**Mobile implication:** the mobile client must use platform secure credential storage and a deliberate session lifecycle. Do not copy the browser's sessionStorage mechanism into a native app. The manual recovery workflow must be represented honestly in mobile UX until a verified delivery mechanism exists.

### 3.2 Doctor and Laboratory/Provider

- Provider registration uses `POST /api/v1/provider/register`, with only `doctor` or `laboratory` accepted.
- Shared login uses `POST /api/v1/auth/login`; Provider application submission uses `POST /api/v1/account/applications`.
- Provider documents use private object storage through the `REPORTS` binding; upload is limited by source validation to PDF/JPEG/PNG and 5 MiB.
- Application approval and public provider verification/publication are separate Admin actions. Application approval alone does not make a Doctor discoverable or activate operational endpoints.
- Doctor sign-in redirects to `/doctor-dashboard.html`, but that exact standalone asset is absent from the recovered `public/` tree. SPA fallback may serve the homepage and let the role router take over; this remains an inference until Preview navigation is tested.

**Mobile implication:** preserve the two-stage onboarding state in app UI. Document upload requires confirmation that private storage is configured. Doctor workspace routing should be role-based inside the app rather than depending on a website filename.

### 3.3 Collection Agent

- Public application uses `POST /api/v1/agent/apply`; the Worker validates identity/contact/application fields and password strength and creates a pending application.
- The application response says the account is activated only after administrator verification.
- Agent sign-in uses the staff authentication family and must reject non-agent staff roles.
- The current source-level contract matrix records a role-mismatch cleanup repair and the eight-hour staff session lifecycle.

**Mobile implication:** distinguish applicant/pending status from an active agent account. A successful application is not a successful login or an activated workspace.

### 3.4 Admin and Staff Admin

- Super Admin uses `POST /api/v1/admin/login` and an eight-hour HMAC-signed token derived from `ADMIN_SECRET`.
- Staff Admin and Collection Agent use `POST /api/v1/staff/login` and stored hashed sessions with an eight-hour expiry.
- Staff logout deletes the corresponding session; deactivation and staff password reset revoke sessions.
- Super Admin logout is local-only; the signed token remains valid until expiry or secret rotation.
- The existing audit notes explicitly state that exhaustive Admin/Staff Admin route permission coverage remains incomplete.

**Mobile implication:** no Admin mobile client should be started until the complete endpoint permission matrix is finished. Super Admin token revocation is a security design limitation to evaluate before broader mobile exposure.

### 3.5 Booking and tracking

- Booking uses `POST /api/v1/requests`.
- The Worker checks the authenticated user role, validates patient and service data, checks provider type and availability, and supports an idempotency key.
- For account bookings, submitted patient name and phone must match the signed-in profile.
- Diagnostic requests validate the selected lab, test/package combination and collection method. The source rejects audio-only care and requires explicit telemedicine consent for video.
- The Worker returns a unique reference and a pending status with an explicit message that Admin coordination is still required; a request is not automatically a confirmed appointment.
- Tracking uses `POST /api/v1/track` with both the reference and the patient's phone number. The query scopes the lookup to that reference/phone pair.
- Diagnostic tracking enriches the result with diagnostic status, collection method, test names, payment/report state and status history.

**Mobile implication:** tracking is not a reference-only endpoint. The mobile UI must request the second verification factor (registered phone) and must not cache or expose another patient's data. Appointment and diagnostic status rendering should be driven by documented lifecycle states, not guessed labels.

## 4. Cross-client compatibility gaps

| Priority | Finding | Evidence / impact | Required action |
|---|---|---|---|
| P0 | Admin/Staff Admin permission matrix incomplete | Existing auth matrix says it did not trace every Admin business endpoint | Build exhaustive route × role × action matrix before mobile Admin access |
| P0 | Session design differs by role | Patient/provider browser stores bearer token in sessionStorage; staff and Super Admin use different token models | Define one client-neutral session contract and threat model; preserve server-side role checks |
| P0 | Tracking requires reference + phone | Worker query matches both values | Document exact tracking contract and implement privacy-safe UX in every client |
| P1 | Manual password recovery | Patient/provider recovery creates Admin review request; no automatic email delivery in this flow | Make manual review explicit; separately design verified delivery before promising instant reset |
| P1 | Doctor dashboard path has no recovered standalone HTML asset | Redirect targets `/doctor-dashboard.html`; exact file absent | Verify SPA fallback and role-router behaviour on Preview; mobile route must not depend on this path |
| P1 | Private document upload depends on `REPORTS` | Worker returns 503 when binding is absent | Confirm binding configuration in Preview and define private download/access contract |
| P1 | Browser storage and browser navigation are embedded in frontend flows | sessionStorage, location.replace, history and DOM-driven panels | Introduce client adapter boundary; native navigation and secure storage implementations for mobile |
| P1 | Super Admin token is stateless and not individually revocable | Eight-hour signed token; logout clears only local token | Evaluate revocation/session registry or shorter risk-appropriate expiry before mobile rollout |
| P2 | Shared error and API schema catalogue not yet formalised | Current contracts are spread across source and audit documents | Publish OpenAPI or equivalent machine-readable contract after route audit |
| P2 | API versioning policy not implemented as a documented contract | Current routes are under `/api/v1`, but compatibility guarantees are not yet established | Define additive change/deprecation rules and contract tests |

## 5. Browser-only and platform-specific dependencies to isolate

The current frontend uses browser facilities including:
- `sessionStorage` for account and booking retry state.
- `location.replace`, `history.replaceState` and URL query parameters for navigation/reset-token handling.
- DOM event delegation, form serialization and browser confirmation dialogs.
- `fetch`, `AbortController`, `FormData` and file input flows.
- Browser scrolling/focus and responsive CSS.

These are appropriate for the website but must sit behind client-specific adapters or be replaced by native equivalents in the app. The Worker should remain independent of the client platform.

## 6. Recommended shared client contract

Before mobile UI work, define these shared interfaces (names illustrative; do not add until source design review):

1. **API client:** base URL, typed request/response, timeout, retry policy and safe error mapping.
2. **Session provider:** sign-in, restore, refresh/revalidate, logout, role and expiry; platform-specific secure storage.
3. **Workflow services:** discovery, booking, cart, tracking, profile, documents and professional operations.
4. **Lifecycle models:** explicit appointment, diagnostic, collection-job, application and consultation states.
5. **Idempotent mutation helper:** stable retry key for a single logical submission; no new key on a safe retry.
6. **Privacy boundary:** ownership checks on server; minimal client caching; clear session cleanup on logout/role mismatch.
7. **Deep-link router:** allowlisted destinations that still require server authentication/authorization.

## 7. Verification status

| Evidence category | Current status |
|---|---|
| Source route inventory | Existing literal route inventory available |
| Patient auth contract | Source-level trace documented |
| Doctor/Provider auth contract | Source-level trace documented |
| Collection Agent auth contract | Source-level trace documented |
| Super Admin/Staff Admin auth contract | Source-level trace documented; permission matrix incomplete |
| Booking/tracking | Source-level handler and frontend flow inspected in this audit |
| Automated contract tests | Not executed as part of this audit |
| Preview runtime | Not tested |
| Device/mobile runtime | Not tested |
| D1 | No writes |
| Deployment | None |

## 8. Next implementation order

1. Complete Admin/Staff Admin endpoint authorization matrix and test each role boundary.
2. Verify Doctor dashboard redirect/SPA fallback and private document storage binding in isolated Preview.
3. Formalise booking/tracking request and response schemas, including tracking phone verification and lifecycle state enums.
4. Extract browser-only auth/API interactions behind a web client adapter without changing current behaviour.
5. Add contract tests for all client-facing routes and idempotency/ownership cases.
6. Evaluate mobile framework with a small no-production prototype only after these contracts are stable.

**No mobile framework is selected in this audit.** Selection should follow an Android-first feasibility spike and zero-cost toolchain review, not precede the API and security work.
