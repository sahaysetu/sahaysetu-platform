-- Prevent concurrent appointment inserts from occupying overlapping time intervals.
-- Same-start capacity remains governed by the existing OPD capacity triggers.
-- Existing appointments and history are untouched.

CREATE TRIGGER IF NOT EXISTS trg_service_request_no_overlapping_starts_insert
BEFORE INSERT ON service_requests
WHEN NEW.care_type <> 'diagnostic'
 AND NEW.provider_id IS NOT NULL
 AND NEW.preferred_date IS NOT NULL
 AND NEW.preferred_time IS NOT NULL
 AND NEW.status IN ('pending','accepted','confirmed')
BEGIN
  SELECT CASE WHEN EXISTS (
    SELECT 1
    FROM service_requests existing
    WHERE existing.provider_id=NEW.provider_id
      AND existing.clinic_id IS NEW.clinic_id
      AND existing.preferred_date=NEW.preferred_date
      AND existing.care_type<>'diagnostic'
      AND existing.status IN ('pending','accepted','confirmed')
      AND existing.preferred_time<>NEW.preferred_time
      AND
        (CAST(substr(existing.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(existing.preferred_time,4,2) AS INTEGER))
        <
        (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(NEW.preferred_time,4,2) AS INTEGER))
        + COALESCE((
          SELECT MIN(pa.slot_minutes)
          FROM provider_availability pa
          WHERE pa.provider_id=NEW.provider_id
            AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
            AND pa.is_active=1
            AND ((NEW.clinic_id IS NULL AND (pa.clinic_id IS NULL OR pa.clinic_id=''))
              OR pa.clinic_id=NEW.clinic_id)
            AND pa.start_time<=NEW.preferred_time
            AND pa.end_time>NEW.preferred_time
        ),20)
      AND
        (CAST(substr(existing.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(existing.preferred_time,4,2) AS INTEGER))
        + COALESCE((
          SELECT MIN(pa.slot_minutes)
          FROM provider_availability pa
          WHERE pa.provider_id=existing.provider_id
            AND pa.weekday=CAST(strftime('%w',existing.preferred_date) AS INTEGER)
            AND pa.is_active=1
            AND ((existing.clinic_id IS NULL AND (pa.clinic_id IS NULL OR pa.clinic_id=''))
              OR pa.clinic_id=existing.clinic_id)
            AND pa.start_time<=existing.preferred_time
            AND pa.end_time>existing.preferred_time
        ),20)
        >
        (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(NEW.preferred_time,4,2) AS INTEGER))
  ) THEN RAISE(ABORT,'Appointment time overlaps an existing booking') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_service_request_no_overlapping_starts_update
BEFORE UPDATE OF provider_id,clinic_id,preferred_date,preferred_time,status,care_type ON service_requests
WHEN NEW.care_type <> 'diagnostic'
 AND NEW.provider_id IS NOT NULL
 AND NEW.preferred_date IS NOT NULL
 AND NEW.preferred_time IS NOT NULL
 AND NEW.status IN ('pending','accepted','confirmed')
BEGIN
  SELECT CASE WHEN EXISTS (
    SELECT 1
    FROM service_requests existing
    WHERE existing.id IS NOT OLD.id
      AND existing.provider_id=NEW.provider_id
      AND existing.clinic_id IS NEW.clinic_id
      AND existing.preferred_date=NEW.preferred_date
      AND existing.care_type<>'diagnostic'
      AND existing.status IN ('pending','accepted','confirmed')
      AND existing.preferred_time<>NEW.preferred_time
      AND
        (CAST(substr(existing.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(existing.preferred_time,4,2) AS INTEGER))
        <
        (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(NEW.preferred_time,4,2) AS INTEGER))
        + COALESCE((
          SELECT MIN(pa.slot_minutes)
          FROM provider_availability pa
          WHERE pa.provider_id=NEW.provider_id
            AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
            AND pa.is_active=1
            AND ((NEW.clinic_id IS NULL AND (pa.clinic_id IS NULL OR pa.clinic_id=''))
              OR pa.clinic_id=NEW.clinic_id)
            AND pa.start_time<=NEW.preferred_time
            AND pa.end_time>NEW.preferred_time
        ),20)
      AND
        (CAST(substr(existing.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(existing.preferred_time,4,2) AS INTEGER))
        + COALESCE((
          SELECT MIN(pa.slot_minutes)
          FROM provider_availability pa
          WHERE pa.provider_id=existing.provider_id
            AND pa.weekday=CAST(strftime('%w',existing.preferred_date) AS INTEGER)
            AND pa.is_active=1
            AND ((existing.clinic_id IS NULL AND (pa.clinic_id IS NULL OR pa.clinic_id=''))
              OR pa.clinic_id=existing.clinic_id)
            AND pa.start_time<=existing.preferred_time
            AND pa.end_time>existing.preferred_time
        ),20)
        >
        (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
          + CAST(substr(NEW.preferred_time,4,2) AS INTEGER))
  ) THEN RAISE(ABORT,'Appointment time overlaps an existing booking') END;
END;
