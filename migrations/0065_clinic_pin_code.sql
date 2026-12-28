-- Store Indian PIN codes for the legacy Doctor clinic directory.
-- Existing clinic rows remain intact; Admin fills PIN codes when editing them.
ALTER TABLE clinics ADD COLUMN pincode TEXT;
