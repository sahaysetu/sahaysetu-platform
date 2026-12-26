/* Doctor workspace usability repair: presentation + refresh resilience.
   API authorization remains server-enforced; doctors cannot confirm/reject requests. */
(()=>{
 const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const style=document.createElement('style');style.textContent=`
 :root{color-scheme:light}
 body.doctor-dashboard-mode{margin:0!important;background:#f4f7fb!important;color:#19384b!important;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif!important}
 body.doctor-dashboard-mode> *:not(#doctorWorkspaceShell){display:none!important}
 #doctorWorkspaceShell{position:fixed!important;inset:0!important;z-index:999999!important;display:grid!important;grid-template-columns:248px minmax(0,1fr)!important;background:#f4f7fb!important;color:#19384b!important;overflow:hidden!important}
 #doctorWorkspaceShell *{box-sizing:border-box}
 .dw-sidebar{background:#12394d!important;color:#fff!important;padding:24px 15px!important;display:flex!important;flex-direction:column!important;gap:7px!important;overflow:auto!important;border-right:1px solid #244d60}
 .dw-brand{display:flex;align-items:center;gap:11px;padding:4px 9px 25px;font-weight:850;letter-spacing:.08em;font-size:14px}.dw-brand img{width:40px;height:40px;object-fit:contain;background:#fff;border-radius:12px;padding:3px}.dw-brand small{display:block;font-size:9px;opacity:.68;letter-spacing:.17em;margin-top:4px}
 .dw-nav{display:flex!important;align-items:center;gap:11px;width:100%;min-height:46px;border:0!important;background:transparent!important;color:#d4e3e9!important;text-align:left;padding:11px 13px!important;border-radius:10px!important;font:600 13px/1.3 inherit!important;cursor:pointer!important;transition:background .16s,color .16s}
 .dw-nav:before{content:"";width:7px;height:7px;border-radius:50%;background:#80a2ad;flex:0 0 7px}.dw-nav.active,.dw-nav:hover{background:#24566a!important;color:#fff!important}.dw-nav.active:before{background:#69d4c2;box-shadow:0 0 0 4px #69d4c226}
 .dw-nav#doctorWorkspaceLogout{margin-top:12px;border-top:1px solid #ffffff24!important;border-radius:0!important;padding-top:19px!important}
 .dw-sidefoot{margin-top:auto;font-size:11px;line-height:1.7;color:#b4cbd3;padding:15px 10px 4px}
 .dw-main{overflow:auto!important;padding:clamp(18px,3vw,38px)!important;min-width:0!important;scrollbar-gutter:stable}
 .dw-top{display:flex;justify-content:space-between;gap:18px;align-items:center;margin:0 auto 22px;max-width:1180px;padding:0 0 18px;border-bottom:1px solid #e1e9ef}
 .dw-top h1{font-size:clamp(25px,3vw,34px);line-height:1.15;letter-spacing:-.035em;margin:5px 0 7px;color:#17384c}.dw-top p{margin:0;color:#718493;font-size:13px}.dw-tag{font-size:10px;font-weight:850;letter-spacing:.19em;color:#0c8b80}
 #dwWorkspaceContent{max-width:1180px;margin:0 auto}
 #doctorWorkspaceRoot{display:block!important;visibility:visible!important;min-height:0!important;padding:0!important;margin:0!important;background:transparent!important}
 #doctorWorkspaceRoot .doctor-intro{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:5px 18px;max-width:none;margin:0 0 18px!important;padding:20px 22px!important;background:#fff!important;border:1px solid #e1e9ef!important;border-radius:15px!important;box-shadow:0 3px 12px #18384b08}
 #doctorWorkspaceRoot .doctor-intro .eyebrow{grid-column:1/-1;margin:0 0 3px;font-size:9px;letter-spacing:.18em;color:#0b8b80;font-weight:850}
 #doctorWorkspaceRoot .doctor-intro h1{margin:0;font-size:22px;letter-spacing:-.025em;color:#18384b}
 #doctorWorkspaceRoot #doctorWelcome{margin:4px 0 0;color:#718392;font-size:13px}
 #doctorWorkspaceRoot #doctorAccountStatus{grid-column:1/-1;margin:5px 0 0;font-size:12px}
 #doctorWorkspaceRoot #doctorSignOut{grid-column:2;grid-row:2/4;align-self:center;min-height:40px;padding:9px 15px;border:1px solid #dbe5eb;border-radius:9px;background:#fff;color:#34566a;font-weight:700}
 #doctorOperations{display:block!important;visibility:visible!important;background:transparent!important;color:inherit!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;width:auto!important;height:auto!important;overflow:visible!important;position:static!important}
 #doctorOperations[hidden]{display:block!important}
 #doctorOperations .doctor-workspace-header,#doctorOperations .doctor-workspace-nav{display:none!important}
 #doctorOperations .doctor-workspace-metrics{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin:0 0 18px!important}
 #doctorOperations .doctor-kpi{display:flex;flex-direction:column;align-items:flex-start;gap:7px;min-height:132px;padding:19px!important;text-align:left!important;background:#fff!important;border:1px solid #e0e8ee!important;border-radius:14px!important;box-shadow:0 3px 12px #18384b08!important;transition:transform .16s,box-shadow .16s}
 #doctorOperations .doctor-kpi:hover{transform:translateY(-2px);box-shadow:0 8px 22px #18384b12!important}
 #doctorOperations .doctor-kpi small{color:#718493;font-size:11px;font-weight:650}
 #doctorOperations .doctor-kpi b{display:block;font-size:30px;line-height:1.1;margin:4px 0;color:#087f78}
 #doctorOperations .doctor-kpi span{font-size:11px;color:#287c77;font-weight:750}
 .dw-panel{background:#fff!important;border:1px solid #e0e8ee!important;border-radius:15px!important;padding:22px!important;margin:0 0 16px!important;box-shadow:0 3px 12px #18384b08!important;min-width:0}
 .dw-panel[hidden]{display:none!important}
 .dw-panel h2{font-size:18px;letter-spacing:-.02em;margin:0 0 14px;color:#1a3b4e}
 .dw-panel h4{font-size:15px;margin:0 0 13px;color:#1a3b4e}
 .dw-panel .eyebrow{font-size:9px;letter-spacing:.18em;color:#0b8b80;font-weight:850;margin:0 0 7px}
 .dw-panel .muted,.dw-panel p.muted{color:#758694;font-size:12px;line-height:1.6}
 .dw-panel .form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
 .dw-panel label{display:block;color:#40596a;font-size:12px;font-weight:700}
 .dw-panel input,.dw-panel select,.dw-panel textarea{width:100%;max-width:100%;min-height:43px;margin-top:6px;padding:10px 12px;border:1px solid #d5e0e7;border-radius:9px;background:#fff;color:#19384b;font:inherit;font-size:14px}
 .dw-panel input:focus,.dw-panel select:focus,.dw-panel textarea:focus{outline:3px solid #0b8b801e;border-color:#0b8b80}
 .dw-panel .wide{grid-column:1/-1}
 .dw-panel .doctor-appointments{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
 .dw-panel .doctor-appointment-card{background:#f8fafc;border:1px solid #e1e9ef;border-radius:12px;padding:16px;overflow-wrap:anywhere}
 .dw-panel .doctor-appointment-card p{font-size:12px;line-height:1.55;color:#536a79}
 .dw-panel .doctor-appointment-card .status{display:inline-block;padding:4px 9px;border-radius:99px;background:#e8f3f1;color:#087d74;font-size:11px;font-weight:750}
 .dw-toolbar{display:flex;gap:10px;align-items:center;margin:0 0 14px}.dw-toolbar input{max-width:440px!important}
 #doctorProviderApplication{background:#f8fbfc;border:1px solid #e2eaef;border-radius:12px;padding:18px;margin-bottom:15px}
 #doctorProviderApplication .doctor-section-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
 #doctorProviderApplication .doctor-section-badge{padding:6px 10px;border-radius:30px;background:#eef3f6;color:#617785;font-size:10px;font-weight:750;white-space:nowrap}
 #providerStatus{font-size:13px;line-height:1.6;color:#365365}
 #providerApplyForm{max-width:none!important;margin:12px 0 0!important;padding:18px!important;border:1px solid #e1e9ef!important;border-radius:12px!important;background:#fff!important}
 #providerApplyForm label{display:block!important;margin:0!important;color:#40596a;font-size:12px;font-weight:700}
 #providerApplyForm input,#providerApplyForm textarea{width:100%;min-height:43px;margin-top:6px;padding:10px 12px;border:1px solid #d5e0e7;border-radius:9px;font:inherit}
 #doctorWorkspaceRefreshStatus{font-size:11px;color:#82919b;margin-top:12px}
 #doctorAvailabilityPanel .dca-card{border-color:#e1e9ef;border-radius:12px;box-shadow:none}
 #doctorTelemedicineRequests,#doctorEncounterForms,#doctorSecurityContent{min-width:0}
 @media(max-width:760px){
  #doctorWorkspaceShell{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto minmax(0,1fr)!important}
  .dw-sidebar{position:relative;display:flex!important;flex-direction:row!important;align-items:center;gap:5px!important;padding:8px 10px!important;overflow-x:auto!important;overflow-y:hidden!important;white-space:nowrap;border-right:0;border-bottom:1px solid #244d60}
  .dw-brand{padding:0 9px 0 2px!important;flex:0 0 auto}.dw-brand img{width:32px;height:32px}.dw-brand span{display:none}
  .dw-nav{width:auto!important;min-height:38px!important;flex:0 0 auto;padding:8px 10px!important;font-size:11px!important}
  .dw-nav:before{display:none}.dw-nav#doctorWorkspaceLogout{margin:0 0 0 auto!important;border:0!important;padding:8px 10px!important}
  .dw-sidefoot{display:none!important}
  .dw-main{padding:15px 12px 26px!important}
  .dw-top{align-items:flex-start;flex-direction:column;margin-bottom:15px;padding-bottom:13px}
  #doctorWorkspaceRoot .doctor-intro{padding:16px!important}
  #doctorOperations .doctor-workspace-metrics{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  #doctorOperations .doctor-kpi{min-height:110px;padding:12px!important}
  #doctorOperations .doctor-kpi b{font-size:25px}
  .dw-panel{padding:16px!important;margin-bottom:12px!important}
 }
 @media(max-width:520px){
  #doctorOperations .doctor-workspace-metrics{grid-template-columns:1fr}
  #doctorOperations .doctor-kpi{min-height:88px}
  #doctorWorkspaceRoot .doctor-intro{grid-template-columns:minmax(0,1fr) auto}
  #doctorWorkspaceRoot .doctor-intro h1{font-size:19px}
  .dw-panel .form-grid{grid-template-columns:1fr}
  .dw-panel .wide{grid-column:auto}
  .dw-panel .doctor-appointments{grid-template-columns:1fr}
  #doctorProviderApplication .doctor-section-heading{flex-direction:column}
  .dw-toolbar{display:block}.dw-toolbar input{max-width:none!important}
 }
 @media(prefers-reduced-motion:reduce){.dw-nav,#doctorOperations .doctor-kpi{transition:none}.dw-nav:hover,#doctorOperations .doctor-kpi:hover{transform:none}}
 
 /* Doctor workspace refinement: presentation only; preserve all existing actions and API contracts. */
 #doctorWorkspaceShell{grid-template-columns:248px minmax(0,1fr)!important;background:#f4f8f7!important}
 .dw-sidebar{padding:22px 14px!important;gap:7px!important}
 .dw-brand{padding:4px 10px 22px!important}
 .dw-nav{min-height:46px!important;border-radius:11px!important;font-size:13px!important}
 .dw-nav.active{box-shadow:inset 3px 0 #69d4c2}
 .dw-main{padding:clamp(16px,3vw,38px)!important}
 .dw-top{max-width:1240px!important;margin:0 auto 20px!important;padding-bottom:16px!important}
 .dw-top h1{font-size:clamp(25px,3vw,34px)!important}
 #dwWorkspaceContent{max-width:1240px!important}
 #doctorWorkspaceRoot .doctor-intro{margin-bottom:14px!important;padding:16px 20px!important;border-radius:14px!important}
 #doctorWorkspaceRoot .doctor-intro .eyebrow{font-size:9px!important}
 #doctorWorkspaceRoot .doctor-intro h1{font-size:20px!important}
 #doctorOperations .doctor-workspace-metrics{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:12px!important;margin-bottom:14px!important}
 #doctorOperations .doctor-kpi{min-height:116px!important;padding:17px!important;border-radius:14px!important}
 #doctorOperations .doctor-kpi small{font-size:11px!important}
 #doctorOperations .doctor-kpi b{font-size:29px!important}
 .dw-panel{padding:20px!important;border-radius:15px!important;margin-bottom:14px!important}
 .dw-panel h2{font-size:19px!important;margin-bottom:12px!important}
 .dw-overview-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;margin-bottom:16px}
 .dw-overview-heading h2{margin:0 0 6px!important}
 .dw-overview-heading p:not(.eyebrow){margin:0;color:#718493;font-size:12px;line-height:1.55}
 .dw-overview-heading .eyebrow{margin:0 0 6px}
 .dw-secure-pill{flex:0 0 auto;padding:7px 10px;border-radius:30px;background:#eef8f5;color:#14796f;font-size:10px;font-weight:750}
 .dw-quick-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 .dw-quick-actions button{display:grid;gap:5px;min-width:0;padding:14px;text-align:left;border:1px solid #e0e9e6;border-radius:12px;background:#fbfdfc;color:#244b56;font:inherit;cursor:pointer}
 .dw-quick-actions button:hover{border-color:#9ccfc4;background:#f3faf8}
 .dw-quick-actions b{font-size:12px}
 .dw-quick-actions small{font-size:10px;line-height:1.45;color:#718493}
 #doctorAppointmentsList{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important}
 #doctorAppointmentsList .doctor-appointment-card{padding:15px!important;border-radius:12px!important;background:#fbfdfc!important}
 #doctorAppointmentsList .doctor-appointment-card> b{font-size:14px;color:#1a3b4e}
 #doctorAppointmentsList .doctor-appointment-card p{margin:7px 0;font-size:11px;line-height:1.5}
 #doctorAppointmentsList .doctor-appointment-card .status{background:#eaf5f2!important;color:#16796f!important;font-weight:750}
 .dw-toolbar input{min-height:44px!important;border-radius:10px!important}
 #doctorAvailabilityPanel .dca-card{padding:16px!important;border-radius:12px!important}
 #doctorAvailabilityPanel .dca-button{min-height:44px!important}
 #doctorTelemedicineRequests,#doctorEncounterForms,#doctorSecurityContent{display:grid;gap:10px}
 #doctorTelemedicineRequests>* ,#doctorEncounterForms>*{margin:0!important;border-radius:12px!important}
 @media(max-width:760px){
  #doctorWorkspaceShell{display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)!important}
  #doctorWorkspaceShell .dw-main{grid-row:1;grid-column:1;padding:14px 12px calc(84px + env(safe-area-inset-bottom))!important}
  #doctorWorkspaceShell .dw-sidebar{position:fixed!important;left:0!important;right:0!important;bottom:0!important;top:auto!important;z-index:20!important;display:flex!important;flex-direction:row!important;align-items:center!important;gap:4px!important;height:auto!important;min-height:64px;padding:7px 8px calc(7px + env(safe-area-inset-bottom))!important;overflow-x:auto!important;overflow-y:hidden!important;border-top:1px solid #dce8e5!important;border-bottom:0!important;background:#fff!important;box-shadow:0 -5px 20px #173d5010!important;white-space:nowrap!important}
  #doctorWorkspaceShell .dw-brand,#doctorWorkspaceShell .dw-sidefoot{display:none!important}
  #doctorWorkspaceShell .dw-nav{display:grid!important;flex:1 0 auto!important;justify-items:center!important;align-content:center!important;gap:3px!important;min-width:64px!important;min-height:48px!important;padding:6px 7px!important;border:0!important;border-radius:10px!important;background:transparent!important;color:#526c78!important;text-align:center!important;font-size:9px!important;white-space:normal!important}
  #doctorWorkspaceShell .dw-nav:before{display:none!important}
  #doctorWorkspaceShell .dw-nav.active{background:#eaf5f2!important;color:#11796f!important;box-shadow:none!important}
  #doctorWorkspaceShell .dw-nav#doctorWorkspaceLogout{margin:0!important;border:0!important;padding:6px 7px!important}
  .dw-top{align-items:flex-start!important;flex-direction:row!important;gap:10px!important;margin-bottom:14px!important}
  .dw-top h1{font-size:23px!important}
  .dw-top p{font-size:11px!important;line-height:1.4}
  #dwHeaderActions .btn{min-height:38px;padding:8px 10px;font-size:10px}
  #doctorWorkspaceRoot .doctor-intro{grid-template-columns:minmax(0,1fr) auto!important;padding:13px!important}
  #doctorWorkspaceRoot .doctor-intro h1{font-size:18px!important}
  #doctorWorkspaceRoot #doctorWelcome{font-size:11px!important}
  #doctorWorkspaceRoot #doctorSignOut{min-height:36px;padding:7px 10px;font-size:10px}
  #doctorOperations .doctor-workspace-metrics{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}
  #doctorOperations .doctor-kpi{min-height:94px!important;padding:12px!important;gap:5px!important}
  #doctorOperations .doctor-kpi b{font-size:25px!important}
  #doctorOperations .doctor-kpi span{font-size:10px!important}
  .dw-panel{padding:14px!important;margin-bottom:10px!important}
  .dw-panel h2{font-size:17px!important}
  .dw-overview-heading{display:block}
  .dw-secure-pill{display:inline-flex;margin-top:10px}
  .dw-quick-actions{grid-template-columns:1fr 1fr;gap:8px}
  .dw-quick-actions button{padding:11px;min-height:78px}
  .dw-quick-actions b{font-size:11px}
  .dw-quick-actions small{font-size:9px}
  #doctorAppointmentsList{grid-template-columns:1fr!important}
  .dw-toolbar{display:block!important}
  .dw-toolbar input{width:100%!important;max-width:none!important;min-height:44px!important}
  #doctorProviderApplication{padding:13px!important}
  #doctorProviderApplication .doctor-section-heading{flex-direction:row!important;align-items:center!important}
 }
 @media(max-width:380px){
  #doctorOperations .doctor-workspace-metrics{grid-template-columns:1fr 1fr!important}
  .dw-quick-actions{grid-template-columns:1fr}
  #doctorWorkspaceShell .dw-nav{min-width:58px!important;font-size:8px!important}
 }
 @media(prefers-reduced-motion:reduce){.dw-quick-actions button{transition:none}}
 `;document.head.appendChild(style);
 function buildWorkspace(ops){
  const existing=$('#doctorWorkspaceShell');
  if(existing){const content=existing.querySelector('#dwWorkspaceContent');const root=$('#doctorWorkspaceRoot');if(content&&root&&!content.contains(root))content.append(root);return;}
  const shell=document.createElement('div');shell.id='doctorWorkspaceShell';
  const nav=[['overview','Overview'],['profile','Profile & verification'],['appointments','Appointments'],['availability','Availability'],['video','Video consultations'],['notes','Clinical notes'],['security','Safety & security']];
  shell.innerHTML='<aside class="dw-sidebar"><div class="dw-brand"><img src="/sahaysetu-logo.png" alt=""><span>SAHAYSETU<small>DOCTOR PORTAL</small></span></div>'+nav.map(([id,label])=>'<button type="button" class="dw-nav" data-dw-tab="'+id+'"><span>'+label+'</span></button>').join('')+'<button type="button" class="dw-nav" id="doctorWorkspaceLogout" aria-label="Sign out of Doctor workspace">↪ <span>Sign out</span></button><div class="dw-sidefoot">Secure clinical workspace<br>Booking decisions by Admin</div></aside><main class="dw-main"><header class="dw-top"><div><span class="dw-tag">CLINICAL OPERATIONS</span><h1>Doctor workspace</h1><p>Appointments, availability, consultations and clinical records</p></div><div id="dwHeaderActions"></div></header><div id="dwWorkspaceContent"></div></main>';
  document.body.append(shell);const content=shell.querySelector('#dwWorkspaceContent');const root=$('#doctorWorkspaceRoot');if(root)content.append(root);
  const head=ops.querySelector('.doctor-workspace-header');if(head){const refresh=head.querySelector('#refreshDoctorWorkspace');if(refresh)shell.querySelector('#dwHeaderActions').append(refresh);}
  const sections=[
   ['profile','#doctorProviderApplication'],
   ['appointments','#doctorAppointmentsList'],
   ['availability','#doctorAvailabilityPanel'],
   ['video','#doctorTelemedicinePanel'],
   ['notes','#doctorEncounterPanel'],
   ['security','#doctorSecurityPanel']
  ];
  for(const [key,selector] of sections){
   const target=ops.querySelector(selector);if(!target)continue;
   const node=key==='appointments'?(target.closest('section')||target):target;
   if(node.dataset.dwSection)continue;
   const panel=document.createElement('section');panel.className='dw-panel';panel.dataset.dwSection=key;
   node.parentNode.insertBefore(panel,node);panel.append(node);
  }
  const metrics=ops.querySelector('.doctor-workspace-metrics');
  if(metrics){const overview=document.createElement('section');overview.className='dw-panel';overview.dataset.dwSection='overview';overview.innerHTML='<div class="dw-overview-heading"><div><p class="eyebrow">YOUR DAY</p><h2>Today at a glance</h2><p>Review your workload, manage availability and document confirmed consultations. Appointment decisions remain with SAHAYSETU Admin/Staff Admin.</p></div><span class="dw-secure-pill">Secure Doctor workspace</span></div><div class="dw-quick-actions"><button type="button" data-dw-tab="appointments"><b>Appointments</b><small>Review requests and patient details →</small></button><button type="button" data-dw-tab="availability"><b>Manage availability</b><small>Weekly sessions, clinics and fees →</small></button><button type="button" data-dw-tab="video"><b>Video consultations</b><small>Open confirmed consultations →</small></button><button type="button" data-dw-tab="notes"><b>Clinical records</b><small>Notes and documentation →</small></button></div>';overview.append(metrics);content.insertBefore(overview,content.firstChild);}
  const status=ops.querySelector('#doctorWorkspaceRefreshStatus');if(status)status.style.display='block';
  const selectTab=id=>{
   shell.querySelectorAll('[data-dw-tab]').forEach(button=>button.classList.toggle('active',button.dataset.dwTab===id));
   content.querySelectorAll('[data-dw-section]').forEach(panel=>panel.hidden=panel.dataset.dwSection!==id);
  };
  shell.querySelectorAll('[data-dw-tab]').forEach(button=>button.addEventListener('click',()=>selectTab(button.dataset.dwTab)));
  selectTab('overview');
  const tool=document.createElement('div');tool.className='dw-toolbar';tool.innerHTML='<input type="search" id="dwAppointmentSearch" placeholder="Search patient, booking reference, status…" aria-label="Search appointments">';
  const appointment=content.querySelector('[data-dw-section="appointments"]');
  const appointmentList=appointment?.querySelector('#doctorAppointmentsList');
  if(appointment&&appointmentList){appointment.insertBefore(tool,appointmentList);tool.querySelector('input').addEventListener('input',event=>appointmentList.querySelectorAll('.doctor-appointment-card').forEach(card=>card.hidden=!card.textContent.toLowerCase().includes(event.target.value.toLowerCase())));}
 }
 function renderRequests(requests){
  const host=$('#doctorAppointmentsList');if(!host)return;
  if(!requests.length){host.innerHTML='<p class="muted">No appointments currently assigned to this doctor profile. Pending provider verification or profile linking may limit access.</p>';return}
  host.innerHTML=requests.map(r=>'<article class="doctor-appointment-card"><b>'+esc(r.patient_name||'Patient')+'</b><p><span class="status">'+esc(String(r.status||'pending').replaceAll('_',' '))+'</span> · '+esc(r.reference||'')+'</p><p><b>Appointment:</b> '+esc(r.preferred_date||'Date not set')+' '+esc(r.preferred_time||'')+'</p><p><b>Type:</b> '+esc(String(r.care_type||'').replaceAll('_',' '))+'</p><p><b>Reason:</b> '+esc(r.patient_notes||'Not supplied')+'</p><p><b>Contact:</b> '+(r.status==='confirmed'?'Use the consent and acknowledgement-gated contact controls in the consultation card.':'Hidden until Admin confirms appointment and required acknowledgement is complete.')+'</p><small>Booking decision is Admin/Staff Admin only. Doctor view is read-only for request status.</small></article>').join('');
 }
 function captureDrafts(ops){
  return [...ops.querySelectorAll('form')].filter(form=>form.id!=='dcaForm').map(form=>{
   const key=form.id||form.dataset.consultationRef||form.dataset.encounterRef||form.dataset.scheduleDraft||'';
   if(!key)return null;
   const fields=[...form.elements].filter(el=>el.name).map((el,i)=>({name:el.name,type:el.type,index:i,value:el.type==='checkbox'||el.type==='radio'?el.checked:el.value}));
   return {key,fields,visible:form.closest('[data-consultation-editor]')?.hidden===false};
  }).filter(Boolean);
 }
 function restoreDrafts(ops,drafts){
  drafts.forEach(d=>{
   if(d.key==='dcaForm')return; // Published availability is reloaded from the server; stale drafts must never overwrite it.
   const form=[...ops.querySelectorAll('form')].find(f=>(f.id||f.dataset.consultationRef||f.dataset.encounterRef||f.dataset.scheduleDraft||'')===d.key);
   if(!form)return;
   d.fields.forEach(saved=>{
    const candidate=form.elements[saved.index];const el=candidate&&candidate.name===saved.name&&candidate.type===saved.type?candidate:[...form.elements].filter(x=>x.name===saved.name&&x.type===saved.type)[0];
    if(!el)return;
    if(el.type==='checkbox'||el.type==='radio')el.checked=saved.value;else el.value=saved.value;
   });
   const editor=form.closest('[data-consultation-editor]');if(editor&&d.visible)editor.hidden=false;
  });
 }
 function install(){
  const ops=$('#doctorOperations');if(!ops)return;
  if(!$('#doctorAppointmentsList')){
   const h=document.createElement('section');
   h.innerHTML='<h4>Appointment requests & patient details</h4><div id="doctorAppointmentsList" class="doctor-appointments"></div><p class="doctor-workspace-refresh-status" id="doctorWorkspaceRefreshStatus" role="status" aria-live="polite">Workspace ready.</p>';
   ops.insertBefore(h,ops.querySelector('.doctor-workspace-metrics'));
  }
  window.renderDoctorRequests=renderRequests;
  window.activateDoctorPortal=function(){
   const root=$('#doctorWorkspaceRoot');if(root)root.hidden=false;
   ops.hidden=false;document.body.classList.add('doctor-dashboard-mode');buildWorkspace(ops);
   const shell=$('#doctorWorkspaceShell');
   if(shell){shell.hidden=false;shell.removeAttribute('aria-hidden');shell.style.cssText+=';display:grid!important;visibility:visible!important;position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;z-index:2147483647!important;';shell.querySelector('.dw-main')?.style.setProperty('overflow','auto','important');}
   renderRequests(window.sahaysetuDoctorData?.requests||[]);
   const clinicPanel=$('#doctorAvailabilityPanel');
   if(clinicPanel&&typeof window.loadDoctorClinicWorkspace==='function'&&!clinicPanel.querySelector('#dcaForm')){
    window.loadDoctorClinicWorkspace().catch(error=>{const message=$('#dcaMessage');if(message){message.textContent='Clinic availability could not be loaded: '+error.message;message.className='dca-message error';}else{clinicPanel.textContent='Clinic availability could not be loaded: '+error.message;}});
   }
  };
  window.deactivateDoctorPortal=function(){
   document.body.classList.remove('doctor-dashboard-mode');
   const shell=$('#doctorWorkspaceShell');const currentOps=$('#doctorOperations');
   if(currentOps&&shell?.contains(currentOps)){const host=$('#doctorWorkspaceRoot');if(host)host.append(currentOps);currentOps.hidden=false;}
   shell?.remove();
  };
  shellLogout();
  function shellLogout(){document.addEventListener('click',e=>{if(e.target.closest('#doctorWorkspaceLogout'))window.doctorSignOut?.();},{once:false});}
 }
 window.doctorWorkspaceSection=function(name){
  const map={overview:'overview',profile:'profile',appointments:'appointments',availability:'availability',video:'video',notes:'notes',security:'security'};
  const target=map[name]||'overview';
  document.querySelector('#doctorWorkspaceShell [data-dw-tab="'+target+'"]')?.click();
 };
})();