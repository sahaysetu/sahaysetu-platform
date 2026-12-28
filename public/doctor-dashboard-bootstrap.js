(()=>{'use strict';
const $=s=>document.querySelector(s);
const TOKEN_KEY='ss_account_token',USER_KEY='ss_account_user';
let busy=false,refreshing=false;
const headers=()=>({Authorization:'Bearer '+(sessionStorage.getItem(TOKEN_KEY)||'')});
async function request(path,options={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch(path,{...options,cache:'no-store',signal:options.signal||controller.signal,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...headers(),...(options.headers||{})}});
  let data={};try{data=await response.json()}catch{throw new Error('The server returned an unreadable response ('+response.status+').')}
  if(!response.ok||data?.ok===false)throw new Error(data.message||'Request failed ('+response.status+').');
  return data;
 }catch(error){if(error.name==='AbortError')throw new Error('The server did not respond in time. Check your connection and retry.');throw error}
 finally{clearTimeout(timer)}
}
function showBoot(title,detail,showLink=true){
 const panel=$('#doctorBootStatus');if(!panel)return;
 panel.hidden=false;panel.querySelector('strong').textContent=title;panel.querySelector('p').textContent=detail;
 const link=panel.querySelector('a');if(link)link.hidden=!showLink;
}
function message(text,ok=false){const el=$('#doctorAccountStatus');if(el){el.textContent=text;el.style.color=ok?'#08765d':'#a32929';}}
function setIdentity(user){
 window.sahaysetuAccountUser={...user,display_name:user.display_name||user.name||''};
 window.accountUser=window.sahaysetuAccountUser;
}
async function loadOperationalData(){
 const d=await request('/api/v1/account/provider');
 const provider=d.provider||null,application=d.application||null,requests=Array.isArray(d.requests)?d.requests:[];
 const noteHost=$('#doctorEncounterForms');
 const noteDrafts=new Map();
 noteHost?.querySelectorAll('[data-encounter-ref]').forEach(form=>{const values={};[...form.elements].forEach(el=>{if(el.name)values[el.name]=el.value;});noteDrafts.set(form.dataset.encounterRef,values);});
 window.sahaysetuDoctorData={provider,requests};
 const approved=!!(provider&&provider.verification_status==='verified'&&Number(provider.is_active)===1);
 const status=$('#providerStatus');
 const profile=$('#doctorProviderApplication');
 if(profile){if(status&&!profile.contains(status))profile.append(status);const applicationForm=$('#providerApplyForm');if(applicationForm&&!profile.contains(applicationForm))profile.append(applicationForm);}
 if(status)status.innerHTML=provider
  ?'<p><b>'+escapeHtml(provider.name||'Doctor profile')+'</b> · '+escapeHtml(provider.locality||'')+'</p><p>Verification: <b>'+escapeHtml(provider.verification_status||'pending')+'</b> · '+(approved?'Public listing active':'Not publicly listed')+'</p>'
  :application
   ?'<p>Application <b>'+escapeHtml(application.reference||'')+'</b> is <b>'+escapeHtml(application.status||'pending')+'</b>. Public listing remains unavailable until Admin approval and activation.</p>'
   :'<p class="notice">Your Doctor account is active. Complete the professional application below for Admin review.</p>';
 const form=$('#providerApplyForm');if(form){form.hidden=!!provider||!!application;form.querySelectorAll('[name=specialty],[name=qualification],[name=registration],[name=experienceYears]').forEach(x=>x.required=true);}
 const ops=$('#doctorOperations');if(ops)ops.hidden=!approved;
 $('#doctorRequestMetric').textContent=String(requests.length);
 $('#doctorConfirmedMetric').textContent=String(requests.filter(x=>x.status==='confirmed').length);
 $('#doctorScheduleMetric').textContent='…';
 try{
  const schedule=await request('/api/v1/account/provider/config');
  const published=Array.isArray(schedule.items)?schedule.items:[];
  $('#doctorScheduleMetric').textContent=String(published.length);
  const scheduleHint=$('#doctorScheduleMetric')?.closest('.doctor-kpi')?.querySelector('small');
  if(scheduleHint)scheduleHint.textContent='Published weekly sessions';
 }catch(error){
  $('#doctorScheduleMetric').textContent='—';
  const scheduleHint=$('#doctorScheduleMetric')?.closest('.doctor-kpi')?.querySelector('small');
  if(scheduleHint)scheduleHint.textContent='Schedule unavailable · retry';
 }
 window.renderDoctorRequests?.(requests);
 window.renderDoctorTelemedicine?.(requests,provider);
 const consults=requests.filter(x=>['in_person','video'].includes(x.care_type)&&x.status==='confirmed');
 const notes=$('#doctorEncounterForms');
 if(notes){
  notes.innerHTML=consults.length?consults.map(x=>'<form class="encounter-form account-list-item" data-encounter-ref="'+escapeHtml(x.reference)+'"><b>Clinical note · '+escapeHtml(x.reference)+'</b><label>Consultation summary<textarea name="summary" required maxlength="3000"></textarea></label><label>Advice<textarea name="advice" maxlength="2000"></textarea></label><label>Follow-up<input name="followUp" maxlength="500"></label><button type="submit" class="btn primary small">Save clinical note</button><p class="form-message" aria-live="polite"></p></form>').join(''):'<p class="muted">No confirmed consultations need documentation yet.</p>';
  noteHost.querySelectorAll('[data-encounter-ref]').forEach(form=>{const values=noteDrafts.get(form.dataset.encounterRef);if(!values)return;Object.entries(values).forEach(([name,value])=>{const field=form.elements.namedItem(name);if(field)field.value=value;});});
 }
 const list=$('#providerRequests');if(list)list.textContent=requests.length?requests.length+' assigned appointment/service requests.':'No assigned requests yet.';
 const statusLine=$('#doctorWorkspaceRefreshStatus');if(statusLine)statusLine.textContent='Updated just now · operational data refreshed';
 if(!approved&&form)form.hidden=!!provider||!!application;
}
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function refresh(){if(refreshing)return;refreshing=true;try{await loadOperationalData();message('Your Doctor workspace is up to date.',true)}catch(e){message('Workspace opened, but data refresh failed: '+e.message)}finally{refreshing=false}}
async function signOut(){
 const token=sessionStorage.getItem(TOKEN_KEY);
 try{if(token)await fetch('/api/v1/auth/logout',{method:'POST',headers:{Authorization:'Bearer '+token},cache:'no-store'})}catch{}
 sessionStorage.removeItem(TOKEN_KEY);sessionStorage.removeItem(USER_KEY);
 window.sahaysetuAccountUser=null;window.accountUser=null;window.doctorSignOut=null;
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
  const root=$('#doctorWorkspaceRoot');if(root)root.hidden=false;
  $('#doctorWelcome').textContent='Welcome, '+(auth.user.display_name||auth.user.name||'Doctor');
  showBoot('Opening your Doctor workspace','Your secure session is verified.',false);
  window.doctorSignOut=signOut;
  $('#doctorSignOut')?.addEventListener('click',signOut);
  $('#refreshDoctorWorkspace')?.addEventListener('click',refresh);
  window.activateDoctorPortal?.();
  $('#doctorBootStatus').hidden=true;
  await refresh();
 }catch(error){
  showBoot('Doctor sign-in could not be verified',error.message);
  if(/not authorised|sign in|session/i.test(error.message)){
   sessionStorage.removeItem(TOKEN_KEY);sessionStorage.removeItem(USER_KEY);
  }
 }finally{busy=false}
}
document.addEventListener('submit',async event=>{
 const form=event.target;
 if(form.id==='providerApplyForm'){
  event.preventDefault();const button=form.querySelector('[type=submit]');button.disabled=true;
  try{const result=await request('/api/v1/account/applications',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(form)))});message('Application submitted successfully. Reference: '+result.reference+'. Your account remains signed in so you can return to this workspace and check the review status. Public Doctor features stay locked until Admin approval and activation.',true);form.hidden=true;await refresh();}
  catch(e){const status=$('#providerApplyMessage');if(status)status.textContent=e.message}
  finally{button.disabled=false}
 }
 const encounter=form.closest('[data-encounter-ref]');if(encounter){event.preventDefault();const button=form.querySelector('[type=submit]');button.disabled=true;try{const payload=Object.fromEntries(new FormData(form));payload.reference=form.dataset.encounterRef;await request('/api/v1/account/provider/encounter',{method:'POST',body:JSON.stringify(payload)});form.querySelector('.form-message').textContent='Clinical note saved.'}catch(e){form.querySelector('.form-message').textContent=e.message}finally{button.disabled=false}}
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
else queueMicrotask(boot);
})();