-- Date-specific Doctor availability can override weekly slot and fee defaults.
ALTER TABLE doctor_schedule_exceptions ADD COLUMN slot_minutes INTEGER CHECK(slot_minutes IS NULL OR slot_minutes BETWEEN 5 AND 180);
ALTER TABLE doctor_schedule_exceptions ADD COLUMN slot_capacity INTEGER CHECK(slot_capacity IS NULL OR slot_capacity BETWEEN 1 AND 100);
ALTER TABLE doctor_schedule_exceptions ADD COLUMN consultation_fee_paise INTEGER CHECK(consultation_fee_paise IS NULL OR consultation_fee_paise >= 0);
ALTER TABLE doctor_schedule_exceptions ADD COLUMN followup_fee_paise INTEGER CHECK(followup_fee_paise IS NULL OR followup_fee_paise >= 0);
