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
 #doctorOperations[hidden]{display:none!important;visibility:hidden!important}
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
 .dw-panel .doctor-empty-state{padding:18px;border:1px dashed #cbd9e2;border-radius:12px;background:#f8fafc}.dw-panel .doctor-empty-state b{color:#23495b}.dw-panel .doctor-appointment-card{background:#f8fafc;border:1px solid #e1e9ef;border-radius:12px;padding:16px;overflow-wrap:anywhere}
 .dw-panel .doctor-appointment-card p{font-size:12px;line-height:1.55;color:#536a79}
 .dw-panel .doctor-appointment-card .status{display:inline-block;padding:4px 9px;border-radius:99px;background:#e8f3f1;color:#087d74;font-size:11px;font-weight:750}
 .dw-toolbar{display:flex;gap:10px;align-items:center;margin:0 0 14px}.dw-toolbar input{max-width:440px!important}
 #doctorProviderApplication{padding:14px 16px!important;background:#f8fbfc;border:1px solid #e2eaef;border-radius:12px;padding:18px;margin-bottom:15px}
 #doctorProviderApplication .doctor-section-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
 #doctorProviderApplication .muted{margin:8px 0;font-size:12px;line-height:1.5}#doctorProviderApplication .doctor-section-badge{padding:6px 10px;border-radius:30px;background:#eef3f6;color:#617785;font-size:10px;font-weight:750;white-space:nowrap}
 #providerStatus{font-size:13px;line-height:1.6;color:#365365}
 #providerApplyForm{max-width:none!important;margin:12px 0 0!important;padding:18px!important;border:1px solid #e1e9ef!important;border-radius:12px!important;background:#fff!important}
 #providerApplyForm label{display:block!important;margin:0!important;color:#40596a;font-size:12px;font-weight:700}
 #providerApplyForm input,#providerApplyForm textarea{width:100%;min-height:43px;margin-top:6px;padding:10px 12px;border:1px solid #d5e0e7;border-radius:9px;font:inherit}
 #doctorWorkspaceRefreshStatus{font-size:11px;color:#82919b;margin-top:12px}
 #doctorAvailabilityPanel .dca-card{border-color:#e1e9ef;border-radius:12px;box-shadow:none}
 /* Availability must occupy the full workspace column; prevent legacy form/card sizing from collapsing it. */
 #doctorWorkspaceShell .dw-main,#doctorWorkspaceShell #dwWorkspaceContent,#doctorWorkspaceShell #doctorWorkspaceRoot,#doctorWorkspaceShell #doctorOperations{width:100%!important;max-width:none!important;min-width:0!important}
 #doctorWorkspaceShell #dwWorkspaceContent{display:block!important;width:100%!important;max-width:1180px!important;min-width:0!important}
 #doctorWorkspaceShell #dwWorkspaceContent>.dw-panel[data-dw-section="availability"]{display:block!important;float:none!important;clear:both!important;position:relative!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important;flex:1 1 100%!important;grid-column:1/-1!important;justify-self:stretch!important;align-self:stretch!important}
 #doctorWorkspaceShell .dw-panel[data-dw-section="availability"],#doctorWorkspaceShell #doctorAvailabilityPanel{display:block!important;float:none!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important;flex:1 1 100%!important;grid-column:1/-1!important;justify-self:stretch!important}
 #doctorWorkspaceShell #doctorAvailabilityPanel .dca-card,#doctorWorkspaceShell #doctorAvailabilityPanel form,#doctorWorkspaceShell #doctorAvailabilityPanel .dca-grid,#doctorWorkspaceShell #doctorAvailabilityPanel #dcaSavedSessions,#doctorWorkspaceShell #doctorAvailabilityPanel #dcaExceptionsList{width:100%;max-width:none;min-width:0}
 #doctorWorkspaceShell #doctorAvailabilityPanel .dca-card{display:block;box-sizing:border-box}
 #doctorWorkspaceShell #doctorAvailabilityPanel .dca-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 @media(max-width:760px){#doctorWorkspaceShell #doctorAvailabilityPanel .dca-grid{grid-template-columns:minmax(0,1fr)}}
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
 `;document.head.appendChild(style);
 function buildWorkspace(ops){
  const existing=$('#doctorWorkspaceShell');
  if(existing){const content=existing.querySelector('#dwWorkspaceContent');const root=$('#doctorWorkspaceRoot');if(content&&root&&!content.contains(root))content.append(root);return;}
  const shell=document.createElement('div');shell.id='doctorWorkspaceShell';
  const nav=[['overview','Overview'],['appointments','Appointments'],['availability','Availability'],['profile','Professional profile'],['account','Account & security']];
  shell.innerHTML='<aside class="dw-sidebar"><div class="dw-brand"><img src="/sahaysetu-logo.png" alt=""><span>SAHAYSETU<small>DOCTOR PORTAL</small></span></div>'+nav.map(([id,label])=>'<button type="button" class="dw-nav" data-dw-tab="'+id+'"><span>'+label+'</span></button>').join('')+'<button type="button" class="dw-nav" id="doctorWorkspaceLogout" aria-label="Sign out of Doctor workspace">↪ <span>Sign out</span></button><div class="dw-sidefoot">Secure clinical workspace<br>Booking decisions by Admin</div></aside><main class="dw-main"><header class="dw-top"><div><span class="dw-tag">CLINICAL OPERATIONS</span><h1>Doctor workspace</h1><p id="doctorWelcome">Your clinical workspace</p><p id="doctorAccountStatus" role="status" aria-live="polite"></p></div><div id="dwHeaderActions"></div></header><div id="dwWorkspaceContent"></div></main>';
  document.body.append(shell);const content=shell.querySelector('#dwWorkspaceContent');const root=$('#doctorWorkspaceRoot');if(root)content.append(root);
  const head=ops.querySelector('.doctor-workspace-header');if(head){const refresh=head.querySelector('#refreshDoctorWorkspace');if(refresh)shell.querySelector('#dwHeaderActions').append(refresh);}
  const sections=[
   ['profile','#doctorProviderApplication'],
   ['appointments','#doctorAppointmentsList'],
   ['availability','#doctorAvailabilityPanel'],
   ['account','#doctorSecurityPanel']
  ];
  for(const [key,selector] of sections){
   const target=ops.querySelector(selector);if(!target)continue;
   const node=key==='appointments'?(target.closest('section')||target):target;
   if(node.dataset.dwSection)continue;
   const panel=document.createElement('section');panel.className='dw-panel';panel.dataset.dwSection=key;
   node.parentNode.insertBefore(panel,node);panel.append(node);
  }
  const appointmentPanel=content.querySelector('[data-dw-section="appointments"]');
  if(appointmentPanel){
   const video=ops.querySelector('#doctorTelemedicinePanel');
   const records=ops.querySelector('#doctorEncounterPanel');
   if(video)appointmentPanel.append(video);
   if(records)appointmentPanel.append(records);
  }
  const metrics=ops.querySelector('.doctor-workspace-metrics');
  if(metrics){const overview=document.createElement('section');overview.className='dw-panel';overview.dataset.dwSection='overview';overview.innerHTML='<h2>Today at a glance</h2><p>Review assigned requests and confirmed consultations. Booking decisions remain with SAHAYSETU Admin/Staff Admin.</p>';overview.append(metrics);content.insertBefore(overview,content.firstChild);}
  const status=ops.querySelector('#doctorWorkspaceRefreshStatus');if(status)status.style.display='block';
  const selectTab=id=>{
   const allowed=['overview','profile','appointments','availability','account'];
   const activeId=allowed.includes(id)?id:'overview';
   shell.querySelectorAll('[data-dw-tab]').forEach(button=>{const active=button.dataset.dwTab===activeId;button.classList.toggle('active',active);button.setAttribute('aria-current',active?'page':'false');});
   content.querySelectorAll('[data-dw-section]').forEach(panel=>panel.hidden=panel.dataset.dwSection!==activeId);
   if(activeId==='availability')ensureDoctorAvailabilityLoaded();
   const main=shell.querySelector('.dw-main');if(main)main.scrollTop=0;
  };
  function ensureDoctorAvailabilityLoaded(){
   const panel=$('#doctorAvailabilityPanel');
   if(!panel||panel.querySelector('#dcaForm')||panel.dataset.loading==='1')return;
   if(typeof window.loadDoctorClinicWorkspace!=='function'){
    panel.dataset.loadError='1';
    panel.innerHTML='<div class="doctor-empty-state"><b>Availability tools could not start</b><p class="muted">The availability module did not load. Refresh this workspace and try again.</p><button type="button" class="btn light" data-doctor-retry-availability>Retry availability</button></div>';
    return;
   }
   panel.dataset.loading='1';
   window.loadDoctorClinicWorkspace().catch(error=>{
    panel.dataset.loading='0';
    panel.dataset.loadError='1';
    panel.innerHTML='<div class="doctor-empty-state"><b>Availability could not be loaded</b><p class="muted">'+esc(error.message||'Please retry.')+'</p><button type="button" class="btn light" data-doctor-retry-availability>Retry availability</button></div>';
   }).finally(()=>{if(panel.querySelector('#dcaForm')){panel.dataset.loading='0';panel.dataset.loadError='0';}});
  }
  window.doctorWorkspaceSelectTab=selectTab;
  if(!document.documentElement.dataset.doctorWorkspaceNavigationBound){
   document.documentElement.dataset.doctorWorkspaceNavigationBound='1';
   // Capture at document level so navigation still works if other dashboard modules
   // stop propagation or the workspace shell is reattached during login.
   document.addEventListener('click',event=>{
    const target=event.target instanceof Element?event.target:null;
    if(!target)return;
    const nav=target.closest('#doctorWorkspaceShell [data-dw-tab]');
    if(nav){event.preventDefault();window.doctorWorkspaceSelectTab?.(nav.dataset.dwTab);return;}
    const retry=target.closest('#doctorWorkspaceShell [data-doctor-retry-availability]');
    if(retry){event.preventDefault();const panel=$('#doctorAvailabilityPanel');if(panel){panel.dataset.loading='0';panel.dataset.loadError='0';}ensureDoctorAvailabilityLoaded();return;}
    const metric=target.closest('#doctorWorkspaceShell [data-doctor-kpi]');
    if(metric){event.preventDefault();window.doctorWorkspaceSelectTab?.(metric.dataset.doctorKpi==='availability'?'availability':'appointments');}
   },true);
  }
  selectTab('overview');
  const tool=document.createElement('div');tool.className='dw-toolbar';tool.innerHTML='<input type="search" id="dwAppointmentSearch" placeholder="Search customer, booking reference, status…" aria-label="Search appointments">';
  const appointment=content.querySelector('[data-dw-section="appointments"]');
  const appointmentList=appointment?.querySelector('#doctorAppointmentsList');
  if(appointment&&appointmentList){appointment.insertBefore(tool,appointmentList);tool.querySelector('input').addEventListener('input',event=>appointment.querySelectorAll('.doctor-appointment-card, [data-doctor-consultation-card]').forEach(card=>card.hidden=!card.textContent.toLowerCase().includes(event.target.value.toLowerCase())));}
 }
 function renderRequests(requests){
  const host=$('#doctorAppointmentsList');if(!host)return;
  const clinicRequests=(requests||[]).filter(r=>['in_person','audio'].includes(r.care_type));
  if(!clinicRequests.length){host.innerHTML='<div class="doctor-empty-state"><b>No in-clinic or audio appointments</b><p class="muted">Appointments coordinated by SAHAYSETU Admin will appear here.</p></div>';return}
  host.innerHTML='<section class="doctor-clinic-appointments"><h4>In-clinic &amp; audio appointments</h4>'+clinicRequests.map(r=>{
   const demographics=[r.patient_age!=null?'Age: '+r.patient_age+' years':'',r.patient_sex?'Sex: '+String(r.patient_sex).replaceAll('_',' '):''].filter(Boolean).join(' · ');
   const measurements=[r.patient_weight_kg!=null?'Weight: '+r.patient_weight_kg+' kg':'',r.patient_height_cm!=null?'Height: '+r.patient_height_cm+' cm':''].filter(Boolean).join(' · ');
   const address=r.patient_address?'<p><b>Customer address:</b> '+esc(r.patient_address)+'</p>':'';
   const journey=Array.isArray(r.service_journey)&&r.service_journey.length?'<section class="doctor-service-journey"><h5>Appointment Journey</h5><ol class="lab-history">'+r.service_journey.map(e=>'<li><b>'+esc(e.journey_label||e.event_key||'Update')+'</b><small>'+esc(e.created_at||'')+'</small>'+(e.note?'<span>'+esc(e.note)+'</span>':'')+'</li>').join('')+'</ol></section>':'';
   const actions=['accepted','confirmed'].includes(r.status)?'<div class="action-row"><button type="button" class="btn primary small" data-doctor-appointment-done="'+esc(r.reference)+'">Appointment Done</button><button type="button" class="btn light small" data-doctor-service-not-completed="'+esc(r.reference)+'">Service Not Completed</button></div>':'';
   const mode=r.care_type==='audio'?'Audio teleconsultation':'Clinic Consultation';
   const venue=r.care_type==='in_person'?'<p><b>Clinic:</b> '+esc(r.clinic_name||'Clinic details unavailable')+(r.clinic_locality?' · '+esc(r.clinic_locality):'')+'</p>':'';
   return '<article class="doctor-appointment-card"><header><b>'+esc(r.patient_name||'Customer')+'</b><span class="status">'+esc(String(r.status||'pending').replaceAll('_',' '))+'</span></header><p><b>Booking ID:</b> '+esc(r.reference||'')+'</p><p><b>Consultation:</b> '+mode+'</p>'+venue+'<p><b>Appointment:</b> '+esc(r.preferred_date||'Date not set')+' · '+esc(r.preferred_time||'Time not set')+'</p>'+(demographics?'<p><b>Customer:</b> '+esc(demographics)+'</p>':'')+(measurements?'<p><b>Measurements:</b> '+esc(measurements)+'</p>':'')+'<p><b>Mobile:</b> '+(r.status==='confirmed'?esc(r.patient_phone||'Not available'):'Hidden until Admin confirms appointment')+'</p>'+address+'<p><b>Consultation fee:</b> '+(r.appointment_fee_paise_snapshot!=null?'₹'+(Number(r.appointment_fee_paise_snapshot)/100).toFixed(2):'Not published')+'</p><p><b>Payment:</b> '+(r.receipt_number?'Received':'Awaiting Admin confirmation')+'</p><p><b>Reason:</b> '+esc(r.patient_notes||'Not supplied')+'</p>'+journey+actions+'</article>';
  }).join('')+'</section>';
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
  if(!document.documentElement.dataset.doctorExceptionHandler){document.documentElement.dataset.doctorExceptionHandler='1';document.addEventListener('click',async e=>{
   const done=e.target.closest('[data-doctor-appointment-done]');
   if(done){
    const reference=done.dataset.doctorAppointmentDone;done.disabled=true;
    try{const response=await fetch('/api/v1/account/provider/appointment-journey',{method:'POST',headers:{'Content-Type':'application/json',...(sessionStorage.getItem('ss_account_token')?{Authorization:'Bearer '+sessionStorage.getItem('ss_account_token')}:{})},body:JSON.stringify({reference,action:'done'})});const data=await response.json();if(!response.ok)throw Error(data.message||'Update failed');window.sahaysetuDoctorRefresh?.();alert('Appointment Done recorded.');}
    catch(error){done.disabled=false;alert(error.message)}return;
   }
   const action=e.target.closest('[data-doctor-service-not-completed]');if(!action)return;
   const reason=prompt('Please explain why this appointment was not completed. This reason will be sent to Admin.');
   if(!reason||reason.trim().length<5)return;action.disabled=true;
   try{const response=await fetch('/api/v1/account/provider/service-not-completed',{method:'POST',headers:{'Content-Type':'application/json',...(sessionStorage.getItem('ss_account_token')?{Authorization:'Bearer '+sessionStorage.getItem('ss_account_token')}:{})},body:JSON.stringify({reference:action.dataset.doctorServiceNotCompleted,reason:reason.trim()})});const data=await response.json();if(!response.ok)throw Error(data.message||'Update failed');action.textContent='Admin notified';action.disabled=true;}
   catch(error){action.disabled=false;alert(error.message)}
  });}
  window.activateDoctorPortal=function(){
   const root=$('#doctorWorkspaceRoot');if(root)root.hidden=false;
   ops.hidden=false;document.body.classList.add('doctor-dashboard-mode');buildWorkspace(ops);
   const shell=$('#doctorWorkspaceShell');
   if(shell){shell.hidden=false;shell.removeAttribute('aria-hidden');shell.style.cssText+=';display:grid!important;visibility:visible!important;position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;z-index:2147483647!important;';shell.querySelector('.dw-main')?.style.setProperty('overflow','auto','important');}
   renderRequests(window.sahaysetuDoctorData?.requests||[]);
   // Availability is loaded on demand when the Doctor opens that workspace tab.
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
  const map={overview:'overview',profile:'profile',appointments:'appointments',availability:'availability',account:'account',security:'account'};
  const target=map[name]||'overview';
  document.querySelector('#doctorWorkspaceShell [data-dw-tab="'+target+'"]')?.click();
 };
 install();
})();