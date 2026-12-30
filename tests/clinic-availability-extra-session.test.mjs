import test from "node:test";
import assert from "node:assert/strict";
import { calculateClinicOpdSlots } from "../src/clinic-availability.js";

const date = "2027-01-10";
const clinic = { id: "clinic-1", is_active: 1, is_verified: 1 };
const doctor = { id: "doctor-1", provider_type: "doctor", verification_status: "verified", is_active: 1 };
const affiliation = { is_active: 1 };
const extra = (overrides = {}) => ({
  id: "extra-1", provider_id: doctor.id, clinic_id: clinic.id, exception_date: date,
  exception_type: "extra_session", start_time: "10:00", end_time: "12:00",
  slot_minutes: 30, slot_capacity: 2, consultation_fee_paise: 60000, ...overrides,
});
const calculate = (overrides = {}) => calculateClinicOpdSlots({
  date, weekday: 0, clinic, doctor, affiliation, schedules: [], exceptions: [extra()],
  validIndiaDateTime: () => true, ...overrides,
});

test("extra clinic session is bookable without a weekly clinic schedule and retains its own fee and capacity", () => {
  const slots = calculate({ includeBooked: true });
  assert.equal(slots.length, 4);
  assert.deepEqual(slots.map(x => x.time), ["10:00", "10:30", "11:00", "11:30"]);
  assert.ok(slots.every(x => x.capacity === 2 && x.remaining === 2 && x.consultation_fee_paise === 60000));
});

test("blocked period removes only overlapping extra-session slots", () => {
  const slots = calculate({ includeBooked: true, exceptions: [extra(), extra({
    id: "blocked-1", exception_type: "blocked", start_time: "10:30", end_time: "11:00",
    consultation_fee_paise: null,
  })] });
  assert.deepEqual(slots.map(x => x.time), ["10:00", "11:00", "11:30"]);
});

test("full-day leave removes all extra-session slots", () => {
  const slots = calculate({ includeBooked: true, exceptions: [extra(), extra({
    id: "leave-1", exception_type: "leave", start_time: null, end_time: null,
    consultation_fee_paise: null,
  })] });
  assert.deepEqual(slots, []);
});

test("existing bookings consume only the matching slot capacity", () => {
  const bookings = [
    { provider_id: doctor.id, clinic_id: clinic.id, preferred_date: date, preferred_time: "10:00", status: "confirmed", care_type: "in_person" },
  ];
  const slots = calculate({ includeBooked: true, bookings });
  assert.equal(slots.find(x => x.time === "10:00").remaining, 1);
  assert.equal(slots.find(x => x.time === "10:30").remaining, 2);
});

test("extra session does not publish slots outside its date or clinic", () => {
  const slots = calculate({ exceptions: [extra({ exception_date: "2027-01-11" })] });
  assert.deepEqual(slots, []);
});
