-- Retire the separate clinic OPD session model.
-- In-clinic capacity now comes only from the doctor's own clinic-specific availability.
-- Published availability snapshots remain authoritative when a booking carries a publication ID.
-- Historical appointments and doctor availability records are not modified.

DROP TRIGGER IF EXISTS trg_service_request_opd_capacity_insert;
DROP TRIGGER IF EXISTS trg_service_request_opd_capacity_update;

CREATE TRIGGER trg_service_request_opd_capacity_insert
BEFORE INSERT ON service_requests
WHEN NEW.care_type <> 'diagnostic'
 AND NEW.provider_id IS NOT NULL AND NEW.preferred_time IS NOT NULL
 AND NEW.status IN ('pending','accepted','confirmed')
BEGIN
 SELECT CASE WHEN (
  SELECT COUNT(*) FROM service_requests sr
  WHERE sr.provider_id=NEW.provider_id AND sr.clinic_id IS NEW.clinic_id
   AND sr.preferred_date=NEW.preferred_date AND sr.preferred_time=NEW.preferred_time
   AND sr.care_type<>'diagnostic' AND sr.status IN ('pending','accepted','confirmed')
 ) >= CASE
  WHEN NEW.availability_publication_id IS NOT NULL THEN COALESCE((
   SELECT MIN(s.slot_capacity) FROM provider_availability_publications p
   JOIN provider_availability_publication_sessions s ON s.publication_id=p.id
   WHERE p.id=NEW.availability_publication_id AND p.provider_id=NEW.provider_id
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
  ELSE COALESCE((
   SELECT MIN(pa.slot_capacity) FROM provider_availability pa
   WHERE pa.provider_id=NEW.provider_id AND pa.clinic_id=NEW.clinic_id AND pa.is_active=1
    AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
    AND pa.start_time<=NEW.preferred_time
    AND pa.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')
    AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)
     -(CAST(substr(pa.start_time,1,2) AS INTEGER)*60+CAST(substr(pa.start_time,4,2) AS INTEGER)))%pa.slot_minutes=0
  ),(
   SELECT MIN(e.slot_capacity) FROM doctor_schedule_exceptions e
   WHERE e.provider_id=NEW.provider_id AND e.clinic_id=NEW.clinic_id
    AND e.exception_date=NEW.preferred_date AND e.exception_type='extra_session'
    AND e.slot_minutes BETWEEN 5 AND 180 AND e.slot_capacity BETWEEN 1 AND 100
    AND e.start_time<=NEW.preferred_time
    AND e.end_time>=time(NEW.preferred_time,'+'||e.slot_minutes||' minutes')
    AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)
     -(CAST(substr(e.start_time,1,2) AS INTEGER)*60+CAST(substr(e.start_time,4,2) AS INTEGER)))%e.slot_minutes=0
  ),0)
 END THEN RAISE(ABORT,'OPD appointment slot capacity reached') END;
END;

CREATE TRIGGER trg_service_request_opd_capacity_update
BEFORE UPDATE OF provider_id,clinic_id,preferred_date,preferred_time,status,care_type,availability_publication_id,availability_revision ON service_requests
WHEN NEW.care_type <> 'diagnostic'
 AND NEW.provider_id IS NOT NULL AND NEW.preferred_time IS NOT NULL
 AND NEW.status IN ('pending','accepted','confirmed')
BEGIN
 SELECT CASE WHEN (
  SELECT COUNT(*) FROM service_requests sr
  WHERE sr.id IS NOT OLD.id AND sr.provider_id=NEW.provider_id
   AND sr.clinic_id IS NEW.clinic_id AND sr.preferred_date=NEW.preferred_date
   AND sr.preferred_time=NEW.preferred_time AND sr.care_type<>'diagnostic'
   AND sr.status IN ('pending','accepted','confirmed')
 ) >= CASE
  WHEN NEW.availability_publication_id IS NOT NULL THEN COALESCE((
   SELECT MIN(s.slot_capacity) FROM provider_availability_publications p
   JOIN provider_availability_publication_sessions s ON s.publication_id=p.id
   WHERE p.id=NEW.availability_publication_id AND p.provider_id=NEW.provider_id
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
  ELSE COALESCE((
   SELECT MIN(pa.slot_capacity) FROM provider_availability pa
   WHERE pa.provider_id=NEW.provider_id AND pa.clinic_id=NEW.clinic_id AND pa.is_active=1
    AND pa.weekday=CAST(strftime('%w',NEW.preferred_date) AS INTEGER)
    AND pa.start_time<=NEW.preferred_time
    AND pa.end_time>=time(NEW.preferred_time,'+'||pa.slot_minutes||' minutes')
    AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)
     -(CAST(substr(pa.start_time,1,2) AS INTEGER)*60+CAST(substr(pa.start_time,4,2) AS INTEGER)))%pa.slot_minutes=0
  ),(
   SELECT MIN(e.slot_capacity) FROM doctor_schedule_exceptions e
   WHERE e.provider_id=NEW.provider_id AND e.clinic_id=NEW.clinic_id
    AND e.exception_date=NEW.preferred_date AND e.exception_type='extra_session'
    AND e.slot_minutes BETWEEN 5 AND 180 AND e.slot_capacity BETWEEN 1 AND 100
    AND e.start_time<=NEW.preferred_time
    AND e.end_time>=time(NEW.preferred_time,'+'||e.slot_minutes||' minutes')
    AND (CAST(substr(NEW.preferred_time,1,2) AS INTEGER)*60+CAST(substr(NEW.preferred_time,4,2) AS INTEGER)
     -(CAST(substr(e.start_time,1,2) AS INTEGER)*60+CAST(substr(e.start_time,4,2) AS INTEGER)))%e.slot_minutes=0
  ),0)
 END THEN RAISE(ABORT,'OPD appointment slot capacity reached') END;
END;

DROP TABLE IF EXISTS clinic_sessions;
