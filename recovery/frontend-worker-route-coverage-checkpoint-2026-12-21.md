# Frontend-to-Worker route coverage checkpoint — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform`, branch `main`.

## Scope inspected

Compared API path literals in the recovered frontend JavaScript workspaces with the recovered deployed Worker source:
- `public/app.js`
- `public/admin-centre.js`
- `public/admin-login.js`
- `public/doctor-clinic-workspace.js`
- `public/doctor-workspace.js`
- `public/doctor-role-router.js`
- `public/consumer-booking.js`
- `public/diagnostics.js`
- `public/journey-track.js`
- `public/telemedicine.js`
- `public/booking-option-b.js`
- `public/profile-photo-upload.js`
- `public/prescription.js`
- Compared against `src/worker.js`.

## Route coverage finding

After normalizing query strings and trailing slashes, the only frontend literal API paths not found in the Worker source were:
- `/api/v1/account/provider/schedule`
- `/api/v1/account/provider/schedule/remove`

These are the known legacy schedule handlers in `public/app.js`. The active Doctor availability workspace in `public/doctor-clinic-workspace.js` replaces the legacy availability panel and uses `/api/v1/account/provider/config` and `/api/v1/account/provider/availability/publish`, both present in the Worker. This is therefore classified as stale legacy code, not a confirmed active-workspace route defect.

The Worker also exposes additional endpoints not found by this static literal scan; those may be consumed by dynamic URL construction or other callers and require separate tracing.

## Limits

This is a source-level path-presence check, not proof of HTTP method agreement, request/response schema compatibility, role authorization, database side effects, or runtime success. Static string matching can miss dynamically assembled paths and can match a substring inside another route. No API requests, tests, database writes, or deployments were performed.

## Remaining in backend reconciliation

1. Trace each active auth flow (patient, provider/doctor, collection agent, Admin, Staff Admin) from UI event to request method/body, token/session storage, Worker handler, role check, and returned state.
2. Trace role workspace actions and compare request/response payloads and lifecycle transitions, including diagnostics booking, appointment coordination, collection jobs, consultations and prescriptions.
3. Review dynamic paths, method mismatches and sensitive authorization boundaries.
4. Record confirmed defects separately from legacy or unreachable code.

## Exact next action

Complete the authentication-flow contract matrix first: patient sign-in/create-account/forgot-password/reset; provider/doctor onboarding and sign-in; collection-agent application/sign-in; Super Admin and Staff Admin sign-in/logout/password recovery. For each, capture frontend form/event, HTTP method and payload, Worker route, verification/session behavior, and destination workspace. Do not patch or deploy until mismatches are evidenced.
