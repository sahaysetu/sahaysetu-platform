-- 0049: Required patient age and sex on diagnostic service requests.
ALTER TABLE service_requests ADD COLUMN patient_age INTEGER CHECK(patient_age IS NULL OR patient_age BETWEEN 0 AND 120);
ALTER TABLE service_requests ADD COLUMN patient_sex TEXT CHECK(patient_sex IS NULL OR patient_sex IN ('female','male','other','prefer_not_to_say'));
