-- 0055: Branch-level operating hours and optional branch details.
-- Availability belongs to a Diagnostic Centre branch, not to a service offer.
ALTER TABLE diagnostic_centre_branches ADD COLUMN operating_days TEXT;
ALTER TABLE diagnostic_centre_branches ADD COLUMN opening_time TEXT;
ALTER TABLE diagnostic_centre_branches ADD COLUMN closing_time TEXT;
ALTER TABLE diagnostic_centre_branches ADD COLUMN capacity INTEGER;
