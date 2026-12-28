import test from "node:test";
import assert from "node:assert/strict";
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

test("extra sessions never exceed clinic operating hours or clinic capacity", () => {
  const slots = calculateClinicOpdSlots({
    ...base,
    sessions: [{ ...base.sessions[0], end_time: "11:30", slot_capacity: 1 }],
    exceptions: [{ provider_id: "doctor-1", clinic_id: "clinic-1", exception_date: base.date, exception_type: "extra_session", start_time: "11:00", end_time: "12:00" }],
    bookings: [{ provider_id: "doctor-1", clinic_id: "clinic-1", preferred_date: base.date, preferred_time: "11:00", status: "confirmed", care_type: "in_person" }],
  });
  assert.deepEqual(slots, ["09:00", "09:30", "10:00", "10:30"]);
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
  assert.deepEqual(slots, ["09:00", "09:30", "10:00", "10:30", "11:20", "11:40"]);
});
