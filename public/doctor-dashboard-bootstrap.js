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
function renderAccount(user){
 const host=$('#doctorSecurityContent');if(!host)return;
 host.replaceChildren();
 const card=document.createElement('div');card.className='account-list-item';
 const heading=document.createElement('b');heading.textContent='Signed-in account';
 card.append(heading);
 const fields=[
  ['Name',user.display_name||user.name||'Not available'],
  ['Email',user.email||'Not available'],
  ['Mobile',user.phone||'Not available'],
  ['Email verification',Number(user.email_verified)===1?'Verified':'Pending']
 ];
 for(const [label,value] of fields){
  const row=document.createElement('p');row.textContent=label+': '+value;card.append(row);
 }
 host.append(card);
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
async function refresh(){if(refreshing)return;refreshing=true;const statusLine=$('#doctorWorkspaceRefreshStatus');try{await loadOperationalData();message('Your Doctor workspace is up to date.',true);if(statusLine)statusLine.textContent='Updated just now · operational data refreshed'}catch(e){message('Workspace data refresh failed: '+e.message);if(statusLine)statusLine.textContent='Appointments could not be refreshed: '+e.message}finally{refreshing=false}}
window.sahaysetuDoctorRefresh=refresh;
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
document.addEventListener('submit',async event=>{
 const form=event.target;
 const encounter=form.closest('[data-encounter-ref]');if(encounter){event.preventDefault();const button=form.querySelector('[type=submit]');button.disabled=true;try{const payload=Object.fromEntries(new FormData(form));payload.reference=form.dataset.encounterRef;await request('/api/v1/account/provider/encounter',{method:'POST',body:JSON.stringify(payload)});form.querySelector('.form-message').textContent='Clinical note saved.'}catch(e){form.querySelector('.form-message').textContent=e.message}finally{button.disabled=false}}
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
else queueMicrotask(boot);
})();