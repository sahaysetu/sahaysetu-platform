# Collection Agent authentication contract matrix — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform`
Branch: `main`
Scope: Collection Agent application, Super Admin approval, staff login/session, manual password recovery, dashboard entry, profile/training gating and account deactivation.
Evidence inspected: `public/index.html`, `public/app.js`, `public/admin-centre.js`, `src/worker.js`.
Source review only. No Preview login, D1 writes, deployment or Production changes were performed.

## 1. Application entry

- The public homepage's Providers section contains a separate `#agentApplyForm` titled “Create collection-agent account”. It is visible alongside the provider forms.
- Required fields: name, email, mobile, service area, qualification, experience and password. Password minimum is 12 characters and requires uppercase, lowercase and a number.
- Frontend submits `POST /api/v1/agent/apply`.
- Worker validates those fields, rejects an email already present in `staff_accounts`, hashes the password with a per-application salt, and inserts a pending `collection_agent_applications` row.
- Successful response is HTTP 201 with an application reference and pending status. No login/session is created at application time.
- The worker also handles a duplicate application/account email through a uniqueness conflict response.

## 2. Super Admin approval

- Admin Centre loads `GET /api/v1/admin/agent-applications`; Worker restricts this endpoint to Super Admin.
- Admin UI exposes “Approve & create login” and “Reject”; Staff Admin is not allowed to review these applications.
- `POST /api/v1/admin/agent-applications/review` validates pending application and decision.
- Rejection marks the application rejected and records an audit entry.
- Approval creates a `staff_accounts` record with role `collection_agent`, reuses the password hash/salt created during application, creates a `collection_agent_profiles` row with availability off, marks application approved, and writes an audit record.
- Approval does not automatically sign in the agent. The agent must return to the public Agent sign-in form.
- Admin can later deactivate a staff account through `POST /api/v1/admin/staff/deactivate`; Worker sets it inactive and deletes its staff sessions.

## 3. Sign-in and session

- Agent sign-in UI submits email/password to the shared `POST /api/v1/staff/login` endpoint.
- Worker accepts only active staff accounts, verifies the stored password hash and creates an eight-hour `staff_sessions` record containing a SHA-256 token hash.
- Frontend requires returned role `collection_agent`, stores token in `sessionStorage.ss_agent_staff_token`, and loads `GET /api/v1/agent/dashboard`.
- Dashboard authorization uses `adminActor(req)`, which accepts either the signed Super Admin token or a valid unexpired staff session, then the agent route explicitly requires role `collection_agent`.
- Dashboard query is scoped by `j.agent_staff_id = authenticated actor.id`; an agent receives only jobs assigned to that account.
- Agent token persists across page reloads in the same tab/session storage. The frontend attempts dashboard restoration on load, refreshes on pageshow/visibility return and polls every 15 seconds while visible.
- Logout calls `POST /api/v1/staff/logout`, deletes the session matching the presented token hash, clears session storage and returns to the Agent sign-in form.

## 4. Recovery and password change

- Agent forgot-password form requires email and explicit consent to independent identity verification.
- Frontend submits `POST /api/v1/staff/forgot-password`.
- Worker validates email/consent, limits requests to three per email per day, and inserts a pending `account_recovery_requests` record. It only associates an active Collection Agent account if one exists; the public response is generic and does not disclose account existence.
- Super Admin reviews pending recovery requests and must independently verify identity before issuing a one-time reset link.
- The issue route checks the active staff account and role, creates a hashed staff reset token valid for 30 minutes, marks the request issued and returns a URL using the `staffResetToken` query parameter.
- Shared `POST /api/v1/auth/reset-password` handles staff reset tokens, claims the token once, updates the staff password hash/salt, marks outstanding staff reset tokens used and deletes all staff sessions for that account.
- Signed-in Agent can change password using `POST /api/v1/staff/change-password`; Worker checks current password and new password complexity, updates hash/salt and deletes all staff sessions. Frontend then calls logout and clears its local token.

## 5. Profile, training and operational eligibility

- `GET /api/v1/agent/profile` and `POST /api/v1/agent/profile` require a valid Collection Agent staff session.
- Profile update stores phone, service area, qualification, experience, training acknowledgement and availability.
- An agent cannot become available without a valid Indian mobile and safety-guidance acknowledgement. Availability defaults to off after Admin approval.
- `GET /api/v1/admin/collection-agents` returns only active, trained, available agents with valid phone numbers. Admin assignment therefore excludes newly approved agents until they complete profile/training and enable availability.
- Agent job dashboard and job update/respond endpoints enforce Collection Agent role and assignment ownership.

## 6. Findings / gaps

1. **Collection Agent account creation is present:** it is a separate application form, not direct self-service account activation. Admin approval creates the login. The UI also has a separate Agent sign-in form.
2. **Role-mismatch session cleanup gap:** the Agent sign-in handler calls the shared staff login endpoint, which creates a staff session before the frontend checks the returned role. If a Staff Admin enters credentials in the Agent form, the frontend rejects the role and clears only its local token; unlike Admin Centre's Staff Admin role-mismatch path, it does not call `/api/v1/staff/logout`. This can leave an unreachable server-side staff session until expiry or account deactivation. It does not grant access to the Agent dashboard because that route checks the role, but it should be fixed by logging out the newly issued token on role mismatch.
3. **Agent login recovery is manual:** no automatic email delivery is implemented in this flow. Reset link issuance depends on Super Admin identity verification.
4. **Eight-hour session lifecycle:** agent and Staff Admin use the same staff session table and eight-hour expiry; deactivation and password reset revoke sessions.
5. **No endpoint/method mismatch found** for application, review, staff login/logout, forgot-password, reset-password, agent dashboard, profile or password change in the inspected source.
6. **Not tested:** actual Preview application, Admin approval, sign-in, recovery, dashboard ownership isolation or deactivation behaviour.

## Recovered / remaining / exact next action

- Recovered: source-level Collection Agent lifecycle from public application through Super Admin approval, eight-hour staff session, manual recovery, password change, profile/training gating, dashboard and logout.
- Remaining in the authentication matrix: Super Admin and Staff Admin authentication. The role-mismatch cleanup gap above remains a source finding, not yet patched.
- Exact next action: trace Super Admin bootstrap/login, token verification/expiry, logout behaviour, Staff Admin creation/login/authorization and session revocation end-to-end.
