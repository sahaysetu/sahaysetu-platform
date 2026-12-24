# SAHAYSETU — Generic Diagnostic Service API Contract

**Status:** Source implementation committed to `main`; not deployed.  
**Depends on:** migrations 0051 and 0052 (source-only drafts; neither has been applied to Preview D1).  
**Scope:** Admin offer review/scheduling, patient catalogue/availability, patient cart and booking submission.

## Admin APIs

- `GET /api/v1/admin/diagnostic-centre-foundation/schedules` — returns schedule publications, weekly windows and date exceptions.
- `POST /api/v1/admin/diagnostic-centre-foundation/review` with `kind: "service_offer"` — Super Admin verifies/publishes, pauses or rejects an offer. Publishing requires an active verified parent Diagnostic Centre, active definition, and (when branch-scoped) an active verified branch.
- `POST /api/v1/admin/diagnostic-centre-foundation/schedules/publish` — Super Admin publishes a new schedule revision for one offer, branch and fulfilment method. The prior published revision is superseded in the same D1 batch.

Schedule payload:
```json
{
  "centreServiceId": "DCSO-...",
  "branchId": null,
  "fulfilmentMethod": "visit",
  "effectiveFrom": "2027-01-01",
  "effectiveTo": null,
  "windows": [
    {"weekday": 1, "startTime": "09:00", "endTime": "17:00", "capacity": 10}
  ],
  "exceptions": []
}
```

One weekly window per selected weekday is currently exposed in the Admin form. The API and schema support multiple non-overlapping windows per weekday and date-specific closures/overrides.

## Patient APIs

- `GET /api/v1/diagnostic-services/search?q=&departmentId=&providerId=&method=` — only returns verified, active, published offers with a currently published schedule. Results identify the Diagnostic Centre, branch, department, price and supported fulfilment methods.
- `GET /api/v1/diagnostic-services/availability?serviceId=&branchId=&date=&method=` — returns the applicable published schedule revision and date windows, including remaining capacity. A date closure returns no windows.
- `GET|PUT|DELETE /api/v1/account/diagnostic-service-cart` — patient-account cart. PUT accepts one `providerId` and up to 20 unique `serviceIds`. Saving a generic cart clears legacy pathology cart items; saving a legacy pathology cart clears generic service items. The shared cart header therefore always has one Diagnostic Centre.
- `POST /api/v1/diagnostic-services/book` — submits a generic service booking with patient name, mobile, mandatory age and sex, one centre, one branch, one fulfilment method, date/time, and one selected schedule window/exception per service.

Booking item shape:
```json
{
  "serviceId": "DCSO-...",
  "scheduleWindowId": "DSSW-...",
  "scheduleExceptionId": null
}
```

A service item must reference exactly one of `scheduleWindowId` or `scheduleExceptionId`. The server revalidates the offer, centre, branch, fulfilment method, publication revision, date, time, price and capacity. Client-submitted prices are ignored.

## Booking integrity

- Idempotency is checked before availability/capacity. Migration 0051 adds a unique partial index on non-NULL idempotency keys.
- Each order item stores immutable service, offer revision, price and schedule snapshots.
- Backend capacity reservations are allocated per service/window/date. A unique reservation-unit index plus a database capacity trigger prevents concurrent overbooking.
- The reservation insert is part of the same D1 batch as the request, order, context, item snapshots and audit record. A constraint failure aborts the batch.
- A request marked rejected or cancelled automatically releases its generic service reservations.
- The existing legacy pathology request endpoint and item schema remain unchanged.

## Current limitations / release gates

1. The Admin form currently publishes one daily time range across the selected weekdays. Multiple ranges and date exceptions can be managed through the API but need a compact Admin UI.
2. Generic patient search, cart and booking APIs are implemented in source, but the patient-facing `Search Tests` interface has not yet been wired to them.
3. Patient history/tracking and Admin, Diagnostic Centre and Agent operational views still need generic order-item integration.
4. Service-specific preparation requirements and their revisioned patient consent/snapshot flow remain to be implemented.
5. Full test suite and Worker integration tests have not been run. Source parsing and focused source-contract checks are not substitutes for full verification.
6. Migrations 0051 and 0052 have not been applied to Preview D1. No Worker deployment or Production change is authorized by this document.
