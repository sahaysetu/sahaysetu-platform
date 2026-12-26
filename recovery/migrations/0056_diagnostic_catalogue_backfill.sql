-- 0056: Prepare the legacy diagnostic test catalogue for the generic centre platform.
-- Recovered/verified source: live Preview D1 legacy catalogue and offer rows.
-- Additive and rerunnable. This file is source-only until separately approved.
-- New offers remain draft, pending and inactive: no patient-facing cutover occurs here.
-- Existing generic offers (including their prices/discounts) are never updated.
-- Inactive packages and pending/inactive centres are deliberately excluded.

-- The live catalogue has 37 canonical tests. TC-001 and TC-035 already have
-- generic definitions linked through existing offers; the other 35 receive
-- deterministic definitions under the existing Pathology department. The
-- legacy sub-discipline is retained in modality for grouping/search context.
INSERT OR IGNORE INTO diagnostic_service_definitions (
  id, service_code, department_id, display_name, description, modality,
  definition_version, is_active
)
SELECT
  'DCS-LEGACY-' || c.id,
  'LEGACY-' || c.id,
  'diag-dept-pathology',
  c.test_name,
  CASE
    WHEN CAST(substr(c.id, 4) AS INTEGER) BETWEEN 1 AND 10 THEN 'Haematology investigation migrated from the canonical diagnostic catalogue.'
    WHEN CAST(substr(c.id, 4) AS INTEGER) BETWEEN 11 AND 29 THEN 'Biochemistry investigation migrated from the canonical diagnostic catalogue.'
    WHEN CAST(substr(c.id, 4) AS INTEGER) BETWEEN 30 AND 32 THEN 'Pathology investigation migrated from the canonical diagnostic catalogue.'
    ELSE 'Microbiology investigation migrated from the canonical diagnostic catalogue.'
  END,
  CASE
    WHEN CAST(substr(c.id, 4) AS INTEGER) BETWEEN 1 AND 10 THEN 'Haematology'
    WHEN CAST(substr(c.id, 4) AS INTEGER) BETWEEN 11 AND 29 THEN 'Biochemistry'
    WHEN CAST(substr(c.id, 4) AS INTEGER) BETWEEN 30 AND 32 THEN 'Pathology'
    ELSE 'Microbiology'
  END,
  1,
  1
FROM diagnostic_test_catalogue c
WHERE c.is_active = 1
  AND NOT EXISTS (
    SELECT 1
    FROM diagnostic_centre_services s
    JOIN lab_tests linked_test ON linked_test.id = s.legacy_lab_test_id
    WHERE linked_test.catalogue_id = c.id
  )
  AND NOT EXISTS (
    SELECT 1
    FROM diagnostic_service_definitions existing_definition
    WHERE existing_definition.service_code = 'LEGACY-' || c.id
  );

-- Create one generic offer for each still-unmapped active test at a verified,
-- active laboratory. Four centres currently qualify (37 tests each): 148
-- source offers, of which four already have generic links, leaving 144 inserts.
-- Assign a branch only when the centre has exactly one verified active branch.
-- Apollo and Lupin currently have no branch; their offers remain provider-level.
-- NULL legacy prices remain NULL (price on request), never zero.
-- Existing generic prices/discounts intentionally remain untouched.
INSERT OR IGNORE INTO diagnostic_centre_services (
  id, provider_id, branch_id, service_definition_id, price_paise,
  discount_percent, offer_valid_until, supports_centre_visit,
  supports_home_collection, publication_status, verification_status,
  is_active, legacy_lab_test_id, offer_revision
)
SELECT
  'DCSO-LEGACY-' || t.id,
  t.lab_id,
  CASE
    WHEN (
      SELECT COUNT(*)
      FROM diagnostic_centre_branches b
      WHERE b.provider_id = t.lab_id
        AND b.verification_status = 'verified'
        AND b.is_active = 1
    ) = 1 THEN (
      SELECT b.id
      FROM diagnostic_centre_branches b
      WHERE b.provider_id = t.lab_id
        AND b.verification_status = 'verified'
        AND b.is_active = 1
      LIMIT 1
    )
    ELSE NULL
  END,
  COALESCE(
    existing_mapping.service_definition_id,
    legacy_definition.id
  ),
  t.price_paise,
  t.discount_percent,
  t.offer_valid_until,
  1,
  t.home_collection,
  'draft',
  'pending',
  0,
  t.id,
  1
FROM lab_tests t
JOIN providers p
  ON p.id = t.lab_id
 AND p.provider_type = 'laboratory'
 AND p.verification_status = 'verified'
 AND p.is_active = 1
JOIN diagnostic_test_catalogue c
  ON c.id = t.catalogue_id
 AND c.is_active = 1
LEFT JOIN (
  SELECT linked_test.catalogue_id, MIN(s.service_definition_id) AS service_definition_id
  FROM diagnostic_centre_services s
  JOIN lab_tests linked_test ON linked_test.id = s.legacy_lab_test_id
  WHERE linked_test.catalogue_id IS NOT NULL
  GROUP BY linked_test.catalogue_id
) existing_mapping
  ON existing_mapping.catalogue_id = c.id
LEFT JOIN diagnostic_service_definitions legacy_definition
  ON legacy_definition.service_code = 'LEGACY-' || c.id
WHERE t.is_active = 1
  AND COALESCE(existing_mapping.service_definition_id, legacy_definition.id) IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM diagnostic_centre_services existing_offer
    WHERE existing_offer.legacy_lab_test_id = t.id
  );
