-- Store coordinates resolved from provider-supplied Google Maps URLs.
-- Existing map links remain intact; coordinates are populated when providers next save their location.
ALTER TABLE clinics ADD COLUMN latitude REAL;
ALTER TABLE clinics ADD COLUMN longitude REAL;
