import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calculateClinicOpdSlots } from "../src/clinic-availability.js";

const base = {
  date: "2027-01-04",
  weekday: 1,
  clinic: { id: "clinic-1", is_active: 1, is_verified: 1 },
  doctor: { id: "doctor-1", provider_type: "doctor", verification_status: "verified", is_active: 1 },
  affiliation: { is_active: 1 },
  schedules: [{ provider_id: "doctor-1", clinic_id: "clinic-1", weekday: 1, start_time: "09:00", end_time: "11:00", slot_minutes: 30, slot_capacity: 1, is_active: 1 }],
  sessions: [{ clinic_id: "clinic-1", weekday: 1, start_time: "09:00", end_time: "12:00", slot_capacity: 2, is_active: 1 }],
  validIndiaDateTime: () => true,
};

test("clinic availability includes date-specific extra sessions inside clinic hours", () => {
  const slots = calculateClinicOpdSlots({
    ...base,
    exceptions: [{ provider_id: "doctor-1", clinic_id: "clinic-1", exception_date: base.date, exception_type: "extra_session", start_time: "11:00", end_time: "12:00" }],
  });
  assert.deepEqual(slots, ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"]);
});

test("published doctor clinic schedule is bookable without a duplicate clinic operating session", () => {
  const saturday = {
    ...base,
    date: "2027-01-02",
    weekday: 6,
    schedules: [{ provider_id: "doctor-1", clinic_id: "clinic-1", weekday: 6, start_time: "09:00", end_time: "12:00", slot_minutes: 20, slot_capacity: 3, is_active: 1 }],
    sessions: [],
  };
  assert.deepEqual(calculateClinicOpdSlots(saturday), [
    "09:00", "09:20", "09:40", "10:00", "10:20", "10:40",
    "11:00", "11:20", "11:40",
  ]);
});

test("obsolete clinic sessions do not restrict the doctor's own published clinic availability", () => {
  const slots = calculateClinicOpdSlots({
    ...base,
    sessions: [{ clinic_id: "clinic-1", weekday: 1, start_time: "10:00", end_time: "11:00", slot_capacity: 2, is_active: 1 }],
  });
  assert.deepEqual(slots, ["09:00", "09:30", "10:00", "10:30"]);
});

test("doctor schedule fallback still respects clinic closures and doctor blocked periods", () => {
  const saturday = {
    ...base,
    date: "2027-01-02",
    weekday: 6,
    schedules: [{ provider_id: "doctor-1", clinic_id: "clinic-1", weekday: 6, start_time: "09:00", end_time: "10:00", slot_minutes: 20, slot_capacity: 3, is_active: 1 }],
    sessions: [],
    closures: [{ clinic_id: "clinic-1", closure_date: "2027-01-02", start_time: "09:20", end_time: "09:40" }],
    exceptions: [{ provider_id: "doctor-1", clinic_id: "clinic-1", exception_date: "2027-01-02", exception_type: "blocked", start_time: "09:40", end_time: "10:00" }],
  };
  assert.deepEqual(calculateClinicOpdSlots(saturday), ["09:00"]);
});

test("date-specific blocked periods remove overlapping slots from both weekly and extra sessions", () => {
  const slots = calculateClinicOpdSlots({
    ...base,
    exceptions: [
      { provider_id: "doctor-1", clinic_id: "clinic-1", exception_date: base.date, exception_type: "extra_session", start_time: "11:00", end_time: "12:00" },
      { provider_id: "doctor-1", clinic_id: "clinic-1", exception_date: base.date, exception_type: "blocked", start_time: "10:30", end_time: "11:30" },
    ],
  });
  assert.deepEqual(slots, ["09:00", "09:30", "10:00", "11:30"]);
});

test("full-day leave suppresses every clinic slot", () => {
  const slots = calculateClinicOpdSlots({
    ...base,
    exceptions: [{ provider_id: "doctor-1", clinic_id: "clinic-1", exception_date: base.date, exception_type: "leave", start_time: null, end_time: null }],
  });
  assert.deepEqual(slots, []);
});

test("extra sessions follow Doctor availability and existing appointments, not obsolete clinic sessions", () => {
  const slots = calculateClinicOpdSlots({
    ...base,
    sessions: [{ ...base.sessions[0], end_time: "11:30", slot_capacity: 1 }],
    exceptions: [{ provider_id: "doctor-1", clinic_id: "clinic-1", exception_date: base.date, exception_type: "extra_session", start_time: "11:00", end_time: "12:00" }],
    bookings: [{ provider_id: "doctor-1", clinic_id: "clinic-1", preferred_date: base.date, preferred_time: "11:00", status: "confirmed", care_type: "in_person" }],
  });
  assert.deepEqual(slots, ["09:00", "09:30", "10:00", "10:30", "11:30"]);
});

test("extra clinic session can open an otherwise non-working weekday with safe default slots", () => {
  const slots = calculateClinicOpdSlots({
    ...base,
    schedules: [],
    exceptions: [{ provider_id: "doctor-1", clinic_id: "clinic-1", exception_date: base.date, exception_type: "extra_session", start_time: "11:00", end_time: "12:00" }],
  });
  assert.deepEqual(slots, ["11:00", "11:20", "11:40"]);
});

test("an existing appointment blocks an overlapping extra-session start even when start times differ", () => {
  const slots = calculateClinicOpdSlots({
    ...base,
    exceptions: [{ provider_id: "doctor-1", clinic_id: "clinic-1", exception_date: base.date, exception_type: "extra_session", start_time: "11:00", end_time: "12:00" }],
    bookings: [{ provider_id: "doctor-1", clinic_id: "clinic-1", preferred_date: base.date, preferred_time: "10:45", status: "confirmed", care_type: "in_person" }],
  });
  assert.deepEqual(slots, ["09:00", "09:30", "10:00", "11:30"]);
});


test("clinic closure suppresses every affiliated Doctor's OPD slots at that clinic", () => {
  const closure = [{ clinic_id: "clinic-1", closure_date: base.date, start_time: null, end_time: null }];
  const secondDoctor = { ...base.doctor, id: "doctor-2" };
  const secondDoctorSchedules = base.schedules.map(x => ({ ...x, provider_id: "doctor-2" }));
  for (const [doctor, schedules] of [[base.doctor, base.schedules], [secondDoctor, secondDoctorSchedules]]) {
    assert.deepEqual(calculateClinicOpdSlots({ ...base, doctor, schedules, closures: closure }), []);
  }
});

test("partial clinic closure removes only overlapping slots and leaves non-overlapping slots", () => {
  const slots = calculateClinicOpdSlots({
    ...base,
    closures: [{ clinic_id: "clinic-1", closure_date: base.date, start_time: "10:00", end_time: "10:30" }],
  });
  assert.deepEqual(slots, ["09:00", "09:30", "10:30"]);
});

test("a closure for another clinic does not suppress this clinic's Doctor slots", () => {
  const slots = calculateClinicOpdSlots({
    ...base,
    closures: [{ clinic_id: "clinic-2", closure_date: base.date, start_time: null, end_time: null }],
  });
  assert.deepEqual(slots, ["09:00", "09:30", "10:00", "10:30"]);
});

test("public clinic slot inventory marks remaining capacity without exposing booking counts", () => {
  const inventory = calculateClinicOpdSlots({
    ...base,
    sessions: [{ ...base.sessions[0], slot_capacity: 2 }],
    schedules: [{ ...base.schedules[0], slot_capacity: 2 }],
    bookings: [{ provider_id: "doctor-1", clinic_id: "clinic-1", preferred_date: base.date, preferred_time: "09:00", status: "pending", care_type: "in_person" }],
    includeBooked: true,
  });
  const first = inventory.find(x => x.time === "09:00");
  assert.deepEqual(first, { time: "09:00", status: "available", capacity: 2, remaining: 1, consultation_fee_paise: null });
  assert.ok(inventory.every(x => !("bookingCount" in x) && !("patientName" in x)));
});

test("public clinic inventory treats overlapping appointments as unavailable even when their start times differ", () => {
  const inventory = calculateClinicOpdSlots({
    ...base,
    bookings: [{ provider_id: "doctor-1", clinic_id: "clinic-1", preferred_date: base.date, preferred_time: "09:15", status: "confirmed", care_type: "in_person" }],
    includeBooked: true,
  });
  const first = inventory.find(x => x.time === "09:00");
  assert.equal(first.status, "booked");
  assert.equal(first.remaining, 0);
});

test("clinic closure handling is scoped to OPD calculation and telemedicine uses its independent availability path", () => {
  const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
  const availabilityStart = worker.indexOf('if(p==="/api/v1/doctors/availability"&&m==="GET"){');
  const availabilityEnd = worker.indexOf('if(p==="/api/v1/account/provider/telemedicine-link"', availabilityStart);
  const route = worker.slice(availabilityStart, availabilityEnd);
  const videoStart = route.indexOf('if(mode==="video"){');
  const videoReturn = route.indexOf('return json({date,mode:"video",clinicId:null,slots,slotInventory:', videoStart);
  const clinicStart = route.indexOf('const weekday=new Date(date+"T12:00:00Z").getUTCDay();', videoReturn);
  const videoRoute = route.slice(videoStart, clinicStart);
  assert.ok(videoStart >= 0 && clinicStart > videoStart);
  assert.doesNotMatch(videoRoute, /clinic_closures|calculateClinicOpdSlots/);
  assert.match(videoRoute, /if\(!feeValidity\|\|feeValidity\.effective_from/);
  assert.match(route.slice(clinicStart), /clinic_closures/);
});


test("clinic availability query results stay aligned after the retired clinic sessions query is removed", () => {
  const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
  const start = worker.indexOf('if(p==="/api/v1/doctors/availability"&&m==="GET"){');
  const end = worker.indexOf('if(p==="/api/v1/account/provider/telemedicine-link"', start);
  const route = worker.slice(start, end);
  const clinicStart = route.indexOf('const weekday=new Date(date+"T12:00:00Z").getUTCDay();', route.indexOf('return json({date,slots:[...new Set(slots)]'));
  const clinicRoute = route.slice(clinicStart);
  assert.match(clinicRoute, /const \[doctor,clinic,affiliation,schedules,closures,exceptions,bookings\]=await Promise\.all\(\[/);
  assert.match(clinicRoute, /bookings:bookings\.results\|\|\[\]/);
  assert.doesNotMatch(clinicRoute, /\bsessions\b/);
});


test("in-clinic booking submission aligns all seven availability query results after clinic sessions retirement", () => {
  const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
  const start = worker.indexOf('if(p==="/api/v1/requests"&&m==="POST"){');
  const end = worker.indexOf('let appointmentFeePaise=null', start);
  const route = worker.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(route, /const \[doctor,clinic,affiliation,schedules,closures,exceptions,bookings\]=await Promise\.all\(\[/);
  assert.match(route, /bookings:bookings\.results\|\|\[\]/);
  assert.doesNotMatch(route, /\bsessions\b/);
});
