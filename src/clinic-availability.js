// Shared, deterministic OPD slot calculation. DB reads and writes remain in Worker handlers.
const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
const time = value => String(Math.floor(value / 60)).padStart(2, "0") + ":" + String(value % 60).padStart(2, "0");
const overlaps = (start, end, blockStart, blockEnd) => start < blockEnd && end > blockStart;

export function calculateClinicOpdSlots({
  date, weekday, clinic, doctor, affiliation, schedules, sessions, closures = [],
  exceptions = [], bookings = [], validIndiaDateTime = () => true, includeBooked = false,
}) {
  if (!clinic || Number(clinic.is_active) !== 1 || Number(clinic.is_verified) !== 1) return [];
  if (!doctor || doctor.provider_type !== "doctor" || doctor.verification_status !== "verified" || Number(doctor.is_active) !== 1) return [];
  if (!affiliation || Number(affiliation.is_active) !== 1) return [];
  if (affiliation.effective_from && date < affiliation.effective_from) return [];
  if (affiliation.effective_to && date > affiliation.effective_to) return [];

  const clinicClosures = closures.filter(x => x.clinic_id === clinic.id && x.closure_date === date);
  if (clinicClosures.some(x => !x.start_time || !x.end_time)) return [];
  const dayExceptions = exceptions.filter(x => x.provider_id === doctor.id && (x.clinic_id === clinic.id || x.clinic_id == null || x.clinic_id === "") && x.exception_date === date);
  if (dayExceptions.some(x => x.exception_type === "leave" && (!x.start_time || !x.end_time))) return [];

  const clinicSessions = sessions.filter(x => x.clinic_id === clinic.id && Number(x.weekday) === weekday && Number(x.is_active) === 1 && typeof x.start_time === "string" && typeof x.end_time === "string" && x.start_time < x.end_time);
  const doctorSchedules = schedules.filter(x => x.provider_id === doctor.id && x.clinic_id === clinic.id && Number(x.weekday) === weekday && Number(x.is_active) === 1);
  const result = new Set(), inventory = new Map();

  const addWindow = (startAt, endAt, schedule, clinicCapacity = null) => {
    const slotLength = Number(schedule.slot_minutes);
    if (!Number.isInteger(slotLength) || slotLength < 5 || slotLength > 180) return;
    for (let start = startAt; start + slotLength <= endAt; start += slotLength) {
      const end = start + slotLength;
      if (clinicClosures.some(c => overlaps(start, end, minutes(c.start_time), minutes(c.end_time)))) continue;
      if (dayExceptions.some(e => ["leave", "blocked"].includes(e.exception_type) &&
        (!e.start_time || !e.end_time || overlaps(start, end, minutes(e.start_time), minutes(e.end_time))))) continue;
      const doctorCapacity = Number(schedule.slot_capacity || 1);
      const capacity = clinicCapacity == null ? doctorCapacity : Math.min(doctorCapacity, Number(clinicCapacity));
      if (!Number.isInteger(capacity) || capacity < 1) continue;
      const slot = time(start);
      if (!validIndiaDateTime(date, slot)) continue;
      const occupied = bookings.filter(b => {
        if (b.provider_id !== doctor.id || b.clinic_id !== clinic.id || b.preferred_date !== date ||
          !["pending", "accepted", "confirmed"].includes(b.status) || b.care_type === "diagnostic" ||
          typeof b.preferred_time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.preferred_time)) return false;
        const bookedStart = minutes(b.preferred_time);
        return bookedStart < end && bookedStart + slotLength > start;
      });
      const overlappingDifferentStart = occupied.some(b => b.preferred_time !== slot);
      const sameStartCount = occupied.filter(b => b.preferred_time === slot).length;
      // Public inventory returns only slot status/capacity; never booking or patient identifiers.
      if (includeBooked) inventory.set(slot, {time:slot,status:overlappingDifferentStart || sameStartCount>=capacity?'booked':'available',capacity,remaining:overlappingDifferentStart?0:Math.max(0,capacity-sameStartCount)});
      if (!overlappingDifferentStart && sameStartCount < capacity) result.add(slot);
    }
  };

  // A published doctor-clinic schedule is sufficient to offer OPD slots.
  // If the clinic has operating sessions for this weekday, intersect both schedules
  // and apply the lower capacity. If it has none, do not require a duplicate clinic
  // session: use the doctor's published clinic-specific window and capacity directly.
  for (const schedule of doctorSchedules) {
    if (!clinicSessions.length) {
      addWindow(minutes(schedule.start_time), minutes(schedule.end_time), schedule);
      continue;
    }
    for (const clinicSession of clinicSessions) {
      const start = Math.max(minutes(schedule.start_time), minutes(clinicSession.start_time));
      const end = Math.min(minutes(schedule.end_time), minutes(clinicSession.end_time));
      if (start < end) addWindow(start, end, schedule, clinicSession.slot_capacity);
    }
  }

  // Extra-session windows use the doctor's configured slot length/capacity and remain
  // bounded by clinic closures and doctor exceptions; the doctor-clinic schedule is the source of truth.
  const slotTemplates = doctorSchedules.length ? doctorSchedules.filter(s => Number.isInteger(Number(s.slot_minutes)) && Number(s.slot_minutes) >= 5 && Number(s.slot_minutes) <= 180) : [{ slot_minutes: 20, slot_capacity: 1 }];
  for (const extra of dayExceptions.filter(x => x.exception_type === "extra_session" && x.start_time && x.end_time)) {
    const template = {
      slot_minutes: Number(extra.slot_minutes || slotTemplates[0]?.slot_minutes || 20),
      slot_capacity: Number(extra.slot_capacity || slotTemplates[0]?.slot_capacity || 1),
    };
    if (!clinicSessions.length) {
      addWindow(minutes(extra.start_time), minutes(extra.end_time), template);
      continue;
    }
    for (const clinicSession of clinicSessions) {
      const start = Math.max(minutes(extra.start_time), minutes(clinicSession.start_time));
      const end = Math.min(minutes(extra.end_time), minutes(clinicSession.end_time));
      if (start < end) addWindow(start, end, template, clinicSession.slot_capacity);
    }
  }
  return includeBooked ? [...inventory.values()].sort((a,b)=>a.time.localeCompare(b.time)) : [...result].sort();
}
