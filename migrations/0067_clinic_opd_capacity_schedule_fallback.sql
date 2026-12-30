-- Keep OPD capacity validation aligned with the shared clinic availability engine.
-- A doctor-specific clinic schedule is sufficient when the clinic has no operating-session
-- rows for that weekday; in that case use the doctor's configured slot capacity.
-- When clinic sessions exist, continue intersecting both schedules and using the lower capacity.
DROP TRIGGER IF EXISTS trg_service_request_opd_capacity_insert;
CREATE TRIGGER trg_service_request_opd_capacity_insert
BEFORE INSERT ON service_requests
WHEN NEW.care_type <> 'diagnostic'
 AND NEW.provider_id IS NOT NULL
 AND NEW.preferred_time IS NOT NULL
 AND NEW.status IN ('pending','accepted','confirmed')
BEGIN
  SELECT CASE WHEN (
    SELECT COUNT(*) FROM service_requests sr
    WHERE sr.provider_id=NEW.provider_id
      AND sr.clinic_id IS NEW.clinic_id
      AND sr.preferred_date=NEW.preferred_date
      AND sr.preferred_time=NEW.preferred_time
      AND sr.care_type<>'diagnostic'
      AND sr.status IN ('pending','accepted','confirmed')
  ) >= CASE
    WHEN NEW.availability_publication_id IS NOT NULL THEN COALESCE((
      SELECT MIN(s.slot_capacity)
      FROM provider_availability_publications p
      JOIN provider_availability_publication_sessions s ON s.publication_id=p.id
      WHERE p.id=NEW.availability_publication_id
        AND p.provider_id=NEW.provider_id
        AND p.revision=NEW.availability_revision
        AND p.consultation_type=CASE WHEN NEW.clinic_id IS NULL THEN 'telemedicine' ELSE 'clinic' END
        AND p.clinic_id IS NEW.clinic_id
        AND (p.effective_from IS NULL OR NEW.preferred_date>=p.effective_from)
        AND (p.effective_to IS NULL OR NEW.preferred_date<=p.effective_to)
        AND s.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
        AND CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)>=s.start_minute
        AND CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)+s.slot_minutes<=s.end_minute
        AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)-s.start_minute)%s.slot_minutes=0
    ),0)
    WHEN NEW.clinic_id IS NULL THEN 1
    WHEN NOT EXISTS (
      SELECT 1 FROM clinic_sessions cs
      WHERE cs.clinic_id=NEW.clinic_id
        AND cs.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
        AND cs.is_active=1
    ) THEN COALESCE((
      SELECT MIN(pa.slot_capacity)
      FROM provider_availability pa
      WHERE pa.provider_id=NEW.provider_id
        AND pa.clinic_id=NEW.clinic_id
        AND pa.is_active=1
        AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
        AND pa.start_time<=NEW.preferred_time
        AND pa.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')
        AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
          +CAST(substr(NEW.preferred_time,4,2) AS INTEGER)
          -(CAST(substr(pa.start_time,1,2) AS INTEGER)*60
          +CAST(substr(pa.start_time,4,2) AS INTEGER)))%pa.slot_minutes=0
    ),0)
    ELSE COALESCE(MIN(
      (SELECT MIN(pa.slot_capacity) FROM provider_availability pa
        WHERE pa.provider_id=NEW.provider_id AND pa.clinic_id=NEW.clinic_id
          AND pa.is_active=1 AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
          AND pa.start_time<=NEW.preferred_time
          AND pa.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')
          AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
            +CAST(substr(NEW.preferred_time,4,2) AS INTEGER)
            -(CAST(substr(pa.start_time,1,2) AS INTEGER)*60
            +CAST(substr(pa.start_time,4,2) AS INTEGER)))%pa.slot_minutes=0
          AND EXISTS (SELECT 1 FROM clinic_sessions cs
            WHERE cs.clinic_id=NEW.clinic_id AND cs.is_active=1
              AND cs.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
              AND cs.start_time<=NEW.preferred_time
              AND cs.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes'))),
      (SELECT MIN(cs.slot_capacity) FROM clinic_sessions cs
        WHERE cs.clinic_id=NEW.clinic_id AND cs.is_active=1
          AND cs.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
          AND cs.start_time<=NEW.preferred_time
          AND EXISTS (SELECT 1 FROM provider_availability pa
            WHERE pa.provider_id=NEW.provider_id AND pa.clinic_id=NEW.clinic_id AND pa.is_active=1
              AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
              AND pa.start_time<=NEW.preferred_time
              AND pa.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')
              AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
                +CAST(substr(NEW.preferred_time,4,2) AS INTEGER)
                -(CAST(substr(pa.start_time,1,2) AS INTEGER)*60
                +CAST(substr(pa.start_time,4,2) AS INTEGER)))%pa.slot_minutes=0
              AND cs.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')))
    ),0)
  END THEN RAISE(ABORT,'OPD appointment slot capacity reached') END;
END;

CREATE TRIGGER trg_service_request_opd_capacity_update
BEFORE UPDATE OF provider_id,clinic_id,preferred_date,preferred_time,status,care_type,availability_publication_id,availability_revision ON service_requests
WHEN NEW.care_type <> 'diagnostic'
 AND NEW.provider_id IS NOT NULL
 AND NEW.preferred_time IS NOT NULL
 AND NEW.status IN ('pending','accepted','confirmed')
BEGIN
  SELECT CASE WHEN (
    SELECT COUNT(*) FROM service_requests sr
    WHERE sr.id IS NOT OLD.id
      AND sr.provider_id=NEW.provider_id
      AND sr.clinic_id IS NEW.clinic_id
      AND sr.preferred_date=NEW.preferred_date
      AND sr.preferred_time=NEW.preferred_time
      AND sr.care_type<>'diagnostic'
      AND sr.status IN ('pending','accepted','confirmed')
  ) >= CASE
    WHEN NEW.availability_publication_id IS NOT NULL THEN COALESCE((
      SELECT MIN(s.slot_capacity)
      FROM provider_availability_publications p
      JOIN provider_availability_publication_sessions s ON s.publication_id=p.id
      WHERE p.id=NEW.availability_publication_id
        AND p.provider_id=NEW.provider_id
        AND p.revision=NEW.availability_revision
        AND p.consultation_type=CASE WHEN NEW.clinic_id IS NULL THEN 'telemedicine' ELSE 'clinic' END
        AND p.clinic_id IS NEW.clinic_id
        AND (p.effective_from IS NULL OR NEW.preferred_date>=p.effective_from)
        AND (p.effective_to IS NULL OR NEW.preferred_date<=p.effective_to)
        AND s.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
        AND CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)>=s.start_minute
        AND CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)+s.slot_minutes<=s.end_minute
        AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)-s.start_minute)%s.slot_minutes=0
    ),0)
    WHEN NEW.clinic_id IS NULL THEN 1
    WHEN NOT EXISTS (
      SELECT 1 FROM clinic_sessions cs
      WHERE cs.clinic_id=NEW.clinic_id
        AND cs.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
        AND cs.is_active=1
    ) THEN COALESCE((
      SELECT MIN(pa.slot_capacity)
      FROM provider_availability pa
      WHERE pa.provider_id=NEW.provider_id
        AND pa.clinic_id=NEW.clinic_id
        AND pa.is_active=1
        AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
        AND pa.start_time<=NEW.preferred_time
        AND pa.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')
        AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
          +CAST(substr(NEW.preferred_time,4,2) AS INTEGER)
          -(CAST(substr(pa.start_time,1,2) AS INTEGER)*60
          +CAST(substr(pa.start_time,4,2) AS INTEGER)))%pa.slot_minutes=0
    ),0)
    ELSE COALESCE(MIN(
      (SELECT MIN(pa.slot_capacity) FROM provider_availability pa
        WHERE pa.provider_id=NEW.provider_id AND pa.clinic_id=NEW.clinic_id
          AND pa.is_active=1 AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
          AND pa.start_time<=NEW.preferred_time
          AND pa.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')
          AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
            +CAST(substr(NEW.preferred_time,4,2) AS INTEGER)
            -(CAST(substr(pa.start_time,1,2) AS INTEGER)*60
            +CAST(substr(pa.start_time,4,2) AS INTEGER)))%pa.slot_minutes=0
          AND EXISTS (SELECT 1 FROM clinic_sessions cs
            WHERE cs.clinic_id=NEW.clinic_id AND cs.is_active=1
              AND cs.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
              AND cs.start_time<=NEW.preferred_time
              AND cs.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes'))),
      (SELECT MIN(cs.slot_capacity) FROM clinic_sessions cs
        WHERE cs.clinic_id=NEW.clinic_id AND cs.is_active=1
          AND cs.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
          AND cs.start_time<=NEW.preferred_time
          AND EXISTS (SELECT 1 FROM provider_availability pa
            WHERE pa.provider_id=NEW.provider_id AND pa.clinic_id=NEW.clinic_id AND pa.is_active=1
              AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
              AND pa.start_time<=NEW.preferred_time
              AND pa.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')
              AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60
                +CAST(substr(NEW.preferred_time,4,2) AS INTEGER)
                -(CAST(substr(pa.start_time,1,2) AS INTEGER)*60
                +CAST(substr(pa.start_time,4,2) AS INTEGER)))%pa.slot_minutes=0
              AND cs.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')))
    ),0)
  END THEN RAISE(ABORT,'OPD appointment slot capacity reached') END;
END;
