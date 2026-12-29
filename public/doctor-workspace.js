(()=>{'use strict';
const $=selector=>document.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const css=[
':root{color-scheme:light}',
'body.doctor-dashboard-mode{margin:0!important;background:#f4f7fb!important;color:#19384b!important;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif!important}',
'body.doctor-dashboard-mode> *:not(#doctorWorkspaceShell){display:none!important}',
'#doctorWorkspaceShell{position:fixed!important;inset:0!important;z-index:999999!important;display:grid!important;grid-template-columns:248px minmax(0,1fr)!important;background:#f4f7fb!important;color:#19384b!important;overflow:hidden!important}',
'#doctorWorkspaceShell *{box-sizing:border-box}',
'.dw-sidebar{background:#12394d!important;color:#fff!important;padding:22px 14px!important;display:flex!important;flex-direction:column!important;gap:7px!important;overflow:auto!important;border-right:1px solid #244d60}',
'.dw-brand{display:flex;align-items:center;gap:11px;padding:4px 9px 24px;font-weight:850;letter-spacing:.08em;font-size:14px}.dw-brand img{width:40px;height:40px;object-fit:contain;background:#fff;border-radius:12px;padding:3px}.dw-brand small{display:block;font-size:9px;opacity:.68;letter-spacing:.17em;margin-top:4px}',
'.dw-nav{display:flex!important;align-items:center;gap:11px;width:100%;min-height:45px;border:0!important;background:transparent!important;color:#d4e3e9!important;text-align:left;padding:11px 13px!important;border-radius:10px!important;font:600 13px/1.3 inherit!important;cursor:pointer!important}',
'.dw-nav:before{content:"";width:7px;height:7px;border-radius:50%;background:#80a2ad;flex:0 0 7px}.dw-nav.active,.dw-nav:hover{background:#24566a!important;color:#fff!important}.dw-nav.active:before{background:#69d4c2;box-shadow:0 0 0 4px #69d4c226}',
'.dw-nav#doctorWorkspaceLogout{margin-top:12px;border-top:1px solid #ffffff24!important;border-radius:0!important;padding-top:18px!important}.dw-sidefoot{margin-top:auto;font-size:11px;line-height:1.7;color:#b4cbd3;padding:15px 10px 4px}',
'.dw-main{display:flex!important;flex-direction:column!important;align-items:stretch!important;width:100%!important;max-width:none!important;min-width:0!important;overflow:auto!important;padding:clamp(16px,3vw,36px)!important;scrollbar-gutter:stable}.dw-top{display:flex!important;flex:0 0 auto!important;position:relative!important;inset:auto!important;min-height:0!important;height:auto!important;max-height:none!important;align-items:center!important;justify-content:space-between!important;gap:18px!important;width:100%!important;max-width:none!important;margin:0 0 18px!important;padding:0 0 14px!important;border-bottom:1px solid #e1e9ef!important;overflow:visible!important}.dw-top>div{display:block!important;min-width:0!important;max-width:none!important}.dw-top h1,.dw-top p,.dw-top .dw-tag{display:block!important;visibility:visible!important}.dw-top h1{margin:4px 0 5px!important}.dw-top p{margin:0 0 3px!important}.dw-top #doctorAccountStatus:empty{display:none!important}#dwHeaderActions{flex:0 0 auto!important;align-self:center!important}',
'.dw-top h1{font-size:clamp(25px,3vw,34px);line-height:1.15;letter-spacing:-.035em;margin:5px 0 7px;color:#17384c}.dw-top p{margin:0;color:#718493;font-size:13px}.dw-tag{font-size:10px;font-weight:850;letter-spacing:.19em;color:#0c8b80}',
'#dwWorkspaceContent{display:block!important;width:100%!important;max-width:none!important;min-width:0!important;margin:0!important}#doctorWorkspaceRoot{display:block!important;visibility:visible!important;width:100%!important;max-width:none!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;background:transparent!important}',
'#doctorOperations{display:block!important;visibility:visible!important;background:transparent!important;color:inherit!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;width:auto!important;height:auto!important;overflow:visible!important;position:static!important}#doctorOperations[hidden]{display:none!important;visibility:hidden!important}',
'.dw-panel{background:#fff!important;border:1px solid #e0e8ee!important;border-radius:15px!important;padding:22px!important;margin:0 0 16px!important;box-shadow:0 3px 12px #18384b08!important;min-width:0}.dw-panel[hidden]{display:none!important}.dw-panel h2{font-size:18px;letter-spacing:-.02em;margin:0 0 14px;color:#1a3b4e}.dw-panel h4{font-size:15px;margin:0 0 13px;color:#1a3b4e}.dw-panel .muted{color:#758694;font-size:12px;line-height:1.6}',
'#doctorOperations .doctor-workspace-metrics{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin:0 0 18px!important}',
'#doctorOperations .doctor-kpi{display:flex;flex-direction:column;align-items:flex-start;gap:7px;min-height:118px;padding:18px!important;text-align:left!important;background:#fff!important;border:1px solid #e0e8ee!important;border-radius:14px!important;box-shadow:0 3px 12px #18384b08!important}',
'#doctorOperations .doctor-kpi small{color:#718493;font-size:11px;font-weight:650}#doctorOperations .doctor-kpi b{display:block;font-size:29px;line-height:1.1;margin:4px 0;color:#087f78}#doctorOperations .doctor-kpi span{font-size:11px;color:#287c77;font-weight:750}',
'.dw-panel .doctor-appointments{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}.dw-panel .doctor-appointment-card{background:#f8fafc;border:1px solid #e1e9ef;border-radius:12px;padding:16px;overflow-wrap:anywhere}.dw-panel .doctor-appointment-card p{font-size:12px;line-height:1.55;color:#536a79}.dw-panel .doctor-appointment-card .status{display:inline-block;padding:4px 9px;border-radius:99px;background:#e8f3f1;color:#087d74;font-size:11px;font-weight:750}',
'.dw-panel .doctor-empty-state{padding:18px;border:1px dashed #cbd9e2;border-radius:12px;background:#f8fafc}.dw-panel .doctor-empty-state b{color:#23495b}.dw-toolbar{display:flex;gap:10px;align-items:center;margin:0 0 14px}.dw-toolbar input{width:100%;max-width:460px;min-height:43px;padding:10px 12px;border:1px solid #d5e0e7;border-radius:9px;background:#fff;font:inherit}',
'#doctorWorkspaceShell .dw-main,#doctorWorkspaceShell #dwWorkspaceContent{display:block!important;width:100%!important;max-width:none!important;min-width:0!important}#doctorWorkspaceShell #dwWorkspaceContent>.dw-panel[data-dw-section]{display:block!important;position:relative!important;float:none!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important;flex:none!important;grid-column:1/-1!important;justify-self:stretch!important;align-self:stretch!important}#doctorWorkspaceShell #dwWorkspaceContent>.dw-panel[data-dw-section="profile"] #doctorProviderApplication{width:100%!important;max-width:none!important;min-width:0!important}#doctorWorkspaceShell #dwWorkspaceContent>.dw-panel[data-dw-section="profile"]{display:block!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important;grid-column:1/-1!important;justify-self:stretch!important;align-self:stretch!important}#doctorWorkspaceShell #doctorWorkspaceRoot,#doctorWorkspaceShell #doctorOperations{display:block!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important}#doctorWorkspaceShell #doctorProviderApplication{display:block!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important;padding:18px!important;background:#f8fbfc;border:1px solid #e2eaef;border-radius:12px;margin:0 0 14px}#doctorWorkspaceShell #doctorProfilePhotoControl{display:block!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important}#doctorWorkspaceShell .doctor-profile-photo-editor{display:grid!important;grid-template-columns:112px minmax(0,1fr)!important;align-items:center!important;justify-content:stretch!important;gap:18px!important;width:100%!important;max-width:none!important;min-width:0!important;padding:16px!important}#doctorWorkspaceShell .doctor-profile-photo-current{grid-column:1!important;grid-row:1!important;flex:none!important;width:104px!important;height:104px!important}#doctorWorkspaceShell .doctor-profile-photo-copy{grid-column:2!important;grid-row:1!important;display:block!important;flex:none!important;width:100%!important;max-width:none!important;min-width:0!important}#doctorWorkspaceShell .doctor-profile-photo-copy p{max-width:65ch!important}#doctorWorkspaceShell .doctor-profile-photo-actions{display:flex!important;flex-direction:row!important;align-items:center!important;gap:9px!important;flex-wrap:wrap!important}@media(max-width:520px){#doctorWorkspaceShell .doctor-profile-photo-editor{grid-template-columns:72px minmax(0,1fr)!important;gap:12px!important;padding:12px!important}#doctorWorkspaceShell .doctor-profile-photo-current{width:68px!important;height:68px!important}}',
'#providerStatus{font-size:13px;line-height:1.6;color:#365365;margin:0 0 14px}#doctorWorkspaceRefreshStatus{font-size:11px;color:#82919b;margin-top:12px}',
'#doctorWorkspaceShell #doctorAvailabilityPanel{width:100%!important;max-width:none!important;min-width:0!important}#doctorWorkspaceShell #doctorAvailabilityPanel .dca-card{display:block;box-sizing:border-box}',
'#doctorWorkspaceShell [data-dw-section][hidden]{display:none!important;visibility:hidden!important}',
'#doctorWorkspaceShell #dwWorkspaceContent>.dw-panel[data-dw-section="availability"],#doctorWorkspaceShell #doctorOperations>.dw-panel[data-dw-section="availability"],#doctorWorkspaceShell .dw-panel[data-dw-section="availability"]{position:relative!important;float:none!important;display:block!important;width:100%!important;max-width:none!important;min-width:0!important;flex:1 1 100%!important;grid-column:1/-1!important;align-self:stretch!important;justify-self:stretch!important}',
'#doctorWorkspaceShell #doctorAvailabilityPanel>.dca-card,#doctorWorkspaceShell #doctorAvailabilityPanel #dcaForm{display:block!important;width:100%!important;max-width:none!important;min-width:0!important}',
'#doctorWorkspaceShell #doctorAvailabilityPanel .dca-card{width:100%!important;max-width:none!important;min-width:0!important}',
'#doctorWorkspaceShell #doctorAvailabilityPanel .dca-grid{grid-template-columns:repeat(2,minmax(0,1fr))}',
'@media(max-width:900px){#doctorWorkspaceShell #doctorAvailabilityPanel .dca-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}',
'@media(max-width:760px){#doctorWorkspaceShell #doctorAvailabilityPanel .dca-grid{grid-template-columns:minmax(0,1fr)}}',
'@media(max-width:600px){#doctorWorkspaceShell #doctorAvailabilityPanel .dca-grid{grid-template-columns:minmax(0,1fr)}#doctorWorkspaceShell #doctorAvailabilityPanel .dca-days{grid-template-columns:repeat(4,minmax(0,1fr))}#doctorWorkspaceShell #doctorAvailabilityPanel .dca-session{grid-template-columns:repeat(2,minmax(0,1fr))}}',
'#doctorTelemedicinePanel,#doctorEncounterPanel,#doctorSecurityPanel{margin-top:18px!important}#doctorTelemedicineRequests,#doctorEncounterForms,#doctorSecurityContent{width:100%!important;max-width:none!important;min-width:0!important}#doctorWorkspaceShell .dw-panel[data-dw-section="account"]{display:block!important;width:100%!important;max-width:none!important;min-width:0!important}#doctorSecurityPanel{width:100%!important;max-width:none!important;margin:0!important}#doctorSecurityContent{display:grid!important;grid-template-columns:minmax(0,1fr)!important;align-content:start;gap:14px!important}#doctorSecurityContent>.doctor-account-identity{width:100%;max-width:520px;margin:0!important}#doctorSecurityContent .doctor-account-tools{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))!important;gap:14px!important;width:100%!important;min-width:0!important}#doctorSecurityContent .doctor-account-tools>.account-list-item{width:100%!important;min-width:0!important;margin:0!important;padding:18px!important}#doctorSecurityContent .doctor-account-form{grid-template-columns:minmax(0,1fr)!important;width:100%!important}#doctorSecurityContent .doctor-account-form label,#doctorSecurityContent .doctor-account-form input{width:100%!important;min-width:0!important}',
'@media(max-width:760px){#doctorWorkspaceShell{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto minmax(0,1fr)!important}.dw-sidebar{position:relative;display:flex!important;flex-direction:row!important;align-items:center;gap:5px!important;padding:8px 10px!important;overflow-x:auto!important;overflow-y:hidden!important;white-space:nowrap;border-right:0;border-bottom:1px solid #244d60}.dw-brand{padding:0 9px 0 2px!important;flex:0 0 auto}.dw-brand img{width:32px;height:32px}.dw-brand span{display:none}.dw-nav{width:auto!important;min-height:38px!important;flex:0 0 auto;padding:8px 10px!important;font-size:11px!important}.dw-nav:before{display:none}.dw-nav#doctorWorkspaceLogout{margin:0 0 0 auto!important;border:0!important;padding:8px 10px!important}.dw-sidefoot{display:none!important}.dw-main{padding:15px 12px 26px!important}.dw-top{align-items:flex-start;flex-direction:column;margin-bottom:15px;padding-bottom:13px}#doctorOperations .doctor-workspace-metrics{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.dw-panel{padding:16px!important;margin-bottom:12px!important}#doctorWorkspaceShell #doctorAvailabilityPanel .dca-grid{grid-template-columns:minmax(0,1fr)}}',
'@media(max-width:520px){#doctorOperations .doctor-workspace-metrics{grid-template-columns:1fr}#doctorOperations .doctor-kpi{min-height:82px}.dw-panel .doctor-appointments{grid-template-columns:1fr}#doctorProviderApplication .doctor-section-heading{flex-direction:column}.dw-toolbar{display:block}.dw-toolbar input{max-width:none}}',
'@media(prefers-reduced-motion:reduce){.dw-nav{transition:none}}',
'/* Appointment workspace: neutralize legacy dashboard grid sizing after panels are reparented. */',
'#doctorWorkspaceShell [data-dw-section="appointments"]:not([hidden]){display:block!important;width:100%!important;max-width:none!important;min-width:0!important;grid-column:1/-1!important;}',
'#doctorWorkspaceShell [data-dw-section="appointments"] #doctorAppointmentsPanel,#doctorWorkspaceShell [data-dw-section="appointments"] #doctorTelemedicinePanel,#doctorWorkspaceShell [data-dw-section="appointments"] #doctorEncounterPanel{display:block!important;width:100%!important;max-width:none!important;min-width:0!important;grid-column:1/-1!important;}',
'#doctorWorkspaceShell #doctorAppointmentsList,#doctorWorkspaceShell #doctorTelemedicineRequests,#doctorWorkspaceShell #doctorEncounterForms{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:14px!important;width:100%!important;max-width:none!important;min-width:0!important;}',
'#doctorWorkspaceShell #doctorTelemedicineRequests>*,#doctorWorkspaceShell #doctorEncounterForms>*,#doctorWorkspaceShell .doctor-video-appointments,#doctorWorkspaceShell [data-doctor-consultation-card]{display:block!important;width:100%!important;max-width:none!important;min-width:0!important;margin:0!important;}',
'#doctorWorkspaceShell [data-consultation-form] .form-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:14px!important;width:100%!important;min-width:0!important;}',
'#doctorWorkspaceShell [data-consultation-form] .form-grid>*{min-width:0!important;}',
'#doctorWorkspaceShell [data-consultation-form] .form-grid .wide{grid-column:1/-1!important;}',
'@media(max-width:600px){#doctorWorkspaceShell [data-consultation-form] .form-grid{grid-template-columns:minmax(0,1fr)!important}#doctorWorkspaceShell [data-consultation-form] .form-grid .wide{grid-column:auto!important}}',
'#doctorWorkspaceShell .doctor-inclinic-popup{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:18px;background:rgba(8,32,43,.62)}#doctorWorkspaceShell .doctor-inclinic-popup[hidden]{display:none!important}#doctorWorkspaceShell .doctor-inclinic-dialog{width:min(620px,100%);max-height:85vh;overflow:auto;background:#fff;border-radius:18px;padding:24px}',
'#doctorWorkspaceShell .dw-panel[data-dw-section][hidden]{display:none!important;visibility:hidden!important}',
].join('');
const style=document.createElement('style');style.id='doctorWorkspaceStyles';style.textContent=css;if(!$('#doctorWorkspaceStyles'))document.head.append(style);
function doctorServiceJourneyMarkup(item){
 const events=Array.isArray(item.service_journey)?item.service_journey:[];
 const completed=events.some(event=>['appointment_done','consultation_completed'].includes(event.event_key))||item.status==='completed';
 const rejected=item.status==='rejected';
 const rescheduled=events.filter(event=>String(event.event_key||'').startsWith('appointment_rescheduled:')).at(-1);
 const decision=rejected?'Rejected':rescheduled?'Rescheduled':['accepted','confirmed','completed'].includes(item.status)?'Confirmed':'Awaiting decision';
 const stages=[['Appointment Requested','complete'],[decision,rejected?'current':['accepted','confirmed','completed'].includes(item.status)?'complete':'current'],[item.receipt_number?'Payment Received':'Payment Pending',item.receipt_number?'complete':'upcoming'],['Appointment Completed',completed?'current':'upcoming']];
 return '<section class="doctor-service-journey" aria-label="Doctor appointment progress"><ol>'+stages.map(([label,state])=>'<li class="doctor-journey-stage '+state+'"><span class="doctor-journey-marker" aria-hidden="true">'+(state==='complete'?'✓':state==='current'?'●':'')+'</span><span class="doctor-journey-copy"><b>'+esc(label)+'</b></span><span class="doctor-journey-state">'+(state==='complete'?'Completed':state==='current'?'Current':'Upcoming')+'</span></li>').join('')+'</ol>'+(rescheduled?'<p class="doctor-journey-note"><b>Rescheduling note:</b> '+esc(rescheduled.note||'See updated appointment details.')+'</p>':'')+'</section>';
}
function renderRequests(requests){
 const host=$('#doctorAppointmentsList');if(!host)return;
 const items=(requests||[]).filter(item=>['in_person','audio'].includes(item.care_type));
 if(!items.length){host.innerHTML='<div class="doctor-empty-state"><b>No in-clinic or audio appointments</b><p class="muted">Appointments coordinated by SAHAYSETU Admin will appear here.</p></div>';return}
 host.innerHTML=items.map(item=>{
  const demographics=[item.patient_age!=null?'Age: '+item.patient_age+' years':'',item.patient_sex?'Sex: '+String(item.patient_sex).replaceAll('_',' '):''].filter(Boolean).join(' · ');
  const measurements=[item.patient_weight_kg!=null?'Weight: '+item.patient_weight_kg+' kg':'',item.patient_height_cm!=null?'Height: '+item.patient_height_cm+' cm':''].filter(Boolean).join(' · ');
  const address=item.patient_address?'<p><b>Customer address:</b> '+esc(item.patient_address)+'</p>':'';
  const mode=item.care_type==='audio'?'Audio teleconsultation':'Clinic Consultation';
  const venue=item.care_type==='in_person'?'<p><b>Clinic:</b> '+esc(item.clinic_name||'Clinic details unavailable')+(item.clinic_locality?' · '+esc(item.clinic_locality):'')+'</p>':'';
  const isClinic=item.care_type==='in_person',isDone=(item.service_journey||[]).some(e=>e.event_key==='consultation_completed');
  const actions=isClinic?(item.status==='confirmed'&&!isDone?'<label><input type="checkbox" data-doctor-open-details="'+esc(item.reference)+'"> Open customer details</label>':isDone?'<span class="status">Consultation Completed</span>':'<span class="muted">Details available after Admin confirmation</span>'):['accepted','confirmed'].includes(item.status)?'<div class="action-row"><button type="button" class="btn primary small" data-doctor-appointment-done="'+esc(item.reference)+'">Appointment Done</button><button type="button" class="btn light small" data-doctor-service-not-completed="'+esc(item.reference)+'">Service Not Completed</button></div>':'';
  const clinicPopup=isClinic?'<div class="doctor-inclinic-popup" data-doctor-inclinic-popup="'+esc(item.reference)+'" hidden><div class="doctor-inclinic-dialog" role="dialog" aria-modal="true"><button type="button" data-doctor-close-details>×</button><h3>Customer appointment details</h3><p><b>Customer:</b> '+esc(item.patient_name||'Customer')+'</p><p><b>Booking ID:</b> '+esc(item.reference)+'</p><p><b>Age / sex:</b> '+esc(item.patient_age??'—')+' · '+esc(item.patient_sex||'—')+'</p><p><b>Contact:</b> '+esc(item.patient_phone||'Not available')+'</p><p><b>Appointment:</b> '+esc(item.preferred_date||'')+' · '+esc(item.preferred_time||'')+'</p><p><b>Clinic:</b> '+esc(item.clinic_name||'Clinic details unavailable')+' · '+esc(item.clinic_locality||'')+'</p><p><b>Address:</b> '+esc(item.clinic_address||item.service_address_snapshot||'Contact Admin for clinic address')+'</p><p><b>Reason:</b> '+esc(item.patient_notes||'Not supplied')+'</p><p><b>Payment:</b> '+(item.receipt_number?'Received':'Awaiting Admin confirmation')+'</p><button type="button" class="btn primary" data-doctor-appointment-done="'+esc(item.reference)+'">Mark Consultation Completed</button></div></div>':'';
  return '<article class="doctor-appointment-card"><header><b>'+esc(item.patient_name||'Customer')+'</b><span class="status">'+esc(String(item.status||'pending').replaceAll('_',' '))+'</span></header><p><b>Booking ID:</b> '+esc(item.reference||'')+'</p><p><b>Consultation:</b> '+mode+'</p>'+venue+'<p><b>Appointment:</b> '+esc(item.preferred_date||'Date not set')+' · '+esc(item.preferred_time||'Time not set')+'</p>'+(demographics?'<p><b>Customer:</b> '+esc(demographics)+'</p>':'')+(measurements?'<p><b>Measurements:</b> '+esc(measurements)+'</p>':'')+'<p><b>Mobile:</b> '+(item.status==='confirmed'?esc(item.patient_phone||'Not available'):'Hidden until Admin confirms appointment')+'</p>'+address+'<p><b>Consultation fee:</b> '+(item.appointment_fee_paise_snapshot!=null?'₹'+(Number(item.appointment_fee_paise_snapshot)/100).toFixed(2):'Not published')+'</p><p><b>Payment:</b> '+(item.receipt_number?'Received':'Awaiting Admin confirmation')+'</p><p><b>Reason:</b> '+esc(item.patient_notes||'Not supplied')+'</p>'+((item.service_journey||[]).length||item.status==='completed'?doctorServiceJourneyMarkup(item):'')+actions+clinicPopup+'</article>';
 }).join('');
}
function buildWorkspace(ops){
 if($('#doctorWorkspaceShell'))return;
 const shell=document.createElement('div');shell.id='doctorWorkspaceShell';
 const nav=[['overview','Overview'],['appointments','Appointments'],['availability','Availability'],['profile','Professional profile'],['account','Account & security']];
 shell.innerHTML='<aside class="dw-sidebar"><div class="dw-brand"><img src="/sahaysetu-logo.png" alt=""><span>SAHAYSETU<small>DOCTOR PORTAL</small></span></div>'+nav.map(([id,label])=>'<button type="button" class="dw-nav" data-dw-tab="'+id+'"><span>'+label+'</span></button>').join('')+'<button type="button" class="dw-nav" id="doctorWorkspaceLogout" aria-label="Sign out of Doctor workspace">↪ <span>Sign out</span></button><div class="dw-sidefoot">Secure clinical workspace<br>Booking decisions by Admin</div></aside><main class="dw-main"><header class="dw-top"><div><span class="dw-tag">CLINICAL OPERATIONS</span><h1>Doctor workspace</h1><p id="doctorWelcome">Your clinical workspace</p><p id="doctorAccountStatus" role="status" aria-live="polite"></p></div><div id="dwHeaderActions"></div></header><div id="dwWorkspaceContent"></div></main>';
 document.body.append(shell);
 const content=shell.querySelector('#dwWorkspaceContent'),root=$('#doctorWorkspaceRoot');
 if(root)content.append(root);
 const refresh=ops.querySelector('#refreshDoctorWorkspace');
 if(refresh)shell.querySelector('#dwHeaderActions').append(refresh);
 const sections=[['profile','#doctorProviderApplication'],['appointments','#doctorAppointmentsList'],['availability','#doctorAvailabilityPanel'],['account','#doctorSecurityPanel']];
 for(const [key,selector] of sections){
  const target=key==='account'?document.querySelector(selector):ops.querySelector(selector);if(!target)continue;
  const node=key==='appointments'?(target.closest('section')||target):target;
  const panel=document.createElement('section');panel.className='dw-panel';panel.dataset.dwSection=key;
  node.parentNode.insertBefore(panel,node);panel.append(node);
  content.append(panel);
  if(key==='profile'){
   const identity=ops.querySelector('#providerStatus');
   if(identity)panel.insertBefore(identity,node);
  }
 }
 const appointmentPanel=content.querySelector('[data-dw-section="appointments"]');
 if(appointmentPanel){
  const video=ops.querySelector('#doctorTelemedicinePanel'),records=ops.querySelector('#doctorEncounterPanel');
  if(video)appointmentPanel.append(video);
  if(records)appointmentPanel.append(records);
 }
 const metrics=ops.querySelector('.doctor-workspace-metrics');
 if(metrics){
  const overview=document.createElement('section');overview.className='dw-panel';overview.dataset.dwSection='overview';
  overview.innerHTML='<h2>Today at a glance</h2><p class="muted">Review assigned appointments and confirmed consultations. Booking decisions remain with SAHAYSETU Admin/Staff Admin.</p>';
  overview.append(metrics);content.insertBefore(overview,content.firstChild);
 }
 const selectTab=id=>{
  const allowed=['overview','appointments','availability','profile','account'];
  const active=allowed.includes(id)?id:'overview';
  shell.querySelectorAll('[data-dw-tab]').forEach(button=>{const selected=button.dataset.dwTab===active;button.classList.toggle('active',selected);button.setAttribute('aria-current',selected?'page':'false');});
  content.querySelectorAll('[data-dw-section]').forEach(panel=>panel.hidden=panel.dataset.dwSection!==active);
  if(active==='availability')ensureAvailability();
  if(active==='appointments')window.sahaysetuDoctorRefresh?.();
  shell.querySelector('.dw-main').scrollTop=0;
 };
 function ensureAvailability(){
  const panel=$('#doctorAvailabilityPanel');
  if(!panel||panel.querySelector('#dcaForm')||panel.dataset.loading==='1')return;
  if(typeof window.loadDoctorClinicWorkspace!=='function'){
   panel.dataset.loading='0';panel.innerHTML='<div class="doctor-empty-state"><b>Availability tools could not start</b><p class="muted">Refresh the workspace and try again.</p><button type="button" class="btn light" data-doctor-retry-availability>Retry</button></div>';return;
  }
  panel.dataset.loading='1';
  window.loadDoctorClinicWorkspace().catch(error=>{
   panel.dataset.loading='0';
   panel.innerHTML='<div class="doctor-empty-state"><b>Availability could not be loaded</b><p class="muted">'+esc(error.message||'Please retry.')+'</p><button type="button" class="btn light" data-doctor-retry-availability>Retry</button></div>';
  }).finally(()=>{if(panel.querySelector('#dcaForm'))panel.dataset.loading='0';});
 }
 window.doctorWorkspaceSelectTab=selectTab;
 shell.addEventListener('click',event=>{
  const navButton=event.target.closest('[data-dw-tab]');if(navButton){event.preventDefault();selectTab(navButton.dataset.dwTab);return;}
  if(event.target.closest('[data-doctor-retry-availability]')){const panel=$('#doctorAvailabilityPanel');if(panel)panel.dataset.loading='0';ensureAvailability();}
  if(event.target.closest('[data-doctor-kpi]')){const metric=event.target.closest('[data-doctor-kpi]');selectTab(metric.dataset.doctorKpi==='availability'?'availability':'appointments');}
  if(event.target.closest('#doctorWorkspaceLogout'))window.doctorSignOut?.();
 });
 const appointmentPanelNode=content.querySelector('[data-dw-section="appointments"]');
 const appointmentList=appointmentPanelNode?.querySelector('#doctorAppointmentsList');
 if(appointmentPanelNode&&appointmentList){
  const toolbar=document.createElement('div');toolbar.className='dw-toolbar';
  toolbar.innerHTML='<input type="search" id="dwAppointmentSearch" placeholder="Search customer, booking reference, status…" aria-label="Search appointments">';
  appointmentPanelNode.insertBefore(toolbar,appointmentList);
  toolbar.querySelector('input').addEventListener('input',event=>{
   const query=event.target.value.toLowerCase();
   appointmentPanelNode.querySelectorAll('.doctor-appointment-card, [data-doctor-consultation-card]').forEach(card=>card.hidden=!card.textContent.toLowerCase().includes(query));
  });
 }
 selectTab('overview');
}
async function updateAppointment(button,action){
 const reference=button.dataset[action==='done'?'doctorAppointmentDone':'doctorServiceNotCompleted'];
 if(action==='not_completed'){
  const reason=prompt('Please explain why this appointment was not completed. This reason will be sent to Admin.');
  if(!reason||reason.trim().length<5)return;
  button.disabled=true;
  try{await window.DoctorAPI.post('/api/v1/account/provider/service-not-completed',{reference,reason:reason.trim()});button.textContent='Admin notified';}
  catch(error){button.disabled=false;alert(error.message)}
  return;
 }
 button.disabled=true;
 try{
  await window.DoctorAPI.post('/api/v1/account/provider/appointment-journey',{reference,action:'done'});
  button.closest('article')?.querySelector('.status')?.replaceChildren(document.createTextNode('Completed'));
  button.closest('.action-row')?.remove();
  window.sahaysetuDoctorRefresh?.();
 }catch(error){button.disabled=false;alert(error.message)}
}
function install(){
 const ops=$('#doctorOperations');if(!ops)return;
 window.renderDoctorRequests=renderRequests;
 document.addEventListener('click',event=>{
  const target=event.target instanceof Element?event.target:null;if(!target)return;
  const openDetails=target.closest('[data-doctor-open-details]');if(openDetails){const popup=openDetails.closest('article')?.querySelector('.doctor-inclinic-popup');if(popup)popup.hidden=!openDetails.checked;return;}if(target.closest('[data-doctor-close-details]')){const popup=target.closest('.doctor-inclinic-popup');if(popup){popup.hidden=true;const cb=popup.closest('article')?.querySelector('[data-doctor-open-details]');if(cb)cb.checked=false;}return;}
  const done=target.closest('[data-doctor-appointment-done]');if(done){updateAppointment(done,'done');return;}
  const notCompleted=target.closest('[data-doctor-service-not-completed]');if(notCompleted)updateAppointment(notCompleted,'not_completed');
 });
 window.activateDoctorPortal=function(){
  const root=$('#doctorWorkspaceRoot');if(root)root.hidden=false;
  ops.hidden=false;document.body.classList.add('doctor-dashboard-mode');buildWorkspace(ops);
  const shell=$('#doctorWorkspaceShell');if(shell){shell.hidden=false;shell.removeAttribute('aria-hidden');}
  renderRequests(window.sahaysetuDoctorData?.requests||[]);
 };
 window.deactivateDoctorPortal=function(){
  document.body.classList.remove('doctor-dashboard-mode');
  const shell=$('#doctorWorkspaceShell');
  if(shell){const root=$('#doctorWorkspaceRoot');if(root)shell.parentNode.insertBefore(root,shell);shell.remove();}
 };
 window.doctorWorkspaceSection=function(name){
  const map={overview:'overview',profile:'profile',appointments:'appointments',availability:'availability',account:'account',security:'account'};
  window.doctorWorkspaceSelectTab?.(map[name]||'overview');
 };
}
install();
})();