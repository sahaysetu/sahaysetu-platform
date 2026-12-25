-- 0057: Independent branch schedules for Centre Visit and Home Collection.
-- Additive only. Preserve the existing branch-wide schedule as a compatibility snapshot.
ALTER TABLE diagnostic_centre_branches ADD COLUMN centre_visit_operating_days TEXT;
ALTER TABLE diagnostic_centre_branches ADD COLUMN centre_visit_opening_time TEXT;
ALTER TABLE diagnostic_centre_branches ADD COLUMN centre_visit_closing_time TEXT;
ALTER TABLE diagnostic_centre_branches ADD COLUMN home_collection_operating_days TEXT;
ALTER TABLE diagnostic_centre_branches ADD COLUMN home_collection_opening_time TEXT;
ALTER TABLE diagnostic_centre_branches ADD COLUMN home_collection_closing_time TEXT;

-- Existing branches retain their current schedule for every fulfilment method
-- they already support; administrators can subsequently separate the hours.
UPDATE diagnostic_centre_branches
SET centre_visit_operating_days = CASE WHEN supports_centre_visit=1 THEN operating_days ELSE NULL END,
    centre_visit_opening_time = CASE WHEN supports_centre_visit=1 THEN opening_time ELSE NULL END,
    centre_visit_closing_time = CASE WHEN supports_centre_visit=1 THEN closing_time ELSE NULL END,
    home_collection_operating_days = CASE WHEN supports_home_collection=1 THEN operating_days ELSE NULL END,
    home_collection_opening_time = CASE WHEN supports_home_collection=1 THEN opening_time ELSE NULL END,
    home_collection_closing_time = CASE WHEN supports_home_collection=1 THEN closing_time ELSE NULL END;
