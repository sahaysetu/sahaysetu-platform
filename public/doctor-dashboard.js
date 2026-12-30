/* SAHAYSETU Doctor Dashboard — integrated workspace controller.
 * Shared Doctor availability is loaded from doctor-clinic-workspace.js by both
 * the Doctor and Admin pages, keeping one maintained availability engine.
 */
/* ===== Integrated Doctor Dashboard module: public/doctor-api.js ===== */
(()=>{'use strict';
const TOKEN_KEY='ss_account_token';
let unauthorizedNotified=false;
async function request(path,options={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 const token=sessionStorage.getItem(TOKEN_KEY)||'';
 const headers={...(options.body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{}),...(options.headers||{})};
 try{
  const response=await fetch(path,{...options,cache:options.cache||'no-store',signal:options.signal||controller.signal,headers});
  const raw=await response.text();
  let data;
  try{data=JSON.parse(raw)}catch{
   const type=response.headers.get('content-type')||'unknown content type';
   const preview=raw.replace(/\\s+/g,' ').slice(0,180);
   throw new Error('Availability server response was not JSON (HTTP '+response.status+', '+type+'). '+(preview||'The response body was empty.'));
  }
  if(response.status===401||response.status===403){
   if(!unauthorizedNotified){unauthorizedNotified=true;window.dispatchEvent(new CustomEvent('doctor-api-unauthorized',{detail:{status:response.status,message:data?.message||'Your Doctor session needs to be verified again.'}}));}
  }else if(response.ok){unauthorizedNotified=false;}
  if(!response.ok||data?.ok===false)throw new Error(data?.message||'Request failed ('+response.status+').');
  return data;
 }catch(error){if(error.name==='AbortError')throw new Error('The server did not respond in time. Check your connection and retry.');throw error}
 finally{clearTimeout(timer)}
}
window.DoctorAPI=Object.freeze({request,get:path=>request(path),post:(path,body)=>request(path,{method:'POST',body:JSON.stringify(body??{})})});
})();

;
/* ===== Integrated Doctor Dashboard module: public/doctor-workspace.js ===== */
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
'.dw-main{display:flex!important;flex-direction:column!important;align-items:stretch!important;width:100%!important;max-width:none!important;min-width:0!important;min-height:0!important;height:100%!important;overflow:auto!important;padding:12px 20px 24px!important;scrollbar-gutter:stable}.dw-top{display:flex!important;flex:0 0 auto!important;position:relative!important;inset:auto!important;min-height:0!important;height:auto!important;max-height:none!important;align-items:center!important;justify-content:space-between!important;gap:12px!important;width:100%!important;max-width:none!important;margin:0 0 12px!important;padding:0 0 10px!important;border-bottom:1px solid #e1e9ef!important;overflow:visible!important}.dw-top>div{display:block!important;min-width:0!important;max-width:none!important}.dw-top h1,.dw-top p,.dw-top .dw-tag{display:block!important;visibility:visible!important}.dw-top h1{margin:4px 0 5px!important}.dw-top p{margin:0 0 3px!important}.dw-top #doctorAccountStatus:empty{display:none!important}#dwHeaderActions{flex:0 0 auto!important;align-self:center!important}',
'.dw-top h1{font-size:clamp(23px,2.5vw,30px);line-height:1.15;letter-spacing:-.035em;margin:3px 0 4px;color:#17384c}.dw-top p{margin:0;color:#718493;font-size:12px}.dw-tag{font-size:9px;font-weight:850;letter-spacing:.16em;color:#0c8b80}',
'#dwWorkspaceContent{display:block!important;width:100%!important;max-width:none!important;min-width:0!important;margin:0!important}#doctorWorkspaceRoot{display:block!important;visibility:visible!important;width:100%!important;max-width:none!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;background:transparent!important}',
'#doctorOperations{display:block!important;visibility:visible!important;background:transparent!important;color:inherit!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;width:auto!important;height:auto!important;overflow:visible!important;position:static!important}#doctorOperations[hidden]{display:none!important;visibility:hidden!important}',
'.dw-panel{background:#fff!important;border:1px solid #e0e8ee!important;border-radius:15px!important;padding:18px!important;margin:0 0 12px!important;box-shadow:0 3px 12px #18384b08!important;min-width:0}.dw-panel[hidden]{display:none!important}.dw-panel h2{font-size:18px;letter-spacing:-.02em;margin:0 0 14px;color:#1a3b4e}.dw-panel h4{font-size:15px;margin:0 0 13px;color:#1a3b4e}.dw-panel .muted{color:#758694;font-size:12px;line-height:1.6}',
'#doctorOperations .doctor-workspace-metrics{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin:0 0 18px!important}',
'#doctorOperations .doctor-kpi{display:flex;flex-direction:column;align-items:flex-start;gap:7px;min-height:118px;padding:18px!important;text-align:left!important;background:#fff!important;border:1px solid #e0e8ee!important;border-radius:14px!important;box-shadow:0 3px 12px #18384b08!important}',
'#doctorOperations .doctor-kpi small{color:#718493;font-size:11px;font-weight:650}#doctorOperations .doctor-kpi b{display:block;font-size:29px;line-height:1.1;margin:4px 0;color:#087f78}#doctorOperations .doctor-kpi span{font-size:11px;color:#287c77;font-weight:750}',
'.dw-panel .doctor-appointments{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}.dw-panel .doctor-appointment-card{background:#f8fafc;border:1px solid #e1e9ef;border-radius:12px;padding:16px;overflow-wrap:anywhere}.dw-panel .doctor-appointment-card p{font-size:12px;line-height:1.55;color:#536a79}.dw-panel .doctor-appointment-card .status{display:inline-block;padding:4px 9px;border-radius:99px;background:#e8f3f1;color:#087d74;font-size:11px;font-weight:750}',
'.dw-panel .doctor-empty-state{padding:18px;border:1px dashed #cbd9e2;border-radius:12px;background:#f8fafc}.dw-panel .doctor-empty-state b{color:#23495b}.dw-toolbar{display:flex;gap:10px;align-items:center;margin:0 0 14px}.dw-toolbar input{width:100%;max-width:460px;min-height:43px;padding:10px 12px;border:1px solid #d5e0e7;border-radius:9px;background:#fff;font:inherit}',
'#doctorWorkspaceShell .dw-main{display:flex!important;flex-direction:column!important;align-items:stretch!important;min-height:0!important;height:100%!important}#doctorWorkspaceShell #dwWorkspaceContent{display:block!important;flex:1 0 auto!important;width:100%!important;max-width:none!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important}#doctorWorkspaceShell #dwWorkspaceContent>.dw-panel:not([hidden]){display:block!important;visibility:visible!important;width:100%!important;max-width:none!important;min-width:0!important;margin:0 0 12px!important;padding:16px!important;box-sizing:border-box!important}#doctorWorkspaceShell #dwWorkspaceContent>.dw-panel[data-dw-section]{display:block!important;position:relative!important;float:none!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important;flex:none!important;grid-column:1/-1!important;justify-self:stretch!important;align-self:stretch!important}#doctorWorkspaceShell #dwWorkspaceContent>.dw-panel[data-dw-section="profile"] #doctorProviderApplication{width:100%!important;max-width:none!important;min-width:0!important}#doctorWorkspaceShell #dwWorkspaceContent>.dw-panel[data-dw-section="profile"]{display:block!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important;grid-column:1/-1!important;justify-self:stretch!important;align-self:stretch!important}#doctorWorkspaceShell #doctorWorkspaceRoot,#doctorWorkspaceShell #doctorOperations{display:block!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important}#doctorWorkspaceShell #doctorProviderApplication{display:block!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important;padding:12px!important;background:#f8fbfc;border:1px solid #e2eaef;border-radius:12px;margin:0 0 8px}#doctorWorkspaceShell #doctorProfilePhotoControl{display:block!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important}#doctorWorkspaceShell .doctor-profile-photo-editor{display:grid!important;grid-template-columns:112px minmax(0,1fr)!important;align-items:center!important;justify-content:stretch!important;gap:14px!important;width:100%!important;max-width:none!important;min-width:0!important;padding:12px!important}#doctorWorkspaceShell .doctor-profile-photo-current{grid-column:1!important;grid-row:1!important;flex:none!important;width:104px!important;height:104px!important}#doctorWorkspaceShell .doctor-profile-photo-copy{grid-column:2!important;grid-row:1!important;display:block!important;flex:none!important;width:100%!important;max-width:none!important;min-width:0!important}#doctorWorkspaceShell .doctor-profile-photo-copy p{max-width:65ch!important}#doctorWorkspaceShell .doctor-profile-photo-actions{display:flex!important;flex-direction:row!important;align-items:center!important;gap:9px!important;flex-wrap:wrap!important}@media(max-width:520px){#doctorWorkspaceShell .doctor-profile-photo-editor{grid-template-columns:72px minmax(0,1fr)!important;gap:12px!important;padding:12px!important}#doctorWorkspaceShell .doctor-profile-photo-current{width:68px!important;height:68px!important}}',
'#providerStatus{font-size:13px;line-height:1.6;color:#365365;margin:0 0 14px}#doctorWorkspaceRefreshStatus{font-size:11px;color:#82919b;margin-top:12px}',
'#doctorWorkspaceShell #doctorAvailabilityPanel{width:100%!important;max-width:none!important;min-width:0!important}#doctorWorkspaceShell #doctorAvailabilityPanel .dca-card{display:block;box-sizing:border-box}',
'#doctorWorkspaceShell #dwWorkspaceContent>.dw-panel[data-dw-section][hidden]{display:none!important;visibility:hidden!important}',
'#doctorWorkspaceShell #dwWorkspaceContent>.dw-panel[data-dw-section="availability"],#doctorWorkspaceShell #doctorOperations>.dw-panel[data-dw-section="availability"],#doctorWorkspaceShell .dw-panel[data-dw-section="availability"]{position:relative!important;float:none!important;display:block!important;width:100%!important;max-width:none!important;min-width:0!important;flex:1 1 100%!important;grid-column:1/-1!important;align-self:stretch!important;justify-self:stretch!important}',
'#doctorWorkspaceShell #doctorAvailabilityPanel>.dca-card,#doctorWorkspaceShell #doctorAvailabilityPanel #dcaForm{display:block!important;width:100%!important;max-width:none!important;min-width:0!important}',
'#doctorWorkspaceShell #doctorAvailabilityPanel .dca-card{width:100%!important;max-width:none!important;min-width:0!important}',
'#doctorWorkspaceShell #doctorAvailabilityPanel .dca-grid{grid-template-columns:repeat(2,minmax(0,1fr))}',
'@media(max-width:900px){#doctorWorkspaceShell #doctorAvailabilityPanel .dca-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}',
'@media(max-width:760px){#doctorWorkspaceShell #doctorAvailabilityPanel .dca-grid{grid-template-columns:minmax(0,1fr)}}',
'@media(max-width:600px){#doctorWorkspaceShell #doctorAvailabilityPanel .dca-grid{grid-template-columns:minmax(0,1fr)}#doctorWorkspaceShell #doctorAvailabilityPanel .dca-days{grid-template-columns:repeat(4,minmax(0,1fr))}#doctorWorkspaceShell #doctorAvailabilityPanel .dca-session{grid-template-columns:repeat(2,minmax(0,1fr))}}',
'#doctorTelemedicinePanel,#doctorEncounterPanel,#doctorSecurityPanel{margin-top:8px!important}#doctorTelemedicineRequests,#doctorEncounterForms,#doctorSecurityContent{width:100%!important;max-width:none!important;min-width:0!important}#doctorWorkspaceShell .dw-panel[data-dw-section="account"]{display:block!important;width:100%!important;max-width:none!important;min-width:0!important}#doctorSecurityPanel{width:100%!important;max-width:none!important;margin:0!important}#doctorSecurityContent{display:grid!important;grid-template-columns:minmax(0,1fr)!important;align-content:start;gap:14px!important}#doctorSecurityContent>.doctor-account-identity{width:100%;max-width:520px;margin:0!important}#doctorSecurityContent .doctor-account-tools{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))!important;gap:14px!important;width:100%!important;min-width:0!important}#doctorSecurityContent .doctor-account-tools>.account-list-item{width:100%!important;min-width:0!important;margin:0!important;padding:18px!important}#doctorSecurityContent .doctor-account-form{grid-template-columns:minmax(0,1fr)!important;width:100%!important}#doctorSecurityContent .doctor-account-form label,#doctorSecurityContent .doctor-account-form input{width:100%!important;min-width:0!important}',
'@media(max-width:760px){#doctorWorkspaceShell{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto minmax(0,1fr)!important}.dw-sidebar{position:relative;display:flex!important;flex-direction:row!important;align-items:center;gap:5px!important;padding:8px 10px!important;overflow-x:auto!important;overflow-y:hidden!important;white-space:nowrap;border-right:0;border-bottom:1px solid #244d60}.dw-brand{padding:0 9px 0 2px!important;flex:0 0 auto}.dw-brand img{width:32px;height:32px}.dw-brand span{display:none}.dw-nav{width:auto!important;min-height:38px!important;flex:0 0 auto;padding:8px 10px!important;font-size:11px!important}.dw-nav:before{display:none}.dw-nav#doctorWorkspaceLogout{margin:0 0 0 auto!important;border:0!important;padding:8px 10px!important}.dw-sidefoot{display:none!important}.dw-main{height:100%!important;padding:12px 12px 20px!important}.dw-top{align-items:flex-start;flex-direction:column;margin-bottom:10px;padding-bottom:9px}#doctorOperations .doctor-workspace-metrics{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.dw-panel{padding:16px!important;margin-bottom:12px!important}#doctorWorkspaceShell #doctorAvailabilityPanel .dca-grid{grid-template-columns:minmax(0,1fr)}}',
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
'body.doctor-dashboard-mode #doctorWorkspaceShell #doctorOperations{display:block!important;grid-template-columns:none!important;grid-template-rows:none!important;align-items:stretch!important;gap:0!important;position:static!important;width:100%!important;max-width:none!important;min-height:0!important;height:auto!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;overflow:visible!important}',
'#doctorWorkspaceShell .dw-main{display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:flex-start!important;gap:0!important;width:100%!important;max-width:none!important;min-width:0!important;min-height:0!important;height:100%!important;padding:18px 22px 28px!important;background:#f4f7fb!important}',
'#doctorWorkspaceShell .dw-top{display:flex!important;visibility:visible!important;opacity:1!important;flex:0 0 auto!important;align-items:center!important;justify-content:space-between!important;min-height:82px!important;height:auto!important;width:100%!important;max-width:none!important;margin:0 0 16px!important;padding:14px 18px!important;border:1px solid #dfe8ed!important;border-radius:16px!important;background:linear-gradient(110deg,#fff,#eff8f5)!important;box-shadow:none!important}',
'#doctorWorkspaceShell .dw-top>div:first-child{display:block!important;visibility:visible!important;opacity:1!important;min-width:0!important}',
'#doctorWorkspaceShell .dw-top .dw-tag,#doctorWorkspaceShell .dw-top h1,#doctorWorkspaceShell .dw-top p{display:block!important;visibility:visible!important;opacity:1!important;color:#173d50!important}',
'#doctorWorkspaceShell .dw-top .dw-tag{font-size:10px!important;font-weight:800!important;letter-spacing:.14em!important;color:#087f78!important}',
'#doctorWorkspaceShell .dw-top h1{font-size:clamp(22px,2.5vw,30px)!important;line-height:1.2!important;margin:4px 0!important}',
'#doctorWorkspaceShell .dw-top p{font-size:12px!important;line-height:1.45!important;margin:2px 0!important;color:#647887!important}',
'#doctorWorkspaceShell #dwWorkspaceContent{display:block!important;flex:1 0 auto!important;visibility:visible!important;opacity:1!important;width:100%!important;max-width:none!important;min-width:0!important;min-height:0!important;height:auto!important;margin:0!important;padding:0!important;background:transparent!important}',
'#doctorWorkspaceShell #dwWorkspaceContent>.dw-panel[data-dw-section="overview"]{display:block!important;visibility:visible!important;opacity:1!important;min-height:140px!important}',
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
  const isClinic=item.care_type==='in_person',isDone=(item.service_journey||[]).some(e=>e.event_key==='consultation_completed'||e.event_key==='appointment_done');
  const hasArrived=(item.service_journey||[]).some(e=>e.event_key==='patient_arrived_at_clinic'),actions=isClinic?(item.status==='confirmed'&&!isDone?'<label><input type="checkbox" data-doctor-open-details="'+esc(item.reference)+'"> Open customer details</label>':isDone?'<span class="status">Consultation Completed</span>':'<span class="muted">Details available after Admin confirmation</span>'):['accepted','confirmed'].includes(item.status)?'<div class="action-row"><button type="button" class="btn primary small" data-doctor-appointment-done="'+esc(item.reference)+'">Appointment Done</button><button type="button" class="btn light small" data-doctor-service-not-completed="'+esc(item.reference)+'">Service Not Completed</button></div>':'';
  const clinicPopup=isClinic?'<div class="doctor-inclinic-popup" data-doctor-inclinic-popup="'+esc(item.reference)+'" hidden><div class="doctor-inclinic-dialog" role="dialog" aria-modal="true"><button type="button" data-doctor-close-details>×</button><h3>Customer appointment details</h3><p><b>Customer:</b> '+esc(item.patient_name||'Customer')+'</p><p><b>Booking ID:</b> '+esc(item.reference)+'</p><p><b>Age / sex:</b> '+esc(item.patient_age??'—')+' · '+esc(item.patient_sex||'—')+'</p><p><b>Contact:</b> '+esc(item.patient_phone||'Not available')+'</p><p><b>Appointment:</b> '+esc(item.preferred_date||'')+' · '+esc(item.preferred_time||'')+'</p><p><b>Clinic:</b> '+esc(item.clinic_name||'Clinic details unavailable')+' · '+esc(item.clinic_locality||'')+'</p><p><b>Address:</b> '+esc(item.clinic_address||item.service_address_snapshot||'Contact Admin for clinic address')+'</p><p><b>Reason:</b> '+esc(item.patient_notes||'Not supplied')+'</p><p><b>Payment:</b> '+(item.receipt_number?'Received':'Awaiting Admin confirmation')+'</p>'+(hasArrived?'<span class="status">Patient Arrived at Clinic</span><button type="button" class="btn primary" data-doctor-appointment-done="'+esc(item.reference)+'">Mark Consultation Completed</button>':'<button type="button" class="btn primary" data-doctor-appointment-arrived="'+esc(item.reference)+'">Mark Patient Arrived at Clinic</button>')+'</div></div>':'';
  const clinicalNote=isClinic?'<div class="doctor-clinical-note"><button type="button" class="btn light small" data-doctor-clinical-note-toggle="'+esc(item.reference)+'">Clinical note</button><form class="doctor-clinical-note-form" data-encounter-ref="'+esc(item.reference)+'" hidden><h4>Clinical note · '+esc(item.reference)+'</h4><p class="muted">This note is saved to this appointment and made available in the customer’s Patient Account.</p><label>Consultation summary<textarea name="summary" required maxlength="3000"></textarea></label><label>Advice<textarea name="advice" maxlength="2000"></textarea></label><label>Follow-up<textarea name="followUp" maxlength="500"></textarea></label><button type="submit" class="btn primary small">Save clinical note</button><p class="form-message" aria-live="polite"></p></form></div>':'';
  return '<article class="doctor-appointment-card"><header><b>'+esc(item.patient_name||'Customer')+'</b><span class="status">'+esc(String(item.status||'pending').replaceAll('_',' '))+'</span></header><p><b>Booking ID:</b> '+esc(item.reference||'')+'</p><p><b>Consultation:</b> '+mode+'</p>'+venue+'<p><b>Appointment:</b> '+esc(item.preferred_date||'Date not set')+' · '+esc(item.preferred_time||'Time not set')+'</p>'+(demographics?'<p><b>Customer:</b> '+esc(demographics)+'</p>':'')+(measurements?'<p><b>Measurements:</b> '+esc(measurements)+'</p>':'')+'<p><b>Mobile:</b> '+(item.status==='confirmed'?esc(item.patient_phone||'Not available'):'Hidden until Admin confirms appointment')+'</p>'+address+'<p><b>Consultation fee:</b> '+(item.appointment_fee_paise_snapshot!=null?'₹'+(Number(item.appointment_fee_paise_snapshot)/100).toFixed(2):'Not published')+'</p><p><b>Payment:</b> '+(item.receipt_number?'Received':'Awaiting Admin confirmation')+'</p><p><b>Reason:</b> '+esc(item.patient_notes||'Not supplied')+'</p>'+((item.service_journey||[]).length||item.status==='completed'?doctorServiceJourneyMarkup(item):'')+actions+clinicalNote+clinicPopup+'</article>';
 }).join('');
}
function buildWorkspace(ops){
 if($('#doctorWorkspaceShell'))return;
 const shell=document.createElement('div');shell.id='doctorWorkspaceShell';
 const nav=[['overview','Overview'],['appointments','Appointments'],['availability','Availability'],['video','Video appointments'],['profile','Professional profile'],['account','Account & security']];
 shell.innerHTML='<aside class="dw-sidebar"><div class="dw-brand"><img src="/sahaysetu-logo.png" alt=""><span>SAHAYSETU<small>DOCTOR PORTAL</small></span></div>'+nav.map(([id,label])=>'<button type="button" class="dw-nav" data-dw-tab="'+id+'"><span>'+label+'</span></button>').join('')+'<button type="button" class="dw-nav" id="doctorWorkspaceLogout" aria-label="Sign out of Doctor workspace">↪ <span>Sign out</span></button><div class="dw-sidefoot">Secure clinical workspace<br>Booking decisions by Admin</div></aside><main class="dw-main"><header class="dw-top"><div><span class="dw-tag">CLINICAL OPERATIONS</span><h1>Doctor workspace</h1><p id="doctorWelcome">Your clinical workspace</p><p id="doctorAccountStatus" role="status" aria-live="polite"></p></div><div id="dwHeaderActions"></div></header><div id="dwWorkspaceContent"></div></main>';
 document.body.append(shell);
 const content=shell.querySelector('#dwWorkspaceContent'),root=$('#doctorWorkspaceRoot');
 if(root)content.append(root);
 const refresh=ops.querySelector('#refreshDoctorWorkspace');
 if(refresh)shell.querySelector('#dwHeaderActions').append(refresh);
 const sections=[['profile','#doctorProviderApplication'],['appointments','#doctorAppointmentsList'],['availability','#doctorAvailabilityPanel'],['video','#doctorTelemedicinePanel'],['account','#doctorSecurityPanel']];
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
 const metrics=ops.querySelector('.doctor-workspace-metrics');
 if(metrics){
  const overview=document.createElement('section');overview.className='dw-panel';overview.dataset.dwSection='overview';
  overview.innerHTML='<h2>Today at a glance</h2><p class="muted">Review assigned appointments and confirmed consultations. Booking decisions remain with SAHAYSETU Admin/Staff Admin.</p>';
  overview.append(metrics);content.insertBefore(overview,content.firstChild);
 }
 const selectTab=id=>{
  const allowed=['overview','appointments','availability','video','profile','account'];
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
 const reference=button.dataset[action==='done'?'doctorAppointmentDone':action==='arrived'?'doctorAppointmentArrived':'doctorServiceNotCompleted'];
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
  await window.DoctorAPI.post('/api/v1/account/provider/appointment-journey',{reference,action});
  const card=button.closest('article');
  if(action==='arrived'){button.replaceWith(Object.assign(document.createElement('span'),{className:'status',textContent:'Patient Arrived at Clinic'}));const popup=card?.querySelector('.doctor-inclinic-popup');if(popup){const arrivalButton=popup.querySelector('[data-doctor-appointment-arrived]');if(arrivalButton)arrivalButton.outerHTML='<span class="status">Patient Arrived at Clinic</span><button type="button" class="btn primary" data-doctor-appointment-done="'+reference+'">Mark Consultation Completed</button>';}}
  else{card?.querySelector('.status')?.replaceChildren(document.createTextNode('Consultation Completed'));card?.querySelector('.action-row')?.remove();card?.querySelector('.doctor-inclinic-popup')?.setAttribute('hidden','');}
  await window.sahaysetuDoctorRefresh?.();
 }catch(error){button.disabled=false;alert(error.message)}
}
function install(){
 const ops=$('#doctorOperations');if(!ops)return;
 window.renderDoctorRequests=renderRequests;
 document.addEventListener('click',event=>{
  const target=event.target instanceof Element?event.target:null;if(!target)return;
  const clinicalToggle=target.closest('[data-doctor-clinical-note-toggle]');if(clinicalToggle){const card=clinicalToggle.closest('article'),form=card?.querySelector('[data-encounter-ref]');if(!form)return;form.hidden=!form.hidden;clinicalToggle.textContent=form.hidden?'Clinical note':'Close clinical note';if(!form.hidden&&form.dataset.loaded!=='1'){form.dataset.loaded='1';clinicalToggle.disabled=true;window.DoctorAPI.post('/api/v1/account/encounter',{reference:form.dataset.encounterRef}).then(result=>{const item=result.item||{};form.elements.summary.value=item.clinical_summary||'';form.elements.advice.value=item.advice||'';form.elements.followUp.value=item.follow_up||'';}).catch(error=>{if(!/Encounter record not found/i.test(error.message||'')){form.querySelector('.form-message').textContent=error.message||'Could not load saved note.'}}).finally(()=>{clinicalToggle.disabled=false;});}return;}
  const openDetails=target.closest('[data-doctor-open-details]');if(openDetails){const popup=openDetails.closest('article')?.querySelector('.doctor-inclinic-popup');if(popup)popup.hidden=!openDetails.checked;return;}if(target.closest('[data-doctor-close-details]')){const popup=target.closest('.doctor-inclinic-popup');if(popup){popup.hidden=true;const cb=popup.closest('article')?.querySelector('[data-doctor-open-details]');if(cb)cb.checked=false;}return;}
  const arrived=target.closest('[data-doctor-appointment-arrived]');if(arrived){updateAppointment(arrived,'arrived');return;}
  const done=target.closest('[data-doctor-appointment-done]');if(done){updateAppointment(done,'done');return;}
  const notCompleted=target.closest('[data-doctor-service-not-completed]');if(notCompleted)updateAppointment(notCompleted,'not_completed');
 });
  document.addEventListener('submit',async event=>{
  const form=event.target instanceof HTMLFormElement?event.target:null;
  if(!form?.matches('.doctor-clinical-note-form'))return;
  event.preventDefault();
  const button=form.querySelector('button[type="submit"]'),message=form.querySelector('.form-message');
  if(button)button.disabled=true;
  if(message)message.textContent='Saving clinical note…';
  try{
   await window.DoctorAPI.post('/api/v1/account/provider/encounter',{
    reference:form.dataset.encounterRef,
    summary:form.elements.summary.value.trim(),
    advice:form.elements.advice.value.trim(),
    followUp:form.elements.followUp.value.trim()
   });
   form.dataset.loaded='1';
   if(message)message.textContent='Clinical note saved successfully. It is available in the customer’s Patient Account.';
  }catch(error){if(message)message.textContent=error.message||'Could not save clinical note.';}
  finally{if(button)button.disabled=false;}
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

;
/* ===== Integrated Doctor Dashboard module: public/telemedicine.js ===== */
const teleEsc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
async function teleApi(path,body){
 if(!window.DoctorAPI)throw new Error('Doctor services are still loading. Refresh and try again.');
 return window.DoctorAPI.post(path,body);
}
async function teleGet(path){
 if(!window.DoctorAPI)throw new Error('Doctor services are still loading. Refresh and try again.');
 return window.DoctorAPI.get(path);
}
function populateConsultationForm(form,data){
 const record=data.record,encounter=data.encounter||{},consultation=record?.consultation||{};
 const patient=record?.patient||{};
 const draft=(()=>{try{return JSON.parse(encounter.prescription_draft_json||'{}')}catch{return {}}})();
 const values=record?{
  age:patient.age,sex:patient.sex,history:consultation.history,labReports:consultation.labReports,diagnosis:consultation.diagnosis,summary:consultation.summary,advice:consultation.advice,
  followUpRequired:consultation.followUpRequired,followUpDate:consultation.followUpDate,followUpInstructions:consultation.followUpInstructions,
  noMedication:record.noMedication,prescription:record.prescription||[]
 }:{
  age:encounter.patient_age,sex:encounter.patient_sex,history:encounter.patient_history,labReports:draft.labReports,diagnosis:encounter.diagnosis,summary:encounter.clinical_summary,advice:encounter.advice,
  followUpRequired:Number(encounter.follow_up_required)===1,followUpDate:encounter.follow_up_date,followUpInstructions:encounter.follow_up,
  noMedication:draft.noMedication===true,prescription:draft.prescription||[]
 };
 form.elements.patientAge.value=values.age??'';
 form.elements.patientSex.value=values.sex||'';
 form.elements.history.value=values.history||'';
 form.elements.labReports.value=values.labReports||'';
 form.elements.diagnosis.value=values.diagnosis||'';
 form.elements.summary.value=values.summary||'';
 form.elements.advice.value=values.advice||'';
 form.elements.followUpRequired.value=values.followUpRequired?'yes':'no';
 form.elements.followUpDate.value=values.followUpDate||'';
 form.elements.followUpInstructions.value=values.followUpInstructions||'';
 form.elements.revisionReason.value='';
 const items=Array.isArray(values.prescription)?values.prescription:[];
 form.querySelector('[data-medicine-list]').innerHTML=(items.length?items:[{}]).map(()=>medicineRow()).join('');
 [...form.querySelectorAll('[data-medicine-row]')].forEach((row,i)=>{
  const m=items[i]||{};
  [['medicineName','name'],['medicineStrength','strength'],['medicineForm','form'],['medicineRoute','route'],['medicineFrequency','frequency'],['medicineDuration','duration'],['medicineInstructions','instructions']].forEach(([field,key])=>{row.querySelector('[name='+field+']').value=m[key]||''});
 });
 form.elements.noMedication.checked=values.noMedication===true;
 const list=form.querySelector('[data-medicine-list]');list.hidden=values.noMedication===true;
 list.querySelectorAll('input').forEach(input=>{input.disabled=values.noMedication===true});
 form.querySelector('[data-add-medicine]').hidden=values.noMedication===true;
 form.querySelector('[data-prescription-link]').hidden=true;
 form.querySelector('[data-revision-panel]').hidden=true;
 form.querySelector('[data-issue-revision]').hidden=true;
 form.querySelector('[data-complete-consultation]').hidden=!!record;
 form.querySelector('button[type=submit]').hidden=!!record;
 form.querySelectorAll('input,select,textarea').forEach(el=>{el.disabled=!!record});
 form.querySelectorAll('[data-remove-medicine]').forEach(el=>{el.disabled=!!record});
 if(record){
  form.querySelector('[data-add-medicine]').hidden=true;
  form.querySelector('[data-prescription-link]').hidden=false;
  form.querySelector('[data-prescription-link]').innerHTML='<p><b>Issued prescription version '+teleEsc(record.version)+'</b> · Earlier versions are preserved.</p><button type="button" class="btn light small" data-regenerate-prescription-link>Generate a replacement secure link</button><button type="button" class="btn light small" data-start-revision>Create correction / revised prescription</button><button type="button" class="btn primary small" data-end-consultation>Mark consultation completed</button>';
 }
}
const DOCTOR_GUIDELINES_VERSION='SAHAYSETU-RMP-ACK-2026-11-v1';
// Small starter generic-name index only; not a complete Indian drug database or prescribing recommendation. Doctor must verify each medicine.
const teleMedicineNames=["acetaminophen","paracetamol","ibuprofen","naproxen","diclofenac","amoxicillin","amoxicillin clavulanate","azithromycin","cefixime","cefuroxime","doxycycline","metronidazole","pantoprazole","omeprazole","famotidine","cetirizine","levocetirizine","fexofenadine","loratadine","salbutamol","budesonide","metformin","glimepiride","insulin","amlodipine","telmisartan","losartan","atorvastatin","rosuvastatin","aspirin","clopidogrel","ondansetron","domperidone","oral rehydration salts","lactulose","polyethylene glycol","ferrous ascorbate","folic acid","vitamin d3","calcium carbonate","mupirocin","clotrimazole","fluconazole","acyclovir","hydrocortisone","lidocaine","chlorhexidine","povidone iodine"];
document.addEventListener('input',async event=>{const input=event.target.closest('[name=medicineName]');if(!input)return;const row=input.closest('[data-medicine-row]'),panel=row?.querySelector('[data-medicine-suggestions]');if(!panel)return;const q=input.value.trim().toLowerCase();panel.innerHTML='';panel.hidden=true;if(q.length<2)return;let records=[];try{if(window.SahaySetuTelemedicineCatalogue)records=await window.SahaySetuTelemedicineCatalogue.search(q,12)}catch(error){/* Manual entry remains available. */}if(input.value.trim().toLowerCase()!==q)return;const matches=records.length?records:teleMedicineNames.filter(n=>n.includes(q)).slice(0,12).map(name=>({generic_ingredient:name,displayColour:'AMBER',pathway_code:'UNMAPPED',consultation_conditions:'Reference classification unavailable; manual review required.'}));panel.innerHTML=matches.map(record=>{const ref=window.SahaySetuTelemedicineCatalogue?.renderReference(record)||{title:record.generic_ingredient,colour:'AMBER',colourLabel:'Amber · unmapped / review required',pathway:'UNMAPPED',conditions:'Manual review required.'};return '<button type="button" class="medicine-suggestion" role="option" data-medicine-choice="'+teleEsc(ref.title)+'" data-medicine-colour="'+teleEsc(ref.colour)+'" data-medicine-pathway="'+teleEsc(ref.pathway)+'" data-medicine-conditions="'+teleEsc(ref.conditions)+'"><span style="color:'+medicineColourCss(ref.colour)+';font-weight:700">'+teleEsc(ref.title)+'</span><small>'+teleEsc(ref.colourLabel+' · '+ref.pathway)+'</small></button>'}).join('');panel.hidden=!matches.length;});
document.addEventListener('click',event=>{const choice=event.target.closest('[data-medicine-choice]');if(choice){const row=choice.closest('[data-medicine-row]'),input=row.querySelector('[name=medicineName]');input.value=choice.dataset.medicineChoice;input.style.setProperty('color',medicineColourCss(choice.dataset.medicineColour),'important');input.style.fontWeight='700';input.dataset.medicineColour=choice.dataset.medicineColour;let note=row.querySelector('[data-medicine-reference-note]');if(!note){note=document.createElement('details');note.setAttribute('data-medicine-reference-note','');note.className='medicine-reference-details';note.innerHTML='<summary>Classification & verification details</summary><small></small>';input.closest('label').appendChild(note)}note.querySelector('small').textContent=choice.dataset.medicineColour+' · '+choice.dataset.medicinePathway+'. '+choice.dataset.medicineConditions+' Verify exact product and suitability with the RMP; catalogue is reference-only.';note.open=false;note.style.display='block';note.style.marginTop='8px';note.style.padding='8px 12px';note.style.border='1px solid #cbd5e1';note.style.borderRadius='8px';note.style.background='#f8fafc';note.querySelector('summary').style.cursor='pointer';note.querySelector('summary').style.color='#176b67';note.querySelector('summary').style.fontWeight='700';note.querySelector('summary').textContent='Show classification & verification details â–¸';row.querySelector('[data-medicine-suggestions]').hidden=true;input.dispatchEvent(new Event('change',{bubbles:true}));return}if(!event.target.closest('[data-medicine-row]'))document.querySelectorAll('[data-medicine-suggestions]').forEach(panel=>panel.hidden=true);document.querySelectorAll('[data-medicine-reference-note][open]').forEach(details=>{if(!details.contains(event.target))details.open=false});});

document.addEventListener('change',event=>{const input=event.target.closest('[name=medicineName]');if(!input||!window.SahaySetuTelemedicineCatalogue)return;const chosen=input.value.trim();if(!chosen)return;window.SahaySetuTelemedicineCatalogue.search(chosen,30).then(records=>{const record=records.find(item=>String(item.generic_ingredient||'').toLowerCase()===chosen.toLowerCase());if(!record)return;const ref=window.SahaySetuTelemedicineCatalogue.renderReference(record);input.style.setProperty('color',medicineColourCss(ref.colour),'important');input.style.fontWeight='700';input.dataset.medicineColour=ref.colour;let note=input.closest('label')?.querySelector('[data-medicine-reference-note]');if(!note){note=document.createElement('details');note.setAttribute('data-medicine-reference-note','');note.className='medicine-reference-details';note.innerHTML='<summary>Classification & verification details</summary><small></small>';input.closest('label')?.appendChild(note)}if(note){note.querySelector('small').textContent=ref.colourLabel+' · '+ref.pathway+'. '+ref.conditions+' '+ref.disclaimer;note.open=false;}}).catch(()=>{});});
function medicineColourCss(colour){return colour==='GREEN'?'#18794e':colour==='RED'?'#b42318':'#a15c00'}
function medicineRow(){return '<div class="account-list-item" data-medicine-row><div class="form-grid"><label class="medicine-autocomplete">Medicine / generic or brand<input name="medicineName" autocomplete="off" maxlength="160" aria-autocomplete="list" aria-expanded="false"><small class="muted">Search suggestions appear directly below while typing. Verify identity and suitability; manual entry allowed.</small><div class="medicine-suggestions" data-medicine-suggestions role="listbox" hidden></div></label><label>Strength<input name="medicineStrength" maxlength="80"></label><label>Dosage form<input name="medicineForm" maxlength="80" placeholder="Tablet / capsule / syrup etc."></label><label>Route<input name="medicineRoute" maxlength="40" placeholder="Oral / topical etc."></label><label>Frequency<input name="medicineFrequency" maxlength="100"></label><label>Duration<input name="medicineDuration" maxlength="80"></label><label class="wide">Special instructions<input name="medicineInstructions" maxlength="240"></label></div><button type="button" class="btn light small" data-remove-medicine>Remove medicine</button></div>'}
function consultationPayload(form){
 const medicines=[...form.querySelectorAll('[data-medicine-row]')].map(row=>Object.fromEntries([['name','medicineName'],['strength','medicineStrength'],['form','medicineForm'],['route','medicineRoute'],['frequency','medicineFrequency'],['duration','medicineDuration'],['instructions','medicineInstructions']].map(([key,name])=>[key,row.querySelector('[name='+name+']')?.value?.trim()||'']))).filter(m=>m.name);
 return {reference:form.dataset.consultationRef,patientAge:Number(form.elements.patientAge.value),patientSex:form.elements.patientSex.value,history:form.elements.history.value,labReports:form.elements.labReports.value,diagnosis:form.elements.diagnosis.value,summary:form.elements.summary.value,advice:form.elements.advice.value,followUpRequired:form.elements.followUpRequired.value==='yes',followUpDate:form.elements.followUpDate.value||null,followUpInstructions:form.elements.followUpInstructions.value,noMedication:form.elements.noMedication.checked,revisionReason:form.elements.revisionReason?.value||'',prescription:medicines};
}
function consultationEditor(ref,patient={}){
 return '<form class="account-list-item" data-consultation-form data-consultation-ref="'+teleEsc(ref)+'"><h4>Consultation record & prescription</h4><div class="form-grid"><label>Customer age (years)<input name="patientAge" type="number" min="0" max="120" value="'+(patient.patient_age??'')+'" required></label><label>Customer sex<select name="patientSex" required><option value="">Select</option><option value="female" '+(patient.patient_sex==='female'?'selected':'')+'>Female</option><option value="male" '+(patient.patient_sex==='male'?'selected':'')+'>Male</option><option value="other" '+(patient.patient_sex==='other'?'selected':'')+'>Other</option><option value="not_specified" '+(['not_specified','prefer_not_to_say'].includes(patient.patient_sex)?'selected':'')+'>Not specified</option></select></label><label class="wide">Relevant history<textarea name="history" maxlength="3000"></textarea></label><label class="wide">Customer-shown lab / investigation reports (optional)<textarea name="labReports" maxlength="4000" placeholder="Test name, date if known, result, units/reference range if shown, Doctor interpretation. Not platform-verified."></textarea></label><label class="wide">Diagnosis / clinical assessment (optional)<input name="diagnosis" maxlength="1000"></label><label class="wide">Consultation summary / clinical notes (optional)<textarea name="summary" maxlength="5000"></textarea></label><label class="wide">Advice / instructions<textarea name="advice" maxlength="3000"></textarea></label><label>Follow-up required?<select name="followUpRequired"><option value="no">No</option><option value="yes">Yes</option></select></label><label>Suggested follow-up date<input name="followUpDate" type="date"></label><label class="wide">Follow-up instructions<textarea name="followUpInstructions" maxlength="1000"></textarea></label></div><div data-revision-panel hidden><label>Reason for correction (required)<textarea name="revisionReason" maxlength="500"></textarea></label></div><h4>Prescription medicines</h4><label class="wide"><span><input type="checkbox" name="noMedication"> No medication prescribed — advice only</span></label><div data-medicine-list>'+medicineRow()+'</div><button type="button" class="btn light small" data-add-medicine>Add another medicine</button><div class="inline-actions"><button type="submit" class="btn light">Save draft</button><button type="button" class="btn primary" data-complete-consultation>Complete consultation & issue prescription</button><button type="button" class="btn light" data-issue-revision hidden>Issue corrected version</button></div><p class="form-message" data-consultation-message aria-live="polite"></p><div data-prescription-link hidden></div></form>';
}
window.renderDoctorTelemedicine=function(requests,provider){
 const host=document.querySelector('#doctorTelemedicineRequests');if(!host)return;
 const tele=(requests||[]).filter(r=>r.care_type==='video');
 const opdHtml='';
 if(!tele.length){host.innerHTML=opdHtml+'<section class="doctor-video-appointments"><p class="muted">No video appointments assigned yet. Appointments coordinated by SAHAYSETU Admin will appear here.</p></section>';return}
 host.innerHTML=opdHtml+'<section class="doctor-video-appointments"><h5>Video teleconsultations</h5>'+tele.map(r=>{
  if(r.status!=='confirmed')return '<article class="account-list-item" data-doctor-consultation-card="'+teleEsc(r.reference)+'"><b>'+teleEsc(r.patient_name||'Customer')+'</b><p>'+teleEsc(r.reference)+' · '+teleEsc(r.preferred_date||'')+' · '+teleEsc(r.preferred_time||'')+'</p><p>Video teleconsultation · '+teleEsc(String(r.status||'pending').replaceAll('_',' '))+'</p><p class="muted">SAHAYSETU Admin is coordinating this appointment. Consultation tools become available after confirmation.</p></article>';
  const phone=String(r.patient_phone||'').replace(/\D/g,'');
  const patientDetails=[r.patient_age!=null?'Age: '+r.patient_age+' years':'',r.patient_sex?'Sex: '+String(r.patient_sex).replaceAll('_',' '):'',r.patient_weight_kg!=null?'Weight: '+r.patient_weight_kg+' kg':'',r.patient_height_cm!=null?'Height: '+r.patient_height_cm+' cm':''].filter(Boolean).join(' · ');
  const patientAddress=r.patient_address?'<p>Customer address: '+teleEsc(r.patient_address)+'</p>':'';
  const whatsapp=phone.length===10?'https://wa.me/91'+phone:'';
  const acknowledged=!!r.doctor_acknowledged_at,started=!!r.consultation_started_at,ended=!!r.consultation_ended_at;
  const ackDetails=!acknowledged?'<details class="account-list-item"><summary>Doctor telemedicine acknowledgement required · version 2026-11-v1</summary><p>Before contacting the customer: confirm customer identity and suitability of remote consultation; explain video limitations; protect confidentiality; follow applicable prescribing restrictions; advise in-person or emergency care when required; and maintain the clinical record. WhatsApp is a third-party service and SAHAYSETU does not record the call.</p><button type="button" class="btn primary small" data-acknowledge-consultation="'+teleEsc(r.reference)+'">I acknowledge the doctor guidelines</button></details>':'';
  const nextAction=ended?'<button type="button" class="btn light small" data-load-consultation-record>View saved consultation / corrections</button>':started?'<button type="button" class="btn light small" data-resume-consultation>Resume consultation documentation</button>':acknowledged?'<button type="button" class="btn primary small" data-start-consultation="'+teleEsc(r.reference)+'">Call connected — start consultation timer</button>':'<button type="button" class="btn primary small" data-start-consultation="'+teleEsc(r.reference)+'" hidden>Start consultation timer</button>';
  const completionAction=ended?'<span class="status" role="status">Consultation Completed</span>':started?'<button type="button" class="btn primary small" data-end-consultation-card="'+teleEsc(r.reference)+'">Mark Consultation Completed</button>':'';
  return '<article class="account-list-item" data-doctor-consultation-card="'+teleEsc(r.reference)+'"><div><b>'+teleEsc(r.patient_name||'Customer')+'</b><p>'+teleEsc(r.reference)+' · '+teleEsc(r.preferred_date||'')+' · '+teleEsc(r.preferred_time||'')+'</p>'+(patientDetails?'<p>'+teleEsc(patientDetails)+'</p>':'')+patientAddress+'<p>Customer WhatsApp: '+teleEsc(r.patient_phone||'Not provided')+'</p>'+(r.patient_notes?'<p>Reason for consultation: '+teleEsc(r.patient_notes)+'</p>':'')+'</div>'+
   '<a class="btn light small" data-whatsapp-link href="'+(whatsapp||'#')+'" target="_blank" rel="noopener noreferrer" '+(acknowledged&&whatsapp?'':'hidden')+'><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" style="display:inline-block;vertical-align:-4px;margin-right:6px;fill:currentColor"><path d="M12.04 2a9.87 9.87 0 0 0-8.49 14.9L2 22l5.27-1.38A9.96 9.96 0 1 0 12.04 2Zm0 18.2a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.12.82.83-3.04-.2-.31A8.2 8.2 0 1 1 12.04 20.2Zm4.5-6.14c-.25-.12-1.47-.73-1.7-.81-.23-.08-.4-.12-.57.12-.17.25-.65.81-.8.98-.15.16-.3.18-.55.06-.25-.12-1.05-.39-2-.1-.74-.66-1.23-1.48-1.37-1.73-.14-.25-.02-.38.1-.5.11-.1.25-.29.37-.43.12-.15.16-.25.25-.42.08-.16.04-.31-.02-.43-.06-.12-.57-1.37-.78-1.88-.2-.49-.41-.42-.57-.43h-.49c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1s.9 2.43 1.02 2.6c.12.16 1.77 2.7 4.29 3.79.6.26 1.07.41 1.44.52.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.06-.1-.23-.16-.48-.29Z"/></svg><span>Open WhatsApp chat</span></a>'+ackDetails+nextAction+completionAction+
   '<p class="muted">After the customer and doctor connect on WhatsApp video, start the consultation timer here. The timer records actual consultation start and end times; it does not monitor or record the call.</p><div data-consultation-editor hidden>'+consultationEditor(r.reference,r)+'</div></article>';
 }).join('')+'</section>';
};

function teleMsg(form,message,ok=false){const el=form.querySelector('[data-consultation-message]');if(el){el.textContent=message;el.className='form-message '+(ok?'success':'')}}
document.addEventListener('change',event=>{
 if(event.target.name==='noMedication'){
  const form=event.target.closest('[data-consultation-form]');if(!form)return;
  const disabled=event.target.checked,list=form.querySelector('[data-medicine-list]');
  if(list){list.hidden=disabled;list.querySelectorAll('input').forEach(input=>{input.disabled=disabled;if(disabled)input.value=''})}
  const add=form.querySelector('[data-add-medicine]');if(add)add.hidden=disabled;
 }
});
document.addEventListener('click',async event=>{
 const acknowledge=event.target.closest('[data-acknowledge-consultation]');
 if(acknowledge){const ref=acknowledge.dataset.acknowledgeConsultation,card=acknowledge.closest('[data-doctor-consultation-card]');acknowledge.disabled=true;try{const result=await teleApi('/api/v1/account/provider/consultation/acknowledge',{reference:ref,guidelinesVersion:DOCTOR_GUIDELINES_VERSION});const details=acknowledge.closest('details');if(details)details.hidden=true;const wa=card.querySelector('[data-whatsapp-link]');if(wa&&result.whatsappUrl){wa.href=result.whatsappUrl;wa.hidden=false;}const phone=card.querySelector('[data-patient-whatsapp]');if(phone)phone.textContent='Customer WhatsApp: Ready to open';const start=card.querySelector('[data-start-consultation]');if(start)start.hidden=false;}catch(error){acknowledge.disabled=false;alert(error.message)}return}
 const start=event.target.closest('[data-start-consultation]');
 if(start){const ref=start.dataset.startConsultation;start.disabled=true;try{await teleApi('/api/v1/account/provider/consultation/start',{reference:ref});start.hidden=true;const card=start.closest('[data-doctor-consultation-card]');card.querySelector('[data-consultation-editor]').hidden=false;}catch(error){start.disabled=false;alert(error.message)}return}
 const resume=event.target.closest('[data-resume-consultation], [data-load-consultation-record]');
 if(resume){const card=resume.closest('[data-doctor-consultation-card]'),form=card.querySelector('[data-consultation-form]'),ref=form.dataset.consultationRef;resume.disabled=true;try{const data=await teleGet('/api/v1/account/provider/consultation?reference='+encodeURIComponent(ref));populateConsultationForm(form,data);card.querySelector('[data-consultation-editor]').hidden=false;resume.hidden=true;}catch(error){resume.disabled=false;alert(error.message)}return}
 const add=event.target.closest('[data-add-medicine]');if(add){add.closest('form').querySelector('[data-medicine-list]').insertAdjacentHTML('beforeend',medicineRow());return}
 const remove=event.target.closest('[data-remove-medicine]');if(remove){const list=remove.closest('[data-medicine-list]');if(list?.querySelectorAll('[data-medicine-row]').length>1)remove.closest('[data-medicine-row]').remove();return}

 const endConsultation=event.target.closest('[data-end-consultation], [data-end-consultation-card]');
 if(endConsultation){const form=endConsultation.closest('[data-consultation-form]'),ref=form?.dataset.consultationRef||endConsultation.dataset.endConsultationCard;if(!ref)return;if(!confirm('Mark this video consultation as completed?'))return;endConsultation.disabled=true;try{await teleApi('/api/v1/account/provider/consultation/end',{reference:ref});if(form){teleMsg(form,'Consultation marked completed successfully.',true);endConsultation.hidden=true;}else{endConsultation.outerHTML='<span class="status" role="status">Consultation Completed</span>';}window.sahaysetuDoctorRefresh?.();}catch(error){endConsultation.disabled=false;if(form)teleMsg(form,error.message);else alert(error.message)}return}
 const complete=event.target.closest('[data-complete-consultation], [data-issue-revision]');
 if(complete){
  const form=complete.closest('[data-consultation-form]');if(!form.reportValidity())return;
  const payload=consultationPayload(form),isRevision=complete.hasAttribute('data-issue-revision');
  if(isRevision&&!payload.revisionReason.trim()){teleMsg(form,'Enter the reason for this correction.');return}
  complete.disabled=true;
  try{
   const result=await teleApi('/api/v1/account/provider/consultation/complete',payload);
   teleMsg(form,(result.isRevision?'Corrected prescription version ':'Consultation and prescription version ')+result.version+' preserved successfully.',true);
   const panel=form.querySelector('[data-prescription-link]');panel.hidden=false;
   panel.innerHTML='<p><b>Secure customer prescription link · Version '+teleEsc(result.version)+'</b></p><p><a href="'+teleEsc(result.prescriptionLink)+'" target="_blank" rel="noopener noreferrer">Open printable prescription</a></p><button type="button" class="btn light small" data-copy-prescription-link="'+teleEsc(result.prescriptionLink)+'">Copy secure link to share on WhatsApp</button><button type="button" class="btn light small" data-regenerate-prescription-link>Replace secure link</button><button type="button" class="btn light small" data-start-revision>Create correction / revised prescription</button>';
   form.querySelector('[data-complete-consultation]').hidden=true;
   form.querySelector('[data-issue-revision]').hidden=true;
   form.querySelector('[data-revision-panel]').hidden=true;
   form.querySelector('[data-add-medicine]').hidden=true;
   form.querySelectorAll('input,select,textarea').forEach(el=>{el.disabled=true});
   form.querySelectorAll('[data-remove-medicine]').forEach(el=>el.disabled=true);
   form.querySelector('button[type=submit]').hidden=true;
   complete.disabled=false;
  }catch(error){complete.disabled=false;teleMsg(form,error.message)}
  return;
 }
 const regen=event.target.closest('[data-regenerate-prescription-link]');
 if(regen){
  const form=regen.closest('[data-consultation-form]'),ref=form.dataset.consultationRef;regen.disabled=true;
  try{const result=await teleApi('/api/v1/account/provider/prescription-link',{reference:ref});const panel=form.querySelector('[data-prescription-link]');panel.innerHTML='<p><b>Secure prescription link · Version '+teleEsc(result.version)+'</b></p><p><a href="'+teleEsc(result.prescriptionLink)+'" target="_blank" rel="noopener noreferrer">Open printable prescription</a></p><button type="button" class="btn light small" data-copy-prescription-link="'+teleEsc(result.prescriptionLink)+'">Copy secure link to share on WhatsApp</button><button type="button" class="btn light small" data-regenerate-prescription-link>Replace secure link</button><button type="button" class="btn light small" data-start-revision>Create correction / revised prescription</button>';}
  catch(error){teleMsg(form,error.message);regen.disabled=false}return;
 }
 const revise=event.target.closest('[data-start-revision]');
 if(revise){
  const form=revise.closest('[data-consultation-form]');
  form.querySelectorAll('input,select,textarea').forEach(el=>{el.disabled=false});
  form.querySelectorAll('[data-remove-medicine]').forEach(el=>{el.disabled=false});
  const noMedication=form.elements.noMedication.checked;
  const list=form.querySelector('[data-medicine-list]');
  if(list){list.hidden=noMedication;list.querySelectorAll('input').forEach(input=>{input.disabled=noMedication})}
  form.querySelector('[data-add-medicine]').hidden=noMedication;
  form.querySelector('[data-revision-panel]').hidden=false;
  form.elements.revisionReason.required=true;
  revise.hidden=true;
  form.querySelector('[data-issue-revision]').hidden=false;
  return;
 }
 const copy=event.target.closest('[data-copy-prescription-link]');if(copy){const value=copy.dataset.copyPrescriptionLink;try{await navigator.clipboard.writeText(value);copy.textContent='Link copied';}catch{prompt('Copy this secure prescription link',value)}}
});
document.addEventListener('submit',async event=>{
 const form=event.target.closest('[data-consultation-form]');if(!form)return;event.preventDefault();if(!form.reportValidity())return;
 const payload=consultationPayload(form);const save=form.querySelector('button[type=submit]');save.disabled=true;
 try{await teleApi('/api/v1/account/provider/encounter',payload);teleMsg(form,'Draft saved. You can continue the consultation and update this record.',true)}
 catch(error){teleMsg(form,error.message)}finally{save.disabled=false}
});

if(window.sahaysetuDoctorData)window.renderDoctorTelemedicine(window.sahaysetuDoctorData.requests||[],window.sahaysetuDoctorData.provider||null);

;
/* ===== Integrated Doctor Dashboard module: public/doctor-dashboard-bootstrap.js ===== */
(()=>{'use strict';
const $=s=>document.querySelector(s);
const TOKEN_KEY='ss_account_token',USER_KEY='ss_account_user';
let busy=false,refreshing=false;
const headers=()=>({Authorization:'Bearer '+(sessionStorage.getItem(TOKEN_KEY)||'')});
async function request(path,options={}){
 if(!window.DoctorAPI)throw new Error('Doctor services could not be initialized. Refresh and try again.');
 return window.DoctorAPI.request(path,options);
}
function showBoot(title,detail,showLink=true){
 const panel=$('#doctorBootStatus');if(!panel)return;
 panel.hidden=false;panel.querySelector('strong').textContent=title;panel.querySelector('p').textContent=detail;
 const link=panel.querySelector('a');if(link)link.hidden=!showLink;
}
function message(text,ok=false){const el=$('#doctorAccountStatus');if(el){el.textContent=text;el.style.color=ok?'#08765d':'#a32929';}}
window.addEventListener('doctor-availability-loaded',event=>{const metric=$('#doctorScheduleMetric');if(metric)metric.textContent=String(event.detail?.publishedSessions??0);const hint=metric?.closest('.doctor-kpi')?.querySelector('small');if(hint)hint.textContent='Published weekly sessions';});
window.addEventListener('doctor-api-unauthorized',event=>{message(event.detail?.message||'Your Doctor session needs to be verified again. Please sign in again.');});
function setIdentity(user){
 window.sahaysetuAccountUser={...user,display_name:user.display_name||user.name||''};
 window.accountUser=window.sahaysetuAccountUser;
}
function ensureDoctorAccountStyles(){
 if(!document.getElementById('doctorProfilePhotoStyles')){
  const photoStyle=document.createElement('style');photoStyle.id='doctorProfilePhotoStyles';
  photoStyle.textContent='#doctorProfilePhotoControl{margin-top:16px}.doctor-profile-photo-editor{display:flex;align-items:center;gap:16px;padding:16px;border:1px solid #dce8e8;border-radius:14px;background:#fff}.doctor-profile-photo-current{display:grid;place-items:center;flex:0 0 92px;width:92px;height:92px;overflow:hidden;border-radius:50%;background:#e7f3f0;color:#167e78;font-size:24px;font-weight:800}.doctor-profile-photo-current img{width:100%;height:100%;object-fit:cover}.doctor-profile-photo-copy{min-width:0}.doctor-profile-photo-copy>b{color:#193b4c}.doctor-profile-photo-copy p{margin:5px 0 10px;color:#687d8b;font-size:12px;line-height:1.5}.doctor-profile-photo-actions{display:flex;gap:8px;flex-wrap:wrap}.doctor-profile-photo-status{min-height:16px;margin-bottom:0!important}@media(max-width:520px){.doctor-profile-photo-editor{align-items:flex-start;gap:12px;padding:12px}.doctor-profile-photo-current{flex-basis:68px;width:68px;height:68px;font-size:19px}.doctor-profile-photo-actions .btn{min-height:38px}}';
  document.head.append(photoStyle);
 }

 if(document.getElementById('doctorAccountSecurityStyles'))return;
 const style=document.createElement('style');style.id='doctorAccountSecurityStyles';
 style.textContent='#doctorSecurityContent .doctor-account-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:14px}#doctorSecurityContent .doctor-account-tools>.account-list-item{min-width:0;margin:0;padding:16px;border:1px solid #e1e9ee;border-radius:12px;background:#fff}#doctorSecurityContent .doctor-account-tools h4{margin:0 0 8px;color:#18384b}#doctorSecurityContent .doctor-account-tools .muted{font-size:13px;line-height:1.55;color:#687d8b}#doctorSecurityContent .doctor-account-form{display:grid;gap:10px}#doctorSecurityContent .doctor-account-form label{display:grid;gap:5px;font-size:13px;font-weight:650;color:#294657}#doctorSecurityContent .doctor-account-form input{width:100%;min-width:0;padding:10px 12px;border:1px solid #d6e1e8;border-radius:8px;font:inherit}#doctorSecurityContent .doctor-account-form small{color:#687d8b;line-height:1.5}#doctorSecurityContent .doctor-account-tools .form-message{font-size:12px;line-height:1.5;overflow-wrap:anywhere}#doctorSecurityContent .doctor-account-closure{border-color:#ead9d9!important}#doctorSecurityContent .doctor-account-closure button{border-color:#c98a8a;color:#923d3d}@media(max-width:760px){#doctorSecurityContent .doctor-account-tools{grid-template-columns:minmax(0,1fr)}}';
 document.head.append(style);
}
function renderAccount(user){
 const host=$('#doctorSecurityContent');if(!host)return;ensureDoctorAccountStyles();
 host.replaceChildren();
 const card=document.createElement('div');card.className='account-list-item doctor-account-identity';
 const heading=document.createElement('b');heading.textContent='Signed-in account';card.append(heading);
 const fields=[
  ['Name',user.display_name||user.name||'Not available'],
  ['Email',user.email||'Not available'],
  ['Mobile',user.phone||'Not available'],
  ['Email verification',Number(user.email_verified)===1?'Verified':'Pending']
 ];
 for(const [label,value] of fields){const row=document.createElement('p');row.textContent=label+': '+value;card.append(row);}
 const tools=document.createElement('div');tools.className='doctor-account-tools';
 tools.innerHTML='<section class="account-list-item"><h4>Update password</h4><p class="muted">Change the password used to sign in to your SAHAYSETU Doctor account.</p><form id="doctorChangePasswordForm" class="doctor-account-form"><label>Current password<input name="currentPassword" type="password" autocomplete="current-password" required></label><label>New password<input name="newPassword" type="password" autocomplete="new-password" minlength="6" maxlength="128" required></label><label>Confirm new password<input name="confirmPassword" type="password" autocomplete="new-password" minlength="6" maxlength="128" required></label><small>Use 6–128 characters with uppercase, lowercase, a number and a symbol.</small><button type="submit" class="btn primary small">Update password</button><p class="form-message" id="doctorPasswordMessage" role="status" aria-live="polite"></p></form></section><section class="account-list-item"><h4>Download your data</h4><p class="muted">Download a JSON copy of your account and professional profile information, including appointment reference and status details. Customer clinical information is not included in this export.</p><button type="button" class="btn light small" id="doctorDownloadData">Download my data</button><p class="form-message" id="doctorExportMessage" role="status" aria-live="polite"></p></section><section class="account-list-item doctor-account-closure"><h4>Delete account</h4><p class="muted">You can request closure of your Doctor account. SAHAYSETU Admin must review outstanding appointments and clinical-record retention requirements before closure. Your sign-in remains active until Admin completes that review.</p><button type="button" class="btn light small" id="doctorRequestClosure">Request account deletion</button><p class="form-message" id="doctorClosureMessage" role="status" aria-live="polite"></p></section>';
 host.append(card,tools);
 const passwordForm=tools.querySelector('#doctorChangePasswordForm');
 passwordForm?.addEventListener('submit',async event=>{
  event.preventDefault();
  const currentPassword=passwordForm.elements.currentPassword.value;
  const newPassword=passwordForm.elements.newPassword.value;
  const confirmPassword=passwordForm.elements.confirmPassword.value;
  const status=tools.querySelector('#doctorPasswordMessage');
  if(newPassword!==confirmPassword){status.textContent='The new password and confirmation do not match.';return;}
  const submit=passwordForm.querySelector('button[type="submit"]');submit.disabled=true;status.textContent='Updating password…';
  try{
   const result=await request('/api/v1/auth/change-password',{method:'POST',body:JSON.stringify({currentPassword,newPassword})});
   status.textContent=result.message||'Password updated. Please sign in again.';
   passwordForm.reset();
   alert('Password updated successfully. Please sign in again.');
   await signOut();
  }catch(error){status.textContent=error.message;submit.disabled=false;}
 });
 tools.querySelector('#doctorDownloadData')?.addEventListener('click',async event=>{
  const button=event.currentTarget,status=tools.querySelector('#doctorExportMessage');
  button.disabled=true;status.textContent='Preparing your account export…';
  try{
   const response=await fetch('/api/v1/account/export',{headers:headers(),cache:'no-store'});
   if(!response.ok){let detail='Could not download account data ('+response.status+').';try{detail=(await response.json()).message||detail}catch{}throw new Error(detail);}
   const blob=await response.blob(),url=URL.createObjectURL(blob),link=document.createElement('a');
   link.href=url;link.download='sahaysetu-doctor-account-export.json';document.body.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),60000);status.textContent='Your account export has been downloaded.';
  }catch(error){status.textContent=error.message;}finally{button.disabled=false;}
 });
 tools.querySelector('#doctorRequestClosure')?.addEventListener('click',async event=>{
  const button=event.currentTarget,status=tools.querySelector('#doctorClosureMessage');
  if(!confirm('Submit a request to close your Doctor account? Your account will remain active until SAHAYSETU Admin reviews and completes the closure.'))return;
  button.disabled=true;status.textContent='Submitting closure request…';
  try{const result=await request('/api/v1/account/provider/closure-request',{method:'POST',body:'{}'});status.textContent=(result.message||'Closure request submitted.')+(result.requestId?' Reference: '+result.requestId:'');button.textContent='Closure request submitted';}
  catch(error){status.textContent=error.message;button.disabled=false;}
 });
}
async function loadOperationalData(){
 const d=await request('/api/v1/account/provider');
 const provider=d.provider||null,application=d.application||null,requests=Array.isArray(d.requests)?d.requests:[];
 renderDoctorProfilePhoto(provider);
 const noteHost=$('#doctorEncounterForms');
 const noteDrafts=new Map();
 noteHost?.querySelectorAll('[data-encounter-ref]').forEach(form=>{const values={};[...form.elements].forEach(el=>{if(el.name)values[el.name]=el.value;});noteDrafts.set(form.dataset.encounterRef,values);});
 window.sahaysetuDoctorData={provider,requests};
 const approved=!!(provider&&provider.verification_status==='verified'&&Number(provider.is_active)===1);
 const status=$('#providerStatus');
 if(status)status.innerHTML=provider
  ?'<p><b>'+escapeHtml(provider.name||'Doctor profile')+'</b> · '+escapeHtml(provider.locality||'')+'</p><p>Verification: <b>'+escapeHtml(provider.verification_status||'pending')+'</b> · '+(approved?'Public listing active':'Awaiting Admin verification and publication')+'</p>'
  :application
   ?'<p>Legacy application <b>'+escapeHtml(application.reference||'')+'</b> is <b>'+escapeHtml(application.status||'pending')+'</b>. Please contact SAHAYSETU Admin for account/profile updates.</p>'
   :'<p class="notice">Your Doctor account is active, but its professional profile is not linked yet. Please contact SAHAYSETU Admin.</p>';
 const ops=$('#doctorOperations');if(ops)ops.hidden=!approved;
 $('#doctorRequestMetric').textContent=String(requests.length);
 $('#doctorConfirmedMetric').textContent=String(requests.filter(x=>x.status==='confirmed').length);
 $('#doctorScheduleMetric').textContent='—';
 const scheduleHint=$('#doctorScheduleMetric')?.closest('.doctor-kpi')?.querySelector('small');
 if(scheduleHint)scheduleHint.textContent='Open availability to load sessions';
 window.renderDoctorRequests?.(requests);
 window.renderDoctorTelemedicine?.(requests,provider);
 const consults=requests.filter(x=>['in_person','audio'].includes(x.care_type)&&x.status==='confirmed');
 const notes=$('#doctorEncounterForms');
 if(notes){
  notes.innerHTML=consults.length?consults.map(x=>'<form class="encounter-form account-list-item" data-encounter-ref="'+escapeHtml(x.reference)+'"><b>Clinical note · '+escapeHtml(x.reference)+'</b><label>Consultation summary<textarea name="summary" required maxlength="3000"></textarea></label><label>Advice<textarea name="advice" maxlength="2000"></textarea></label><label>Follow-up<input name="followUp" maxlength="500"></label><button type="submit" class="btn primary small">Save clinical note</button><p class="form-message" aria-live="polite"></p></form>').join(''):'<p class="muted">No confirmed consultations need documentation yet.</p>';
  noteHost.querySelectorAll('[data-encounter-ref]').forEach(form=>{const values=noteDrafts.get(form.dataset.encounterRef);if(!values)return;Object.entries(values).forEach(([name,value])=>{const field=form.elements.namedItem(name);if(field)field.value=value;});});
 }
 const list=$('#providerRequests');if(list)list.textContent=requests.length?requests.length+' assigned appointment/service requests.':'No assigned requests yet.';
 const statusLine=$('#doctorWorkspaceRefreshStatus');if(statusLine)statusLine.textContent='Updated just now · operational data refreshed';

}
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderDoctorProfilePhoto(provider){
 const host=$('#doctorProfilePhotoControl');if(!host)return;
 const photo=provider?.profile_photo_data||provider?.profile_photo_url||'';
 const initials=String(provider?.name||'Doctor').trim().split(/\\s+/).map(x=>x[0]||'').slice(0,2).join('').toUpperCase();
 host.innerHTML='<div class="doctor-profile-photo-editor"><div class="doctor-profile-photo-current">'+(photo?'<img src="'+escapeHtml(photo)+'" alt="Doctor profile photo">':'<span aria-hidden="true">'+escapeHtml(initials||'DR')+'</span>')+'</div><div class="doctor-profile-photo-copy"><b>Profile photo</b><p>Upload or replace the photo shown on your public Doctor profile and appointment cards. Your photo is cropped and compressed before saving.</p><div class="doctor-profile-photo-actions"><button type="button" class="btn primary small" data-doctor-profile-photo-upload>'+(photo?'Change photo':'Upload photo')+'</button>'+(photo?'<button type="button" class="btn light small" data-doctor-profile-photo-remove>Remove photo</button>':'')+'</div><p class="doctor-profile-photo-status" data-doctor-profile-photo-status role="status"></p></div></div>';
}
async function cropDoctorWorkspacePhoto(file){
 if(!file||(!file.type.startsWith('image/')&&!/\\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name||'')))throw Error('The selected file is not a supported image. Please choose a JPG, PNG or WebP photo.');
 if(file.size>12*1024*1024)throw Error('Original photo must be 12 MB or smaller.');
 let img;
 try{
  if(typeof createImageBitmap==='function')img=await createImageBitmap(file);
 }catch(_){}
 if(!img){
  img=await new Promise((resolve,reject)=>{
   const image=new Image(),url=URL.createObjectURL(file),timer=setTimeout(()=>{URL.revokeObjectURL(url);reject(Error('Photo loading timed out. Please choose a JPG or PNG image and try again.'))},15000);
   image.onload=()=>{clearTimeout(timer);URL.revokeObjectURL(url);resolve(image)};
   image.onerror=()=>{clearTimeout(timer);URL.revokeObjectURL(url);reject(Error('This image format could not be opened. Please choose a JPG or PNG image.'))};
   image.src=url;
  });
 }
 if(!img||!img.width||!img.height)throw Error('The selected photo has no readable image data. Please choose another photo.');
 return new Promise(resolve=>{
  let zoom=1,rotation=0,offsetX=0,offsetY=0,drag=null;
  const modal=document.createElement('div');modal.className='doctor-own-photo-modal';modal.style.cssText='position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:14px;background:#102a36cc;font:16px system-ui;color:#173d50';
  modal.innerHTML='<section style="background:#fff;width:min(100%,460px);max-height:96dvh;overflow:auto;border-radius:18px;padding:20px;box-shadow:0 20px 70px #0005"><h2 style="margin:0 0 8px">Position profile photo</h2><p style="color:#526773;margin:6px 0 14px">Drag to move the image. Zoom to frame your face. The circle shows how it appears on patient cards.</p><div class="doctor-own-photo-stage" style="width:min(80vw,320px);height:min(80vw,320px);margin:14px auto;overflow:hidden;touch-action:none;border:2px solid #16877f;border-radius:12px;position:relative;background:#edf4f5"><canvas width="512" height="512" style="width:100%;height:100%;display:block"></canvas><div style="position:absolute;inset:0;border:2px dashed #fff;border-radius:50%;pointer-events:none;box-shadow:0 0 0 100vmax #0002"></div></div><div style="display:flex;align-items:center;gap:10px;margin:12px 0"><label style="flex:1">Zoom <input class="doctor-own-photo-zoom" type="range" min="1" max="3" step=".01" value="1" style="width:100%"></label><button type="button" class="doctor-own-photo-rotate">Rotate 90°</button></div><p class="doctor-own-photo-status" role="status" style="min-height:20px;color:#a22"></p><div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap"><button type="button" class="doctor-own-photo-cancel">Cancel</button><button type="button" class="doctor-own-photo-reset">Reset position</button><button type="button" class="doctor-own-photo-save" style="background:#16877f;color:#fff">Save cropped photo</button></div></section>';
  document.body.append(modal);
  const canvas=modal.querySelector('canvas'),ctx=canvas.getContext('2d'),stage=modal.querySelector('.doctor-own-photo-stage'),slider=modal.querySelector('.doctor-own-photo-zoom'),status=modal.querySelector('.doctor-own-photo-status');
  function draw(){ctx.clearRect(0,0,512,512);ctx.fillStyle='#fff';ctx.fillRect(0,0,512,512);ctx.save();ctx.translate(256+offsetX,256+offsetY);ctx.rotate(rotation*Math.PI/180);const scale=Math.max(512/img.width,512/img.height)*zoom;ctx.drawImage(img,-img.width*scale/2,-img.height*scale/2,img.width*scale,img.height*scale);ctx.restore()}
  function finish(value){modal.remove();resolve(value)}
  stage.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,ox:offsetX,oy:offsetY};stage.setPointerCapture(e.pointerId)});
  stage.addEventListener('pointermove',e=>{if(!drag)return;const r=stage.getBoundingClientRect();offsetX=drag.ox+(e.clientX-drag.x)*512/r.width;offsetY=drag.oy+(e.clientY-drag.y)*512/r.height;draw()});
  stage.addEventListener('pointerup',()=>drag=null);stage.addEventListener('pointercancel',()=>drag=null);
  slider.addEventListener('input',()=>{zoom=Number(slider.value);draw()});
  modal.querySelector('.doctor-own-photo-rotate').onclick=()=>{rotation=(rotation+90)%360;offsetX=0;offsetY=0;draw()};
  modal.querySelector('.doctor-own-photo-reset').onclick=()=>{zoom=1;rotation=0;offsetX=0;offsetY=0;slider.value='1';draw()};
  modal.querySelector('.doctor-own-photo-cancel').onclick=()=>finish(null);
  modal.querySelector('.doctor-own-photo-save').onclick=async e=>{const btn=e.currentTarget;btn.disabled=true;status.textContent='Compressing cropped photo…';try{let blob=null;for(let quality=.86;quality>=.3;quality-=.07){blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',quality));if(blob&&blob.size<=40000)break}if(!blob||blob.size>40000)throw Error('Could not compress photo under 40 KB. Choose another image.');const data=await new Promise((r,j)=>{const reader=new FileReader();reader.onload=()=>r(reader.result);reader.onerror=()=>j(Error('Cropped photo could not be read.'));reader.readAsDataURL(blob)});finish(data)}catch(error){status.textContent=error.message;btn.disabled=false}};
  draw();
 });
}
async function saveDoctorProfilePhoto(button,remove=false){
 const host=$('#doctorProfilePhotoControl');
 const status=host?.querySelector('[data-doctor-profile-photo-status]');
 if(!host||!status)return;
 if(remove){
  if(!confirm('Remove your profile photo?'))return;
  button.disabled=true;status.textContent='Removing photo…';
  try{
   await request('/api/v1/account/provider/profile-photo',{method:'PATCH',body:JSON.stringify({profilePhotoData:''})});
   await loadOperationalData();
   const next=$('#doctorProfilePhotoControl [data-doctor-profile-photo-status]');
   if(next)next.textContent='Profile photo removed.';
  }catch(error){status.textContent='Photo could not be removed: '+error.message;button.disabled=false;}
  return;
 }
 // Keep the native file input mounted until the selected file has been read.
 // Some Android document providers dispatch input/change after the chooser closes;
 // removing the element immediately can discard the selected File on some builds.
 const picker=document.createElement('input');
 picker.type='file';picker.accept='image/*';picker.setAttribute('aria-label','Choose Doctor profile photo');
 picker.style.cssText='position:fixed;left:-10000px;top:0;width:1px;height:1px;opacity:0;z-index:-1';
 document.body.append(picker);
 let finished=false,processing=false;
 const cleanup=()=>{picker.removeEventListener('input',onSelected);picker.removeEventListener('change',onSelected);picker.remove();};
 const onSelected=async()=>{
  if(finished||processing)return;
  const file=picker.files&&picker.files[0];
  if(!file)return;
  processing=true;finished=true;
  status.textContent='Photo selected. Preparing the crop editor…';
  try{
   const profilePhotoData=await window.SahaysetuProfilePhoto.crop(file);
   if(!profilePhotoData){status.textContent='Photo editing cancelled.';return;}
   button.disabled=true;status.textContent='Saving cropped photo…';
   await request('/api/v1/account/provider/profile-photo',{method:'PATCH',body:JSON.stringify({profilePhotoData})});
   await loadOperationalData();
   const next=$('#doctorProfilePhotoControl [data-doctor-profile-photo-status]');
   if(next)next.textContent='Profile photo saved successfully.';
  }catch(error){
   status.textContent='Photo could not be processed: '+(error.message||'Please choose another image.');
   button.disabled=false;
  }finally{cleanup();}
 };
 picker.addEventListener('input',onSelected);
 picker.addEventListener('change',onSelected);
 try{
  // click() is the most compatible path for Android Chrome's document providers.
  picker.click();
  status.textContent='Choose a photo. The crop editor will open when selection returns.';
 }catch(error){
  cleanup();status.textContent='Your browser could not open the photo picker. Please try again.';
 }
}
async function refresh(){if(refreshing)return;refreshing=true;const statusLine=$('#doctorWorkspaceRefreshStatus');try{await loadOperationalData();message('Your Doctor workspace is up to date.',true);if(statusLine)statusLine.textContent='Updated just now · operational data refreshed'}catch(e){message('Workspace data refresh failed: '+e.message);if(statusLine)statusLine.textContent='Appointments could not be refreshed: '+e.message}finally{refreshing=false}}
window.sahaysetuDoctorRefresh=refresh;
async function signOut(){
 const token=sessionStorage.getItem(TOKEN_KEY);
 try{if(token)await fetch('/api/v1/auth/logout',{method:'POST',headers:{Authorization:'Bearer '+token},cache:'no-store'})}catch{}
 sessionStorage.removeItem(TOKEN_KEY);sessionStorage.removeItem(USER_KEY);
 window.sahaysetuAccountUser=null;window.accountUser=null;window.doctorSignOut=null;
 fetch('/?public_refresh='+Date.now(),{credentials:'omit',cache:'no-store'}).catch(()=>{});
 location.replace('/#join');
}
async function boot(){
 if(busy)return;busy=true;
 const token=sessionStorage.getItem(TOKEN_KEY);
 if(!token){showBoot('Doctor sign-in required','Your secure sign-in session was not found. Please return to Doctor access.');busy=false;return}
 showBoot('Verifying Doctor access','Checking your secure session with SAHAYSETU.');
 try{
  const auth=await request('/api/v1/auth/me');
  if(auth.user?.role!=='doctor')throw new Error('This account is not authorised for the Doctor workspace.');
  setIdentity(auth.user);
  renderAccount(auth.user);
  const root=$('#doctorWorkspaceRoot');if(root)root.hidden=false;
  showBoot('Opening your Doctor workspace','Your secure session is verified.',false);
  window.doctorSignOut=signOut;
  $('#doctorSignOut')?.addEventListener('click',signOut);
  $('#refreshDoctorWorkspace')?.addEventListener('click',refresh);
  window.activateDoctorPortal?.();
  const welcome=$('#doctorWelcome');if(welcome)welcome.textContent='Welcome, '+(auth.user.display_name||auth.user.name||'Doctor');
  $('#doctorBootStatus').hidden=true;
  await refresh();
 }catch(error){
  showBoot('Doctor sign-in could not be verified',error.message);
  if(/not authorised|sign in|session/i.test(error.message)){
   sessionStorage.removeItem(TOKEN_KEY);sessionStorage.removeItem(USER_KEY);
  }
 }finally{busy=false}
}
// Capture Doctor photo actions at document level so workspace reparenting or
// other dashboard click handlers cannot swallow the upload entry-point.
document.addEventListener('click',event=>{
 const target=event.target instanceof Element?event.target:null;
 const upload=target?.closest('#doctorProfilePhotoControl [data-doctor-profile-photo-upload]');
 if(upload){event.preventDefault();event.stopImmediatePropagation();void saveDoctorProfilePhoto(upload,false);return;}
 const remove=target?.closest('#doctorProfilePhotoControl [data-doctor-profile-photo-remove]');
 if(remove){event.preventDefault();event.stopImmediatePropagation();void saveDoctorProfilePhoto(remove,true);}
},true);
document.addEventListener('submit',async event=>{
 const form=event.target;
 const encounter=form.closest('[data-encounter-ref]');if(encounter){event.preventDefault();const button=form.querySelector('[type=submit]');button.disabled=true;try{const payload=Object.fromEntries(new FormData(form));payload.reference=form.dataset.encounterRef;await request('/api/v1/account/provider/encounter',{method:'POST',body:JSON.stringify(payload)});form.querySelector('.form-message').textContent='Clinical note saved.'}catch(e){form.querySelector('.form-message').textContent=e.message}finally{button.disabled=false}}
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
else queueMicrotask(boot);
})();
