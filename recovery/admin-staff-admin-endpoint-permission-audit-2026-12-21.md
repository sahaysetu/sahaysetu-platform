# Admin and Staff Admin endpoint-permission reconciliation — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform`
Branch: `main`
Scope: source-only comparison of `src/worker.js` and `public/admin-centre.js`. No Preview calls, database writes, migrations, deployment, or Production changes were performed.

## Authorization model confirmed

- The Worker applies a shared `/api/v1/admin/*` gate through `adminActor(req)`. Requests without a valid Super Admin bearer token or active Staff Admin session are rejected before the route handlers in that block.
- `requireAdmin()` permits the Admin roles accepted by the shared admin actor (Super Admin and Staff Admin).
- `requireAdmin(true)` is the Super Admin-only path.
- Several handlers repeat explicit role checks after the shared gate. Those checks are important for sensitive operations and are not replaced by frontend visibility rules.
- Staff Admin and Collection Agent share the staff session mechanism, but Agent role is not accepted as an Admin actor.

## Endpoint and permission inventory

| Area / endpoint | Methods | Worker permission | Frontend alignment |
|---|---|---|---|
| Admin bootstrap login | `/api/v1/admin/login` POST | ADMIN_SECRET; issues Super Admin token | Separate Super Admin login form |
| Staff accounts | `/api/v1/admin/staff` GET/POST; `/deactivate` POST | Super Admin only | Super Admin-only section and action checks |
| Account recovery | `/api/v1/admin/account-recovery-requests` GET; `/issue` POST | Super Admin only | Super Admin-only section and action check |
| Collection-agent applications | `/api/v1/admin/agent-applications` GET; `/review` POST | Super Admin only | Super Admin-only section and action check |
| Provider applications | `/api/v1/admin/applications` GET; `/review` POST | Read: Admin roles; review: Super Admin only | Review buttons disabled for Staff Admin |
| Provider directory/status | `/api/v1/admin/providers` GET; `/status` POST; `/profile` PATCH | Read: Admin roles; status/profile changes: Super Admin only | Verify, activate/deactivate and photo actions disabled for Staff Admin |
| Provider documents | `/api/v1/admin/provider-documents` GET; `/review` POST | Admin roles via shared gate | Visible to Staff Admin; review actions not hidden |
| Diagnostic tests | `/api/v1/admin/lab-tests` GET/POST; `/update` POST | Read/create: Admin roles via shared gate; update/publish: Super Admin only | Publish/update controls disabled for Staff Admin |
| Diagnostic packages | `/api/v1/admin/lab-packages` GET/POST; `/update` POST | Admin roles via shared gate, including package update | Package update/publish controls are not disabled for Staff Admin |
| Featured diagnostics | `/api/v1/admin/featured-diagnostics` GET/POST | Super Admin only | Super Admin-only section |
| Requests and status | `/api/v1/admin/requests` GET; `/requests/status` POST | Admin roles | Visible to both; status updates are available |
| Appointment operations | `/api/v1/admin/appointment-operations` GET; `/clinic` PATCH | Read: Admin roles; clinic reassignment: Super Admin only | UI access is visible; PATCH action must remain Super Admin-only |
| Appointment coordination | `/api/v1/admin/appointment-coordination` GET; `/update` POST | Super Admin and Staff Admin | Visible to both |
| Collection jobs | `/api/v1/admin/collection-jobs` GET; `/update` POST; `/decision` POST | Read: Admin roles; update/decision: Super Admin and Staff Admin | Visible to both |
| Collection history/report/agents | `/collection-history`, `/collection-report`, `/collection-agents` GET | Admin roles via shared gate | Visible to both |
| Cash operations | `/diagnostic-cash-payments`, `/diagnostic-cash-analytics` GET | Admin roles via shared gate | Visible to both |
| Clinic and availability reads | `/clinics`, `/provider-clinics`, `/availability`, `/availability/doctor`, `/clinic-sessions`, `/clinic-closures`, `/doctor-exceptions` GET | Admin roles | Visible to both |
| Clinic/availability writes | `/clinics` POST/PATCH; `/clinics/verify` POST; `/provider-clinics` POST; `/availability` POST; `/clinic-closures` POST; `/doctor-exceptions` POST | Super Admin only | UI controls exist; Worker is authoritative |
| Clinic OPD sessions | `/clinic-sessions` POST | Admin roles | Visible to both |
| Privacy requests | `/privacy-requests` GET; `/review` POST | Super Admin only | Super Admin-only section |
| System errors | `/diagnostics/errors` GET | Admin roles | Visible to both |
| Prescription admin actions | `/prescription` GET; `/prescription/revoke` POST | Admin roles through explicit `requireAdmin()` | No matching calls found in `admin-centre.js`; likely a separate/admin backend capability, not proven orphaned |
| Telemedicine session creation | `/telemedicine/session` POST | Admin roles; currently returns HTTP 410 because meeting links are retired | No matching call found; consistent with retired flow |

## Findings requiring attention

1. **Package update/publish permission is broader than the diagnostic-test permission.** The diagnostic-test update handler explicitly uses `requireAdmin(true)`, but `/api/v1/admin/lab-packages/update` relies only on the shared Admin gate. The Staff Admin UI also leaves package Save/Publish controls enabled. This is a real policy inconsistency in source. It is not possible to infer from the code alone whether package publishing is intentionally delegated to Staff Admin. Do not silently change the policy without an explicit role decision.
2. **Provider-document review is Staff Admin-capable.** The review endpoint relies on the shared Admin gate and the UI exposes Accept/Reject to Staff Admin. This is internally consistent, but it is a consequential permission and should be explicitly included in the accepted Staff Admin scope.
3. **Clinic OPD session creation is Staff Admin-capable.** Both GET and POST use `requireAdmin()`; UI exposes the form to both roles. This is internally consistent. By contrast, clinic closures and doctor exceptions are Super Admin-only writes.
4. **The Admin frontend's role filtering is not a security boundary.** The Worker performs the actual checks. This is correctly applied for staff, recovery, privacy, featured settings, provider verification, application review, provider photos, diagnostic test publishing, clinic/availability writes, and clinic reassignment.
5. **No direct Admin Centre call was found for prescription GET/revoke or telemedicine session creation.** The latter is intentionally retired with HTTP 410. The prescription routes need a separate caller/workspace trace before classifying them as unused.

## Current phase status

This is a source-level inventory and first permission reconciliation, not yet a complete endpoint-by-endpoint payload, lifecycle, and authorization test. The Admin API routes enumerated above are protected either by the shared Admin gate or explicit `requireAdmin()`; no anonymous route was identified inside the Admin route block.

## Next exact action

Resolve the Staff Admin policy for diagnostic package editing/publication. Then trace and document every remaining Admin route's request payload, side effects, and authorization checks, including cash reconciliation, provider-document review, clinic sessions/closures, doctor exceptions, and privacy/recovery. Automated tests and Preview runtime verification remain separate later gates.
