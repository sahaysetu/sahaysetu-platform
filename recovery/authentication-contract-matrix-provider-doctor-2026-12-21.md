# Provider / Doctor authentication contract matrix — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform`
Branch: `main`
Scope: source-level comparison of provider registration, sign-in, application, document upload, verification, session resolution and Doctor workspace entry.
Evidence inspected: `public/index.html`, `public/app.js`, `public/doctor-role-router.js`, `public/doctor-workspace.js`, `public/doctor-clinic-workspace.js`, `src/worker.js`.
Runtime, database writes, deployment and signed-in Preview tests were not performed.

## 1. Registration

- Provider UI is in the homepage Providers section: `#providerRegisterForm`. The role selector offers `doctor` and `laboratory`.
- Frontend submits JSON to `POST /api/v1/provider/register`.
- Worker accepts only doctor/laboratory roles, validates email, name, optional Indian mobile and password (10–128 characters, uppercase, lowercase and digit).
- Worker creates a `users` row, hashed bearer session in `auth_sessions` and audit log in a D1 batch. Session expiry is seven days. Duplicate email returns 409.
- Registration does not create a provider profile or application. The UI tells the user to complete the professional application in the account workspace.
- The frontend stores the returned token in `sessionStorage.ss_account_token` and calls `loadAccount()`.

## 2. Sign-in and session

- Provider sign-in submits to the shared `POST /api/v1/auth/login` route.
- Worker verifies active user/password, records login attempts, blocks after eight unsuccessful attempts within 15 minutes, then creates a seven-day hashed bearer session.
- Frontend allows only doctor/laboratory roles in this form. Patient roles are rejected with a role-specific message.
- `GET /api/v1/auth/me` resolves the session by token hash, requires an unexpired session and active user, and updates `last_seen_at`.
- Logout uses `POST /api/v1/auth/logout`, which deletes the session matching the token hash.
- Provider forgot-password uses the shared manual recovery endpoint `POST /api/v1/auth/forgot-password`; the form requires explicit consent to independent identity verification. The previously audited reset flow is shared with patient/staff reset tokens and is manually issued by Admin.

## 3. Doctor professional application

- Authenticated Doctor workspace submits `POST /api/v1/account/applications`.
- Worker derives provider type from the authenticated user role; the request cannot choose a different role.
- Doctor application requires valid Indian mobile, locality, specialty, qualification, registration and integer experience from 0 to 60 years.
- A second pending application is rejected with 409.
- Successful submission inserts a pending `provider_applications` row and updates the user's phone number.
- The account loader calls `GET /api/v1/account/provider`, which returns the latest application and linked provider profile. If there is no profile, the workspace can display application status and the application form.

## 4. Professional document upload

- Frontend uploads raw file bytes to `POST /api/v1/account/provider/document` with `X-Document-Type`, `X-File-Name` and MIME content type.
- Worker requires an authenticated doctor/laboratory account, an existing application, configured `REPORTS` private object storage, supported PDF/JPEG/PNG MIME and matching file signature, with a 5 MiB maximum.
- Metadata is inserted into `provider_documents`; object bytes are written to private storage. The API returns 503 if private storage is not configured.
- `GET /api/v1/account/provider/documents` returns the signed-in user's document metadata.
- Admin review routes exist for listing, viewing and accepting/rejecting documents. The Admin UI labels documents as optional supporting records; the source does not enforce document acceptance as a prerequisite to application approval.

## 5. Admin application review versus public provider publication

There are two distinct states/actions in the source:

1. `POST /api/v1/admin/applications/review` (Super Admin only) changes the application status to verified or rejected. On approval, it creates a provider profile (or links an eligible laboratory draft) with `verification_status='pending'` and `is_active=0`.
2. `POST /api/v1/admin/providers/status` (Super Admin only) separately sets provider verification and listing activation. The Admin UI presents a “Verify & publish” action for provider profiles that are not yet verified.

Therefore, application approval alone does not publish the Doctor profile or enable the operational Doctor endpoints. A separate manual provider verification/publication step is required. This is consistent with the public directory and availability endpoints requiring a verified, active Doctor.

## 6. Doctor workspace entry

- Provider sign-in handler redirects Doctor accounts with `location.replace('/doctor-dashboard.html')`.
- Doctor role router watches for the authenticated Doctor identity and mounts `#doctorOperations` inside `#doctorWorkspaceShell`. Doctor workspace code supplies the navigation and calls the availability workspace loader.
- The repository's current `public/` inventory does **not** contain `doctor-dashboard.html`; an exact GitHub contents fetch for `public/doctor-dashboard.html` returned 404. Worker source also contains no explicit `doctor-dashboard.html` route.
- Worker metadata previously recovered records SPA fallback enabled, so the missing path may resolve to the homepage asset rather than a dedicated dashboard HTML file. The role router can then take over if the homepage scripts and session token load correctly. This is a source/configuration inference, not a confirmed live navigation result.
- The provider registration and sign-in form are on the homepage; Doctor operational workspace is rendered by the existing scripts, not a recovered standalone dashboard HTML file.

## 7. Findings / gaps

1. **Missing standalone dashboard asset:** `public/doctor-dashboard.html` is absent from the recovered repository, although the Doctor sign-in handler redirects to it. SPA fallback may mask this, but the exact redirect path has no matching recovered HTML file. Verify on Preview before changing it.
2. **Two-step Admin approval:** application review and provider verification/publication are separate actions. Admin must complete both for the Doctor to become discoverable and use protected operational APIs.
3. **Document storage dependency:** provider document upload cannot work unless `REPORTS` is configured. No runtime test was performed to establish whether it is currently configured.
4. **No email verification gate:** provider registration returns `emailVerified:false`; shared login does not require verified email. Professional Admin verification is separate from email verification.
5. **No route/method mismatch found** for provider registration, login, application submission, profile/workspace retrieval, document upload/listing, or Admin application review in the inspected source.
6. **Not tested:** signed-in Preview navigation, actual private storage availability, Admin review actions, provider listing publication, and Doctor workspace API calls.

## Recovered / remaining / exact next action

- Recovered: source-level provider/Doctor authentication and application contract, including registration, shared login/session, manual recovery, application submission, document handling, two-stage Admin verification and workspace routing.
- Remaining in the authentication matrix: Collection Agent, Super Admin and Staff Admin authentication; plus the identified missing standalone Doctor dashboard asset needs Preview navigation verification during the later runtime verification phase.
- Exact next action: trace Collection Agent application, approval, sign-in, password recovery, session lifecycle and agent workspace entry end-to-end against Worker routes.
