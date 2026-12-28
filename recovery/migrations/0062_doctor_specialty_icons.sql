-- 0062: Optional Admin-uploaded specialty artwork, stored as compact data URLs in D1.
-- Each icon is cropped/resized in the browser before upload; no external storage service.
ALTER TABLE doctor_specialties ADD COLUMN icon_data_url TEXT;
