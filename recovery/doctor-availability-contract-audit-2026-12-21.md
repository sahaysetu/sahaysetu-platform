# Doctor availability contract audit — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform`  
Branch: `main`  
Scope: recovered `public/doctor-clinic-workspace.js` against `src/worker.js`. Source-only review; no runtime calls, database writes, tests, or deployment.

## Findings

- The active Doctor panel is mounted by `window.loadDoctorClinicWorkspace` and replaces the older `#doctorAvailabilityPanel` content.
- Initial data comes from `GET /api/v1/account/provider/config`. The Worker returns active clinic affiliations, telemedicine fee settings, active availability items, and a revision map keyed by `clinic_scope`.
- The frontend normalizes the returned availability fields and uses the selected clinic ID as the revision scope; telemedicine uses the empty-string scope. This matches the Worker's `availabilityScope(clinic) => clinic || ""` contract.
- Publishing uses `POST /api/v1/account/provider/availability/publish` with `clinicId`, `practiceType`, fee fields, effective dates, `weekdays`, `schedules`, `replaceAll:true`, and `expectedVersion`. Schedule item field names match the Worker parser: `weekday`, `startTime`, `endTime`, `slotMinutes`, and `slotCapacity`.
- Removing a saved session builds the remaining schedule for the current scope and republishes it with `replaceAll:true` and the current expected revision. The Worker also has a direct single-session deactivation branch, but the active frontend uses the full-scope replacement path. Both preserve existing appointments and use optimistic revision checking.
- Empty remaining schedules are accepted by the Worker when `replaceAll:true`, allowing removal of the final session in a scope.
- Worker authorization is restricted to a signed-in, verified, active Doctor account. Visiting schedules require an active Doctor–clinic affiliation. The Worker validates times, weekdays, fees, capacity, overlap and revision conflicts.

## Conclusion

No request/response field mismatch was found in the active Doctor availability workflow during this source review. The legacy `/schedule` and `/schedule/remove` calls in `public/app.js` remain stale code, but the active Doctor panel replaces the legacy form; they are not treated as a confirmed live defect.

## Verification still outstanding

This is source-contract evidence only. No automated tests or signed-in Doctor Preview workflow have been run, so runtime correctness is not yet certified.
