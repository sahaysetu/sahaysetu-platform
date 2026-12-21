# Super Admin and Staff Admin authentication matrix — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform`
Branch: `main`
Evidence inspected: `src/worker.js`, `public/admin-centre.js`, `public/app.js`, and the Collection Agent authentication matrix.
Scope: Super Admin bootstrap and signed-token lifecycle; Staff Admin creation, login, role authorization, logout, deactivation and reset revocation; Agent login role-mismatch cleanup.
Source review only. No Preview login, D1 writes, deployment or Production changes were performed.

## 1. Super Admin bootstrap and token lifecycle

- There is one authoritative `POST /api/v1/admin/login` handler. It requires the Worker secret binding `ADMIN_SECRET`; if missing, it returns 503. The submitted secret is compared with the binding; invalid credentials return 401.
- Successful login returns a signed bearer token. Its payload contains role `admin` and an absolute millisecond expiry eight hours after issue. The response exposes role `super_admin` and `expiresIn: 28800`.
- Signing uses HMAC-SHA-256 with `ADMIN_SECRET`. Verification recomputes the signature, decodes the payload, requires payload role `admin`, and checks `exp > Date.now()`.
- The token is stateless: it is not stored in D1. There is no Super Admin logout/revocation endpoint. The Admin UI clears its sessionStorage token locally on logout; a copied token remains valid until its eight-hour expiry or until `ADMIN_SECRET` is rotated.
- The secret value was not retrieved, exposed or stored.

## 2. Staff Admin creation and login

- `POST /api/v1/admin/staff` and `GET /api/v1/admin/staff` require a valid Super Admin actor. Staff Admin cannot create or list staff accounts.
- Creation accepts only `staff_admin` or `collection_agent`, validates email/name and a 12+ character password containing uppercase, lowercase and a digit, derives a PBKDF2-SHA-256 hash with a random salt, inserts the account, and records an audit event.
- `POST /api/v1/staff/login` accepts active staff accounts, verifies the password hash, generates a random bearer token, stores only its SHA-256 hash in `staff_sessions`, and sets an eight-hour expiry. It returns role and display name.
- Staff Admin and Collection Agent share the staff login/session table. Individual protected routes must enforce the actor's role; successful staff authentication alone does not imply Admin permission.

## 3. Authorization and Admin UI gates

- `adminActor` accepts either a valid signed Super Admin token or an unexpired session joined to an active staff account.
- The shared `requireAdmin` helper accepts `super_admin` and `staff_admin`, with a `superOnly` option. The staff-account create/list/deactivate routes explicitly require `super_admin`.
- Admin Centre filters Staff Admin data loading: Staff Admin is excluded from staff accounts, agent applications, recovery, privacy and featured-diagnostics endpoints. Super Admin-only controls are also guarded in the UI.
- UI restrictions are not the security boundary: Worker endpoint checks remain authoritative. This pass traced the named staff lifecycle routes and shared actor helper, not every Admin business endpoint's complete permission matrix.

## 4. Logout, deactivation and revocation

- Staff logout `POST /api/v1/staff/logout` hashes the supplied bearer token and deletes the matching session. It is idempotent for a missing/unknown token.
- Admin Centre calls server logout for Staff Admin logout. Super Admin logout is local-only because the signed token is stateless.
- Super Admin deactivation `POST /api/v1/admin/staff/deactivate` sets `is_active=0` and deletes every session for that staff ID in a D1 batch, then records an audit event. `adminActor` also requires active staff accounts, so deactivated staff are denied even if a session record survived.
- Staff password reset claims a one-use, unexpired reset token, updates the password hash/salt and deletes all sessions for that staff account. The reset token is time-limited and stored hashed.
- Agent password change similarly updates the password and deletes all sessions for the agent account.

## 5. Defects found and source repairs committed

1. **SQLite timestamp comparison could extend session validity.** Staff sessions are written as ISO timestamps via `toISOString()`, while the actor lookup compared the text column directly with `datetime('now')` (space-separated SQLite format). Lexical TEXT comparison can treat a same-day ISO value containing `T` as greater than a space-separated current timestamp even after its clock time has passed. The same predicate existed in patient/user session lookup. Both lookups now compare `julianday(expires_at)` with `julianday('now')`. Commit: `a3ce1ab3a9437d399e228bc3e111faed4f3c5270`.
2. **Agent role-mismatch left a server-side session.** Agent sign-in used the shared staff login endpoint, then rejected non-agent roles without revoking the newly created session. The handler now calls staff logout with the just-issued token before showing the role error; local storage is still cleared. Commit: `3ffee65776b8c015ceeeefe587560fdaf8b7497a`.

## 6. Remaining validation and limitations

- No automated tests or Preview runtime scenarios have yet verified Super Admin expiry, Staff Admin expiry, logout, deactivation, reset revocation, or Agent role-mismatch cleanup.
- Super Admin tokens cannot be individually revoked before expiry; rotating `ADMIN_SECRET` is the available global invalidation mechanism in the inspected implementation.
- A broader endpoint-by-endpoint Admin/Staff Admin authorization matrix remains to be completed before claiming all workspace permissions are verified.
- No D1 data was changed by this source review, and no deployment was performed.

## Recovered / remaining / exact next action

- Recovered: Super Admin bootstrap and eight-hour HMAC token verification; Staff Admin creation, shared staff login/session, role-gated Admin UI and server endpoints, logout, deactivation and reset revocation traced. Fixed timestamp expiry comparisons for user and staff sessions and fixed Agent role-mismatch server-session cleanup.
- Remaining: automated regression coverage and Preview runtime verification for these repairs; exhaustive Admin/Staff Admin route-permission matrix; Super Admin token remains non-revocable until expiry/secret rotation.
- Exact next action: continue the backend reconciliation by auditing the remaining Admin and Staff Admin protected actions against Worker authorization, recording each endpoint's role requirement and any frontend/API mismatch before moving to build reconstruction.
