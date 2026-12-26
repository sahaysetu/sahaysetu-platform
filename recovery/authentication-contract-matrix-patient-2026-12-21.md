# Authentication contract matrix — Patient flows (2026-12-21)

Repository: `sahaysetu/sahaysetu-platform`, branch `main`.
Sources inspected: `public/index.html`, `public/app.js`, `public/booking-option-b.js`, `src/worker.js`.
Scope: source contract only; no live credentials or user data were used.

## 1. Patient account creation

| Layer | Contract |
|---|---|
| UI | `#registerForm` in `public/index.html`; hidden role is `patient`. Fields: name, email, optional phone, optional address group, password. |
| Frontend action | `public/app.js` submits JSON to `POST /api/v1/auth/register`. On success it stores `d.token` in `sessionStorage.ss_account_token`, displays success, resets form, then calls `loadAccount()`. |
| Request | `{name,email,phone?,role:"patient",password,addressLabel?,addressRecipientName?,addressPhone?,addressLine?,addressLocality?,addressLandmark?,addressPincode?}`. Unfilled optional address controls may be omitted from FormData. |
| Worker validation | Valid email; password 10–128 chars with lowercase, uppercase and digit; name at least 2 chars; role must equal `patient`; optional phone must be a 10-digit Indian mobile. If address details are supplied, the complete address fields must validate. |
| Persistence/session | Inserts user and optional patient address, creates a 7-day session, stores SHA-256 token hash in `auth_sessions`; returns raw bearer token once. |
| Response | HTTP 201, `{ok:true,token,expiresAt,user:{id,email,role,name,phone,emailVerified:false}}`. Duplicate email returns 409. |
| Destination | `loadAccount()` calls `GET /api/v1/auth/me` with bearer token and loads Patient account workspace. |

## 2. Patient sign-in

| Layer | Contract |
|---|---|
| UI | `#loginForm`, opened by `#showLoginForm`; email and password fields. |
| Frontend action | `POST /api/v1/auth/login` with `{email,password}`; stores bearer token in `sessionStorage.ss_account_token`; then `loadAccount()`. |
| Worker validation | Active user by normalized email; password hash check; unsuccessful attempts tracked. Eight failures in 15 minutes trigger HTTP 429. |
| Persistence/session | Successful sign-in creates a 7-day session with hashed token. |
| Response | HTTP 200, `{ok:true,token,expiresAt,user:{id,email,role,name,phone,emailVerified}}`; bad credentials return 401. |
| Destination | `GET /api/v1/auth/me` resolves identity and the frontend routes by returned role. |

## 3. Forgot password / manual recovery

| Layer | Contract |
|---|---|
| UI | `#forgotPasswordForm`; email plus required `manualRecoveryConsent` checkbox. Text says Super Admin must review and independently verify identity before issuing a single-use reset link. |
| Frontend action | `POST /api/v1/auth/forgot-password` with `{email,manualRecoveryConsent:true}`. |
| Worker validation | Valid email and explicit consent; max three requests per email per day. |
| Persistence | Inserts a `password_reset_attempts` row and creates a pending `account_recovery_requests` record if one does not already exist. The request can be recorded even if no active user matches the email; response does not reveal account existence. |
| Response | HTTP 202 with generic `{ok:true,message}`. |
| Continuation | Super Admin reviews recovery queue and issues reset link through Admin recovery operation. This is a manual process; forgot-password does not itself send a link. |

## 4. Reset password

| Layer | Contract |
|---|---|
| UI | `#resetPasswordForm`, initially hidden; password field `newPassword` and hidden `token`. |
| Token intake | Frontend accepts `resetToken` or `staffResetToken` query parameter, places value into hidden token field, then removes query string via `history.replaceState`. |
| Frontend action | `POST /api/v1/auth/reset-password` with `{token,newPassword}`. |
| Worker validation | Token length 30–100; new password 10–128 chars with lowercase, uppercase and digit. Looks up a non-used, unexpired token hash. |
| Persistence/session | Claims token once, updates password hash/salt, marks outstanding reset tokens used, deletes user sessions. Worker also supports staff reset tokens on this shared endpoint. |
| Response | Success `{ok:true,message}`; invalid, expired or used token returns HTTP 400. |
| After reset | Frontend hides form and removes token from URL; user must sign in again because prior sessions were revoked. |

## 5. Secondary patient sign-in/register at checkout

`public/booking-option-b.js` contains a second patient login/register UI:
- Login: `POST /api/v1/auth/login`, then rejects any returned role other than `patient`.
- Register: `POST /api/v1/auth/register`, explicitly sets `role="patient"`.
- Stores the same `ss_account_token` and then loads patient identity via `GET /api/v1/auth/me`.
- The contract is aligned with the primary Worker routes. It is a second entry surface, not a separate auth backend.

## Source-level observations / risks

1. **Recovery depends on Admin action:** the patient UI describes manual verification; the API only records the request. There is no automatic email delivery in this flow.
2. **Reset URL query parameters:** the frontend supports both user and staff reset token parameter names, while the backend dispatches by token hash against user and staff token tables. This is intentional shared reset handling based on inspected code.
3. **Post-registration identity fallback:** `loadAccount()` can accept a supplied identity fallback in some call paths if `/auth/me` fails. Patient registration handler calls it without a fallback, so it relies on the newly created session being accepted by `/auth/me`.
4. **No email verification gate in patient registration:** response explicitly returns `emailVerified:false`; the inspected Worker login route does not require verified email to create a session.
5. **Not runtime-verified:** no Preview sign-in, account creation, recovery request, reset link, or role transition was executed. No D1 writes were made.

## Status

Patient auth source contract traced end-to-end for primary account UI and secondary checkout auth UI. No confirmed method/path mismatch was found in these four patient flows.

## Exact next action

Trace Provider/Doctor onboarding, sign-in, manual verification and destination workspace next. Then continue Collection Agent, Super Admin and Staff Admin contracts, followed by role-action lifecycle and dynamic route/payload reconciliation.
