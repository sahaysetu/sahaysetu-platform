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
 const host=$('#doctorSecurityContent');if(!host)return;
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