import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const snapshot = readFileSync(new URL('../recovery/preview-d1-schema-snapshot.sql', import.meta.url), 'utf8');
const foundationMigration = readFileSync(new URL('../recovery/migrations/0050_diagnostic_centre_catalogue_foundation.sql', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../recovery/migrations/0056_diagnostic_catalogue_backfill.sql', import.meta.url), 'utf8');

const testNames = [
  'Complete Blood Count (CBC)', 'Haemoglobin (Hb)', 'ESR', 'Peripheral Blood Smear',
  'Platelet Count', 'Reticulocyte Count', 'Blood Group & Rh Typing', 'PT/INR',
  'APTT', 'Absolute Eosinophil Count', 'Fasting Blood Glucose',
  'Post-Prandial Blood Glucose', 'Random Blood Glucose', 'HbA1c', 'Lipid Profile',
  'Liver Function Test (LFT)', 'Kidney Function Test (KFT)', 'Serum Creatinine',
  'Blood Urea', 'Serum Uric Acid', 'Electrolytes (Na/K/Cl)', 'Calcium',
  'Phosphorus', 'Amylase', 'Lipase', 'Thyroid Profile (T3/T4/TSH)', 'TSH',
  'Vitamin D (25-OH)', 'Vitamin B12', 'Urine Routine & Microscopy',
  'Stool Routine & Microscopy', 'Urine Pregnancy Test', 'Urine Culture & Sensitivity',
  'Blood Culture & Sensitivity', 'Sputum AFB Smear', 'Gram Stain',
  'Culture & Sensitivity (specimen-specific)'
];

function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys=ON');
  db.exec(snapshot);
  db.exec(foundationMigration);

  const centres = [
    { id: 'LAB-APOLLO', prefix: '05', name: 'APOLLO DIAGNOSTICS', active: 1, verified: 'verified' },
    { id: 'LAB-LUPIN', prefix: '04', name: 'LUPIN DIAGNOSTICS', active: 1, verified: 'verified' },
    { id: 'LAB-MLJAIN', prefix: '01', name: 'ML JAIN DIAGNOSTICS', active: 1, verified: 'verified' },
    { id: 'LAB-ORGAN', prefix: '02', name: 'ORGAN DIAGNOSTICS', active: 1, verified: 'verified' },
    { id: 'LAB-LALDIGHI', prefix: '03', name: 'LALDIGHI MEDICAL CENTRE', active: 0, verified: 'pending' }
  ];
  const addProvider = db.prepare("INSERT INTO providers(id,provider_type,name,locality,verification_status,is_active) VALUES(?,'laboratory',?,'Kolkata',?,?)");
  for (const centre of centres) addProvider.run(centre.id, centre.name, centre.verified, centre.active);

  const addCatalogue = db.prepare('INSERT INTO diagnostic_test_catalogue(id,test_name,normalized_name,is_active) VALUES(?,?,?,1)');
  for (let i = 0; i < testNames.length; i++) {
    const id = 'TC-' + String(i + 1).padStart(3, '0');
    addCatalogue.run(id, testNames[i], testNames[i].toLowerCase());
  }

  const addTest = db.prepare('INSERT INTO lab_tests(id,lab_id,test_name,description,price_paise,home_collection,is_active,catalogue_id,discount_percent) VALUES(?,?,?,?,?,?,1,?,?)');
  for (const centre of centres) {
    for (let i = 0; i < testNames.length; i++) {
      const number = String(i + 1).padStart(3, '0');
      const id = 'LT-' + centre.prefix + '-' + number;
      let price = null;
      let discount = 30;
      let homeCollection = 0;
      let description = i < 10 ? 'Haematology; price to be confirmed by laboratory'
        : i < 29 ? 'Biochemistry; price to be confirmed by laboratory'
        : i < 32 ? 'Pathology; price to be confirmed by laboratory'
        : 'Microbiology; price to be confirmed by laboratory';
      if (centre.id === 'LAB-APOLLO' && i === 0) { price = 45000; discount = 10; homeCollection = 1; }
      if (centre.id === 'LAB-APOLLO' && i === 8) { price = 25000; discount = 20; homeCollection = 1; }
      if (centre.id === 'LAB-MLJAIN' && i === 0) price = 50000;
      if (centre.id === 'LAB-ORGAN' && i === 0) { price = 50000; homeCollection = 1; }
      if (centre.id === 'LAB-ORGAN' && i === 8) { price = 20000; discount = 20; }
      addTest.run(id, centre.id, testNames[i], description, price, homeCollection, 'TC-' + number, discount);
    }
  }

  db.prepare("INSERT INTO diagnostic_service_definitions(id,service_code,department_id,display_name,modality,is_active) VALUES('DCS-CBC','BLOOD-TEST','diag-dept-pathology','Complete blood count (CBC)','Blood Test',1),('DCS-SPUTUM','SPUTUM-TEST','diag-dept-pathology','Sputum for AFB','Microscopy/Microbiology',1),('DCS-XRAY','DIGITAL-XRAY','diag-dept-radiology','Chest X ray PA View','X ray',1)").run();

  db.prepare("INSERT INTO diagnostic_centre_branches(id,provider_id,branch_code,name,address_line,locality,verification_status,is_active) VALUES('BR-MLJAIN','LAB-MLJAIN','MAIN','ML Jain Main','Address','Kolkata','verified',1),('BR-ORGAN','LAB-ORGAN','MAIN','Organ Main','Address','Kolkata','verified',1)").run();

  const addOffer = db.prepare("INSERT INTO diagnostic_centre_services(id,provider_id,branch_id,service_definition_id,price_paise,discount_percent,supports_centre_visit,supports_home_collection,publication_status,verification_status,is_active,legacy_lab_test_id) VALUES(?,?,?,?,?,?,1,1,'published','verified',1,?)");
  addOffer.run('OLD-ML-CBC', 'LAB-MLJAIN', 'BR-MLJAIN', 'DCS-CBC', 35000, 10, 'LT-01-001');
  addOffer.run('OLD-ML-SPUTUM', 'LAB-MLJAIN', 'BR-MLJAIN', 'DCS-SPUTUM', 80000, 20, 'LT-01-035');
  addOffer.run('OLD-OR-CBC', 'LAB-ORGAN', 'BR-ORGAN', 'DCS-CBC', 30000, 5, 'LT-02-001');
  addOffer.run('OLD-OR-SPUTUM', 'LAB-ORGAN', 'BR-ORGAN', 'DCS-SPUTUM', 60000, 10, 'LT-02-035');
  addOffer.run('OLD-ML-XRAY', 'LAB-MLJAIN', 'BR-MLJAIN', 'DCS-XRAY', 35000, 20, null);
  addOffer.run('OLD-OR-XRAY', 'LAB-ORGAN', 'BR-ORGAN', 'DCS-XRAY', 40000, 15, null);

  const addPackage = db.prepare("INSERT INTO lab_packages(id,lab_id,package_name,price_paise,discount_percent,is_active) VALUES(?,?,?,0,30,0)");
  for (let i = 1; i <= 30; i++) addPackage.run('PK-' + i, centres[(i - 1) % centres.length].id, 'Inactive package ' + i);

  return db;
}

test('catalogue backfill adds 35 definitions and exactly 144 verified-centre offers', () => {
  const db = fixture();
  try {
    db.exec(migration);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM diagnostic_service_definitions').get().n, 38);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM diagnostic_centre_services WHERE legacy_lab_test_id IS NOT NULL').get().n, 148);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM diagnostic_centre_services WHERE id LIKE 'DCSO-LEGACY-%'").get().n, 144);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM diagnostic_centre_services WHERE id LIKE 'DCSO-LEGACY-%' AND price_paise IS NULL").get().n, 141);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM diagnostic_centre_services WHERE id LIKE 'DCSO-LEGACY-%' AND price_paise IS NOT NULL").get().n, 3);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM diagnostic_centre_services WHERE id LIKE 'DCSO-LEGACY-%' AND price_paise=0").get().n, 0);
    const copiedApolloCbc = db.prepare("SELECT price_paise,discount_percent,supports_home_collection FROM diagnostic_centre_services WHERE legacy_lab_test_id='LT-05-001'").get();
    assert.deepEqual([copiedApolloCbc.price_paise,copiedApolloCbc.discount_percent,copiedApolloCbc.supports_home_collection],[45000,10,1]);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM diagnostic_centre_services WHERE id LIKE 'DCSO-LEGACY-%' AND supports_home_collection=1").get().n, 2);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM diagnostic_centre_services WHERE id LIKE 'DCSO-LEGACY-%' AND publication_status='draft' AND verification_status='pending' AND is_active=0").get().n, 144);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM diagnostic_centre_services s JOIN providers p ON p.id=s.provider_id WHERE p.id='LAB-LALDIGHI'").get().n, 0);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM diagnostic_service_definitions WHERE service_code LIKE 'LEGACY-TC-%'").get().n, 35);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM lab_packages WHERE is_active=0').get().n, 30);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM diagnostic_centre_services WHERE provider_id='LAB-MLJAIN' AND id LIKE 'DCSO-LEGACY-%' AND branch_id='BR-MLJAIN'").get().n, 35);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM diagnostic_centre_services WHERE provider_id='LAB-ORGAN' AND id LIKE 'DCSO-LEGACY-%' AND branch_id='BR-ORGAN'").get().n, 35);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM diagnostic_centre_services WHERE provider_id IN ('LAB-APOLLO','LAB-LUPIN') AND id LIKE 'DCSO-LEGACY-%' AND branch_id IS NULL").get().n, 74);
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
  } finally {
    db.close();
  }
});

