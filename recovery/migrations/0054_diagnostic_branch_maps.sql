-- 0054: Store optional Google Maps branch location and coordinates.
-- Coordinates are extracted from a supplied Google Maps URL without paid geocoding.
ALTER TABLE diagnostic_centre_branches ADD COLUMN google_maps_url TEXT;
ALTER TABLE diagnostic_centre_branches ADD COLUMN latitude REAL;
ALTER TABLE diagnostic_centre_branches ADD COLUMN longitude REAL;
