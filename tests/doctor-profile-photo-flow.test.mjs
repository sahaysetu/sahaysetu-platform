import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');

test('Doctor profile photo has one delegated event owner and opens the native picker directly', async () => {
  const page = await read('../public/doctor-dashboard.html');
  const source = await read('../public/doctor-dashboard.js');
  assert.match(page, /doctor-dashboard\.js\?v=admin-picker-diagnostics-20261231-2/);
  const renderStart = source.indexOf('function renderDoctorProfilePhoto(');
  const cropStart = source.indexOf('async function saveDoctorProfilePhoto(', renderStart);
  const render = source.slice(renderStart, cropStart);
  assert.doesNotMatch(render, /addEventListener\(['"]click['"]/);
  assert.match(source, /document\.addEventListener\('click',[\s\S]{0,500}data-doctor-profile-photo-upload/);
  assert.match(source, /picker\.accept='image\/\*'/);
  assert.doesNotMatch(source, /picker\.addEventListener\('input',onSelected\)/);
  assert.match(source, /picker\.addEventListener\('change',onChange,\{once:true\}\)/);
  assert.match(source, /picker\.click\(\)/);
  assert.match(page, /profile-photo-upload\.js\?v=photo-crop-v6/);
  assert.match(source, /window\.SahaysetuProfilePhoto\.crop\(file\)/);
  assert.match(source, /\/api\/v1\/account\/provider\/profile-photo/);
  assert.match(source, /await loadOperationalData\(\)/);
});

test('Doctor photo upload remains scoped to the authenticated Doctor profile API', async () => {
  const worker = await read('../src/worker.js');
  const route = worker.slice(worker.indexOf('/api/v1/account/provider/profile-photo'), worker.indexOf('/api/v1/account/profile', worker.indexOf('/api/v1/account/provider/profile-photo')));
  assert.match(route, /user\.role!=="doctor"/);
  assert.match(route, /provider_type='doctor'/);
  assert.match(route, /UPDATE providers SET profile_photo_data=/);
});
