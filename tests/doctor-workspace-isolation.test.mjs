import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const readDoctorModule = async name => {
  if (name === 'doctor-clinic-workspace.js') return read('../public/doctor-clinic-workspace.js');
  const bundle = await read('../public/doctor-dashboard.js');
  const marker = '/* ===== Integrated Doctor Dashboard module: public/' + name + ' ===== */';
  const start = bundle.indexOf(marker);
  assert.ok(start >= 0, 'integrated module exists: ' + name);
  const next = bundle.indexOf('/* ===== Integrated Doctor Dashboard module: ', start + marker.length);
  return bundle.slice(start, next < 0 ? bundle.length : next);
};

test('retired Doctor browser endpoints are not exposed and workspace modules stay off the patient homepage', async () => {
  const html = await read('../public/index.html');
  const worker = await read('../src/worker.js');
  for (const asset of [
    '/doctor-dashboard-bootstrap.js',
    '/doctor-workspace.js',
    '/doctor-clinic-workspace.js',
    '/telemedicine.js'
  ]) {
    assert.equal(html.includes('<script src="' + asset), false, asset + ' must not be loaded by the patient homepage');
  }
  for (const endpoint of ['/doctor-dashboard-bootstrap.js', '/telemedicine.js']) {
    assert.equal(worker.includes('p==="' + endpoint + '"'), false, endpoint + ' must not have a dedicated Worker route');
    assert.equal(worker.includes("p==='" + endpoint + "'"), false, endpoint + ' must not have a dedicated Worker route');
  }
  assert.match(html, /<script[^>]+src=["']\/app\.js/);
});

test('Doctor profile photo uses one delegated click path and a native mobile picker, cropper and authenticated save API', async () => {
  const doctor = await read('../public/doctor-dashboard.js');
  const html = await read('../public/doctor-dashboard.html');
  assert.match(doctor, /cropper\.crop\(file,message/);
  assert.ok(doctor.includes("picker.type='file';picker.accept='image/*'"));
  assert.ok(!doctor.includes("picker.addEventListener('input',onSelected)"));
  assert.ok(doctor.includes('picker.click()'));
  assert.ok(doctor.includes("picker.addEventListener('change',onChange,{once:true})"));
  assert.ok(doctor.includes("Photo received ("));
  assert.ok(doctor.includes('cropper.crop(file,message=>{status.textContent=message;})'));
  assert.ok(doctor.includes('/api/v1/account/provider/profile-photo'));
  assert.equal(doctor.includes('Choose profile photo'),false,'The redundant custom source dialog must stay removed');
  assert.ok(html.includes('profile-photo-upload.js?v=photo-crop-v4'),'Doctor page must load the shared crop editor');
});
test('Doctor photo endpoint resolves linked ID or matching account email without relaxing Doctor authorization', async () => {
  const worker = await read('../src/worker.js');
  assert.ok(worker.includes("WHERE provider_type='doctor' AND (user_id=? OR lower(email)=lower(?)) ORDER BY CASE WHEN user_id=? THEN 0 ELSE 1 END LIMIT 1"));
  assert.ok(worker.includes('if(user.role!=="doctor")return json({ok:false,message:"Doctor accounts only."},403)'));
});

test('Admin provider directory retains Doctor photo upload, removal and saved-photo preview', async () => {
  const admin = await read('../public/admin-centre.js');
  const html = await read('../public/admin.html');
  assert.match(html, /profile-photo-upload\.js/);
  assert.match(admin, /data-doctor-photo-edit/);
  assert.match(admin, /data-doctor-photo-remove/);
  assert.match(admin, /SahaysetuProfilePhoto\.crop\(file\)/);
  assert.match(admin, /\/api\/v1\/admin\/providers\/profile/);
  assert.match(admin, /admin-doctor-photo-current/);
});

test('Doctor discovery contains only one clinic filter panel and keeps the direct-search layout compact', async () => {
  const html = await read('../public/index.html');
  const css = await read('../public/styles.css');
  assert.equal((html.match(/id="doctorClinicFilters"/g)||[]).length,1);
  assert.equal((html.match(/id="doctorSearchFilters"/g)||[]).length,1);
  assert.match(css, /#care \.doctor-direct-panel \.doctor-search-section\{grid-template-columns:1fr;gap:12px;padding:0;margin:0 0 20px/);
});


test('Doctor workspace shell overrides the retired shared grid and restores a visible content header', async () => {
  const workspace = await read('../public/doctor-dashboard.js');
  assert.ok(workspace.includes('body.doctor-dashboard-mode #doctorWorkspaceShell #doctorOperations{display:block!important;grid-template-columns:none!important'));
  assert.ok(workspace.includes('#doctorWorkspaceShell .dw-top{display:flex!important;visibility:visible!important;opacity:1!important'));
  assert.ok(workspace.includes('#doctorWorkspaceShell #dwWorkspaceContent>.dw-panel[data-dw-section="overview"]{display:block!important;visibility:visible!important'));
});

test('Doctor workspace hidden sections override full-width display rules', async () => {
  const workspace = await read('../public/doctor-dashboard.js');
  assert.match(workspace, /#doctorWorkspaceShell #dwWorkspaceContent>\.dw-panel\[data-dw-section\]\[hidden\]\{display:none!important;visibility:hidden!important\}/);
  assert.match(workspace, /panel=>panel\.hidden=panel\.dataset\.dwSection!==active/);
});

test('Doctor workspace section panels are reparented as full-width direct children', async () => {
  const workspace = await read('../public/doctor-dashboard.js');
  assert.match(workspace, /node\.parentNode\.insertBefore\(panel,node\);panel\.append\(node\);\s*content\.append\(panel\)/);
  assert.match(workspace, /#dwWorkspaceContent>\.dw-panel\[data-dw-section\]\{display:block!important;position:relative!important;float:none!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important;flex:none!important;grid-column:1\/-1!important/);
  const html = await read('../public/doctor-dashboard.html');
  assert.match(html, /doctor-dashboard\.js\?v=admin-picker-diagnostics-20261231-2/);
});

test('Doctor workspace keeps its header compact and profile photo editor full width in landscape', async () => {
  const workspace = await read('../public/doctor-dashboard.js');
  assert.match(workspace, /\.dw-top\{display:flex!important;flex:0 0 auto!important/);
  assert.match(workspace, /min-height:0!important;height:auto!important;max-height:none!important/);
  assert.match(workspace, /#doctorProviderApplication\{display:block!important;box-sizing:border-box!important;width:100%!important;max-width:none!important/);
  assert.match(workspace, /#doctorWorkspaceShell \.doctor-profile-photo-editor\{display:grid!important;grid-template-columns:112px minmax\(0,1fr\)!important/);
  assert.match(workspace, /#doctorWorkspaceShell \.doctor-profile-photo-copy\{grid-column:2!important;grid-row:1!important;display:block!important/);
});

test('Doctor profile photo upload uses one bounded shared cropper and existing authenticated photo API', async () => {
  const html = await read('../public/doctor-dashboard.html');
  const bootstrap = await read('../public/doctor-dashboard.js');
  const doctor = bootstrap;
  assert.match(html, /id="doctorProfilePhotoControl"/);
  assert.match(html, /src="\/doctor-dashboard\.js/);
  assert.equal((html.match(/<script[^>]+src=["']\/doctor-dashboard\.js/g)||[]).length,1);
  assert.match(bootstrap, /cropper\.crop\(file,message/);
  assert.match(bootstrap, /\/api\/v1\/account\/provider\/profile-photo/);
  assert.match(bootstrap, /profile_photo_data\|\|provider\?\.profile_photo_url/);
  assert.match(bootstrap, /const picker=document\.createElement\('input'\);[\s\S]*?picker\.hidden=true/);
  assert.doesNotMatch(bootstrap, /picker\.addEventListener\('input',onSelected\)/);
  assert.match(bootstrap, /picker\.addEventListener\('change',onChange,\{once:true\}\)/);
  assert.match(bootstrap, /picker\.addEventListener\('cancel'/);
  assert.match(bootstrap, /const profilePhotoData=await cropper\.crop\(file,message/);
  
  assert.match(bootstrap, /const onChange=async\(\)=>\{[\s\S]*?cropper\.crop\(file,message/);
  assert.match(bootstrap, /await loadOperationalData\(\)/);
  const cropper = await read('../public/profile-photo-upload.js');
  assert.match(cropper, /createImageBitmap\(file\)/);
  assert.match(cropper, /bitmapTimer=setTimeout/);
  assert.match(cropper, /Image bitmap decoding timed out/);
  assert.doesNotMatch(doctor, /async function cropDoctorWorkspacePhoto/);
  assert.match(cropper, /reader\.readAsDataURL\(file\)/);
  assert.match(cropper, /blob\.size<=40000/);
  assert.match(cropper, /const modalHost=document\.querySelector\('#doctorWorkspaceShell'\)\|\|document\.body/);
});

test('the canonical Doctor dashboard loads the shared availability engine before its integrated controller', async () => {
  const html = await read('../public/doctor-dashboard.html');
  const bundle = await read('../public/doctor-dashboard.js');
  assert.equal((html.match(/<script[^>]+src=/g)||[]).length,5,'Doctor page loads feedback utility, shared photo cropper, availability engine and integrated dashboard controller');
  assert.ok(html.indexOf('src="/doctor-clinic-workspace.js')<html.indexOf('src="/doctor-dashboard.js'), 'availability engine must load before dashboard controller');
  assert.ok(html.includes('src="/doctor-dashboard.js?v=admin-picker-diagnostics-20261231-2"'));
  for (const marker of ['doctor-api.js','doctor-workspace.js','telemedicine.js','doctor-dashboard-bootstrap.js']) {
    assert.ok(bundle.includes('Integrated Doctor Dashboard module: public/'+marker), marker+' must be integrated into the bundle');
  }
  assert.equal(bundle.includes('Integrated Doctor Dashboard module: public/doctor-clinic-workspace.js'), false);
  const clinic = await read('../public/doctor-clinic-workspace.js');
  assert.ok(clinic.includes('window.loadDoctorClinicWorkspace=async function'));
  assert.ok(bundle.indexOf('public/doctor-api.js')<bundle.indexOf('public/doctor-workspace.js'));
  assert.ok(bundle.indexOf('public/doctor-workspace.js')<bundle.indexOf('public/doctor-dashboard-bootstrap.js'));
});

test('Doctor sign-in still routes to the canonical dashboard and the Worker serves it explicitly', async () => {
  const app = await read('../public/app.js');
  const worker = await read('../src/worker.js');
  assert.match(app, /identity\?\.role\s*===\s*['"]doctor['"][\s\S]{0,120}location\.replace\(['"]\/doctor-dashboard\.html['"]\)/);
  assert.match(worker, /p===["']\/doctor-dashboard(?:\.html)?["']/);
});

test('Doctor modules use one shared authenticated API client', async () => {
  const api = await readDoctorModule('doctor-api.js');
  const bootstrap = await readDoctorModule('doctor-dashboard-bootstrap.js');
  const clinic = await readDoctorModule('doctor-clinic-workspace.js');
  const telemedicine = await readDoctorModule('telemedicine.js');
  assert.match(api, /window\.DoctorAPI=Object\.freeze/);
  assert.match(api, /ss_account_token/);
  assert.match(api, /doctor-api-unauthorized/);
  assert.match(bootstrap, /cropper\.crop\(file,message/);
  assert.match(clinic, /window\.DoctorAPI\.request/);
  assert.match(telemedicine, /window\.DoctorAPI\.post/);
  assert.match(telemedicine, /window\.DoctorAPI\.get/);
  assert.doesNotMatch(clinic, /fetch\(path/);
  assert.doesNotMatch(telemedicine, /fetch\(path/);
});


test('Doctor workspace controller installs its shell and navigation before login activation', async () => {
  const workspace = await readDoctorModule('doctor-workspace.js');
  assert.ok(workspace.includes('window.activateDoctorPortal=function'));
  assert.ok(workspace.includes('window.doctorWorkspaceSelectTab=selectTab'));
  assert.ok(workspace.includes('install();') && workspace.includes('})();'));
});


test('Doctor API reports response content type and a bounded preview for non-JSON success responses', async () => {
  const api = await readDoctorModule('doctor-api.js');
  assert.match(api, /const raw=await response\.text\(\)/);
  assert.match(api, /content-type/);
  assert.match(api, /slice\(0,180\)/);
  assert.doesNotMatch(api, /response\.json\(\)/);
});


test('Doctor dashboard no longer offers self-service provider applications', async () => {
  const html = await read('../public/doctor-dashboard.html');
  const bootstrap = await readDoctorModule('doctor-dashboard-bootstrap.js');
  assert.doesNotMatch(html, /providerApplyForm|Submit provider application|Complete your professional application/);
  assert.doesNotMatch(bootstrap, /providerApplyForm|\/api\/v1\/account\/applications/);
  assert.match(html, /Your professional details and account are managed by SAHAYSETU Admin/);
  assert.match(bootstrap, /Awaiting Admin verification and publication/);
});


test('Doctor availability editor fills the workspace width responsively', async () => {
  const workspace = await read('../public/doctor-dashboard.js');
  assert.match(workspace, /#doctorWorkspaceShell #doctorAvailabilityPanel\{width:100%!important;max-width:none!important;min-width:0!important\}/);
  assert.match(workspace, /#doctorWorkspaceShell #dwWorkspaceContent>\.dw-panel\[data-dw-section\]\[hidden\]\{display:none!important;visibility:hidden!important\}/);
  assert.match(workspace, /#doctorWorkspaceShell #doctorAvailabilityPanel \.dca-card\{display:block;box-sizing:border-box\}/);
  assert.match(workspace, /@media\(max-width:760px\)\{#doctorWorkspaceShell #doctorAvailabilityPanel \.dca-grid\{grid-template-columns:minmax\(0,1fr\)\}\}/);
});


test('Doctor availability outer panel stretches across landscape workspace', async () => {
  const workspace = await read('../public/doctor-dashboard.js');
  assert.match(workspace, /#doctorWorkspaceShell #dwWorkspaceContent>\.dw-panel\[data-dw-section="availability"\][^}]*width:100%!important/);
  assert.match(workspace, /grid-column:1\/ -1!important|grid-column:1\/-1!important/);
  assert.match(workspace, /flex:1 1 100%!important/);
});


test('Doctor availability keeps weekly defaults and adds multi-date calendar overrides', async () => {
  const clinic = await read('../public/doctor-clinic-workspace.js');
  assert.match(clinic, /Weekly availability/);
  assert.match(clinic, /Calendar · date-specific availability/);
  assert.match(clinic, /data-calendar-date/);
  assert.match(clinic, /dcaAddRange/);
  assert.match(clinic, /selectedDates\.size/);
  assert.match(clinic, /Applying availability to '\+dates\.length/);
  assert.match(clinic, /exceptionDate:date/);
  assert.match(clinic, /weekly default slot duration and capacity/);
  assert.match(clinic, /90 days or fewer/);
});


test('Doctor date-specific extra sessions accept independent slot, capacity and fee overrides', async () => {
  const clinic = await read('../public/doctor-clinic-workspace.js');
  const worker = await read('../src/worker.js');
  const engine = await read('../src/clinic-availability.js');
  assert.match(clinic, /name="slotMinutes"/);
  assert.match(clinic, /name="slotCapacity"/);
  assert.match(clinic, /name="consultationFee"/);
  assert.match(clinic, /name="followupFee"/);
  assert.match(worker, /slot_minutes,slot_capacity,consultation_fee_paise,followup_fee_paise/);
  assert.match(worker, /slotMinutes,slotCapacity,consultationFeePaise,followupFeePaise/);
  assert.match(engine, /extra\.slot_minutes/);
  assert.match(engine, /extra\.slot_capacity/);
});

test('Doctor workspace separates seven owned navigation destinations', async () => {
  const workspace = await read('../public/doctor-dashboard.js');
  const bootstrap = await read('../public/doctor-dashboard.js');
  assert.match(workspace, /const nav=\[\['overview','Overview'\],\['appointments','Appointments'\],\['availability','Availability'\],\['video','Video appointments'\],\['profile','Professional profile'\],\['account','Account & security'\]\]/);
  assert.match(workspace, /\['video','#doctorTelemedicinePanel'\]/);
  assert.doesNotMatch(workspace, /\['clinical-notes','#doctorEncounterPanel'\]/);
  assert.match(workspace, /const allowed=\['overview','appointments','availability','video','profile','account'\]/);
  assert.doesNotMatch(workspace, /appointmentPanel\.append\(video\)/);
  assert.doesNotMatch(workspace, /appointmentPanel\.append\(records\)/);
  assert.match(workspace, /appointmentPanelNode\.querySelectorAll\('\.doctor-appointment-card, \[data-doctor-consultation-card\]'\)/);
  assert.match(workspace, /\['in_person','audio'\]/);
  assert.match(bootstrap, /\['in_person','audio'\]/);
});

test('Doctor-facing consultation labels use Customer terminology without changing API field names', async () => {
  const workspace = await read('../public/doctor-dashboard.js');
  const telemedicine = await read('../public/doctor-dashboard.js');
  assert.match(workspace, /Customer address/);
  assert.match(telemedicine, /Customer WhatsApp/);
  assert.match(telemedicine, /Customer age/);
  assert.match(telemedicine, /patient_age/);
});

test('In-clinic clinical notes are opened and saved independently from each confirmed appointment card', async () => {
  const workspace = await read('../public/doctor-dashboard.js');
  const html = await read('../public/doctor-dashboard.html');
  assert.match(workspace, /data-doctor-clinical-note-toggle/);
  assert.match(workspace, /class="doctor-clinical-note-form" data-encounter-ref=/);
  assert.match(workspace, /name="summary" required/);
  assert.match(workspace, /name="advice"/);
  assert.match(workspace, /name="followUp"/);
  assert.match(workspace, /window\.DoctorAPI\.post\('\/api\/v1\/account\/encounter'/);
  assert.match(workspace, /data-encounter-ref/);
  assert.doesNotMatch(html, /id="doctorEncounterPanel"/);
  assert.doesNotMatch(workspace, /\['clinical-notes','Clinical notes'\]/);
});