test('catalogue backfill preserves existing generic prices, discounts and inactive packages', () => {
  const db = fixture();
  try {
    db.exec(migration);
    const rows = db.prepare("SELECT id,price_paise,discount_percent FROM diagnostic_centre_services WHERE id IN ('OLD-ML-CBC','OLD-ML-SPUTUM','OLD-OR-CBC','OLD-OR-SPUTUM','OLD-ML-XRAY','OLD-OR-XRAY') ORDER BY id").all().map(row => [row.id,row.price_paise,row.discount_percent]);
    assert.deepEqual(rows, [
      ['OLD-ML-CBC',35000,10],
      ['OLD-ML-SPUTUM',80000,20],
      ['OLD-ML-XRAY',35000,20],
      ['OLD-OR-CBC',30000,5],
      ['OLD-OR-SPUTUM',60000,10],
      ['OLD-OR-XRAY',40000,15]
    ]);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM lab_packages WHERE is_active=0').get().n, 30);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM lab_packages WHERE is_active=1").get().n, 0);
  } finally {
    db.close();
  }
});

test('catalogue backfill is idempotent when rerun', () => {
  const db = fixture();
  try {
    db.exec(migration);
    const before = {
      definitions: db.prepare('SELECT COUNT(*) AS n FROM diagnostic_service_definitions').get().n,
      offers: db.prepare('SELECT COUNT(*) AS n FROM diagnostic_centre_services').get().n,
      linked: db.prepare('SELECT COUNT(*) AS n FROM diagnostic_centre_services WHERE legacy_lab_test_id IS NOT NULL').get().n
    };
    db.exec(migration);
    db.exec(migration);
    assert.deepEqual({
      definitions: db.prepare('SELECT COUNT(*) AS n FROM diagnostic_service_definitions').get().n,
      offers: db.prepare('SELECT COUNT(*) AS n FROM diagnostic_centre_services').get().n,
      linked: db.prepare('SELECT COUNT(*) AS n FROM diagnostic_centre_services WHERE legacy_lab_test_id IS NOT NULL').get().n
    }, before);
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
  } finally {
    db.close();
  }
});
