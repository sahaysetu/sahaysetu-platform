(()=>{'use strict';
const $=s=>document.querySelector(s),TOKEN='ss_account_token',USER='ss_account_user';
let token=sessionStorage.getItem(TOKEN),user=null,orders=[],labDetailFilter='',refreshing=false,timer=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const headers=()=>token?({Authorization:'Bearer '+token}):({});
async function api(path,options={}){const r=await fetch(path,{...options,cache:'no-store',headers:{...(options.body?{'Content-Type':'application/json'}:{}),...headers(),...(options.headers||{})}});let d={};try{d=await r.json()}catch{throw Error('Unexpected server response.')}if(!r.ok||d.ok===false)throw Error(d.message||'Request failed ('+r.status+').');return d}
function notice(id,text,ok=false){const e=$(id);if(e){e.textContent=text;e.className='lab-auth-message '+(ok?'success':'error')}}
document.addEventListener('submit',async e=>{
 const form=e.target;
 if(!form||form.id!=='laboratoryApplyForm')return;
 e.preventDefault();
 const button=form.querySelector('button[type="submit"],button:not([type])');
 if(button){button.disabled=true;button.textContent='Submitting application…'}
 notice('#laboratoryApplyMessage','Sending your application to SAHAYSETU Admin…');
 try{
  const payload=Object.fromEntries(new FormData(form));
  const result=await api('/api/v1/account/applications',{method:'POST',body:JSON.stringify(payload)});
  notice('#laboratoryApplyMessage','Application submitted successfully. Reference: '+result.reference+'. Admin review and activation are now required.',true);
  form.hidden=true;
  await refresh();
 }catch(error){
  notice('#laboratoryApplyMessage','Application was not submitted: '+(error?.message||'Please try again.'));
 }finally{
  if(button){button.disabled=false;button.textContent='Submit laboratory application'}
 }
},true);
function authView(view){$('#labAuthRoot').hidden=false;$('#laboratoryRoot').hidden=true;$('#labBootStatus').hidden=true;$('#labLoginForm').hidden=view!=='login';$('#labRegisterForm').hidden=view!=='register';$('#labForgotForm').hidden=view!=='forgot';$('#labShowLogin').setAttribute('aria-pressed',String(view==='login'));$('#labShowRegister').setAttribute('aria-pressed',String(view==='register'));$('#labAuthTitle').textContent=view==='register'?'Create laboratory account':view==='forgot'?'Password recovery':'Laboratory sign in';$('#labAuthDescription').textContent=view==='register'?'Create an account for your diagnostic laboratory. Admin review is required before publication.':view==='forgot'?'Request a password reset through independent identity verification.':'Sign in to manage your diagnostic centre’s orders and operations.'}
function showPage(name){const labels={overview:['Overview','Your laboratory operations at a glance.'],orders:['Patient orders','Review bookings, patient details and sample-to-report progress.'],schedule:['Published schedules','View the operating schedules published by SAHAYSETU Admin.'],analytics:['Analytics','Patient-wise, date-wise and test-wise order volumes.'],application:['Profile & verification','Manage your facility details and application status.'],security:['Account security','Update your registered details and password.']};const [title,sub]=labels[name]||labels.overview;$('#labPageTitle').textContent=title;$('#labPageSubtitle').textContent=sub;document.querySelectorAll('[data-lab-panel]').forEach(x=>x.hidden=x.dataset.labPanel!==name);document.querySelectorAll('[data-lab-view]').forEach(x=>x.classList.toggle('active',x.dataset.labView===name));}
async function loadLaboratoryScheduleReadOnly(){
 const target=$('#laboratoryPublishedScheduleContent');if(!target)return;
 try{
  const d=await api('/api/v1/account/provider/diagnostic-schedule');
  target.innerHTML=(d.items||[]).map(x=>{
   const sessions=(x.sessions||[]).map(y=>{const day=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][Number(y.weekday)]||'Day';const start=String(Math.floor(y.start_minute/60)).padStart(2,'0')+':'+String(y.start_minute%60).padStart(2,'0');const end=String(Math.floor(y.end_minute/60)).padStart(2,'0')+':'+String(y.end_minute%60).padStart(2,'0');return '<li>'+day+' · '+start+'–'+end+' · '+y.slot_minutes+' minute slots</li>'}).join('');
   const closed=(x.closedDates||[]).map(y=>esc(y.exception_date)).join(', ');
   return '<article class="account-section"><h3>'+(x.collection_method==='visit'?'Centre Visit':'Home Collection')+' · revision '+esc(x.revision)+'</h3><p>Effective '+esc(x.effective_from)+' to '+esc(x.effective_to||'No end date')+'</p><ul>'+sessions+'</ul><p>Closed dates: '+(closed||'None recorded')+'</p></article>';
  }).join('')||'<p class="muted">Admin has not published a schedule for this method yet.</p>';
 }catch(e){target.textContent='Published schedules could not be loaded: '+e.message}
}
let labDiagnosticOrders=[];
function renderLaboratoryDashboard(items){
 const expandedRef=$('#diagnosticOrders')?.querySelector('.lab-order-card[open]')?.dataset.orderRef||'';
 labDiagnosticOrders=items||[];
 const search=$('#labOrderSearch'),sort=$('#labOrderSort'),grid=$('#diagnosticOrders');
 if(!grid)return;
 const q=(search?.value||'').trim().toLowerCase();
 const rows=[...labDiagnosticOrders].filter(o=>[o.patient_name,o.patient_user_id,o.request_ref,o.patient_phone,o.preferred_date,o.preferred_time,o.tracking_status,o.sample_status,o.request_status,o.collection_method,...(o.items||[]).map(x=>x.test_name_snapshot),o.package_name].join(' ').toLowerCase().includes(q));
 const mode=sort?.value||'latest';
 rows.sort((a,b)=>mode==='oldest'?String(a.created_at||a.updated_at||'').localeCompare(String(b.created_at||b.updated_at||'')):mode==='patient'?String(a.patient_name||'').localeCompare(String(b.patient_name||'')):String(b.updated_at||'').localeCompare(String(a.updated_at||'')));
 const counts={total:labDiagnosticOrders.length,unpaid:labDiagnosticOrders.filter(x=>x.cash_payment_status!=='paid').length,processing:labDiagnosticOrders.filter(x=>['sample_received','sampling_done','processing'].includes(x.tracking_status||x.sample_status)).length,ready:labDiagnosticOrders.filter(x=>(x.tracking_status||x.sample_status)==='report_ready').length};
 $('#labOrderSummary').innerHTML=[['Total orders',counts.total,'all'],['Cash pending',counts.unpaid,'unpaid'],['In progress',counts.processing,'processing'],['Reports ready',counts.ready,'ready']].map(x=>'<button type="button" class="lab-kpi lab-kpi-clickable" data-lab-kpi="'+x[2]+'"><span>'+x[0]+'</span><b>'+x[1]+'</b><small>View orders →</small></button>').join('');if(!$('#labDetailToolbar'))$('#labOrderSummary').insertAdjacentHTML('afterend','<div id="labDetailToolbar" class="lab-detail-toolbar" hidden><div><b id="labDetailTitle">Orders</b><small>Matching laboratory records</small></div><button type="button" class="btn light small" id="labDetailClose">× Close</button></div>');const filteredRows=rows.filter(o=>!labDetailFilter||labDetailFilter==='all'||(labDetailFilter==='unpaid'?o.cash_payment_status!=='paid':labDetailFilter==='processing'?['sample_received','sampling_done','processing'].includes(o.tracking_status||o.sample_status):(o.tracking_status||o.sample_status)==='report_ready'));$('#labDetailToolbar').hidden=!labDetailFilter;$('#labDetailTitle').textContent=({all:'All orders',unpaid:'Cash pending orders',processing:'Orders in progress',ready:'Reports ready'})[labDetailFilter]||'Orders';
 const labels={requested:'Awaiting collection / visit',accepted:'Booking confirmed',en_route:'Agent en route',arrived:'Agent arrived',sample_collected:'Sample collected',sample_received:'Sample received at laboratory',sampling_done:'Samples collected',processing:'Test in progress',test_done:'Test done',report_ready:'Report ready'};
 grid.innerHTML=filteredRows.map(o=>{
  const status=o.tracking_status||o.sample_status||'requested',tests=(o.items||[]).map(x=>x.test_name_snapshot).filter(Boolean),method=o.collection_method==='home'?'Home collection':'Centre Visit';
  let next=null,nextLabel='';
  if(o.collection_method==='home'){next={sample_collected:'sample_received',sample_received:'processing',processing:'test_done',test_done:'report_ready'}[status];nextLabel={sample_received:'Confirm sample received',processing:'Start laboratory testing',test_done:'Mark test done',report_ready:'Mark report ready'}[next]||''}
  else{next={requested:o.cash_payment_status==='paid'?'sampling_done':null,sampling_done:'processing',processing:'test_done',test_done:'report_ready'}[status];nextLabel={sampling_done:'Confirm sample collected',processing:'Start laboratory testing',test_done:'Mark test done',report_ready:'Mark report ready'}[next]||''}
  if(o.request_status==='completed')next=null;
  const bookingState=o.request_status==='completed'?'Booking completed · read-only':status==='report_ready'?'Report ready · awaiting Admin completion':'Booking '+String(o.request_status||'pending').replaceAll('_',' ');
  const patientId=o.patient_user_id||'Guest / unlinked account';
  let agent='<p class="muted">Collection agent: not assigned yet</p>';
  if(o.collection_method==='home')agent='<div class="lab-agent-status"><b>Collection Agent assigned</b><p>'+esc(o.collection_agent_name||'Awaiting manual admin assignment')+' · '+esc((o.collection_agent_status||'unassigned').replaceAll('_',' '))+'</p><p>Assignment: '+esc((o.collection_agent_assignment||'pending').replaceAll('_',' '))+'</p>'+(o.collection_agent_note?'<p>'+esc(o.collection_agent_note)+'</p>':'')+'</div>';
  let cash=o.cash_payment_status==='paid'?'<p class="report-ready"><b>Cash received</b> · '+esc(o.cash_paid_at||'')+' · confirmed by '+esc(o.cash_paid_by_role||'authorised account')+'</p>':(o.collection_method==='visit'?'<label class="lab-cash-confirm"><input type="checkbox" data-cash-payment-confirm="1" data-cash-payment-ref="'+esc(o.request_ref)+'"> <b>Confirm exact cash amount received at laboratory: ₹'+(Number(o.final_price_paise_snapshot||0)/100).toFixed(2)+'</b></label><p class="muted">Only confirm after the patient has paid the exact booked amount at the laboratory counter.</p>':'<p class="muted">Home-collection cash is confirmed by the assigned collection agent, not the laboratory.</p>');
  const history=(o.tracking_history||[]).map(h=>'<li><b>'+esc(labels[h.status]||h.status.replaceAll('_',' '))+'</b> · '+esc(h.created_at)+' <small>'+esc(h.actor_role||'')+'</small></li>').join('');
  return '<details class="lab-order-card" data-order-ref="'+esc(o.request_ref)+'"><summary><span class="lab-order-title"><b>'+esc(o.request_ref)+'</b><strong>'+esc(o.patient_name||'Patient')+'</strong></span><span class="lab-order-meta"><b>'+esc(method)+'</b></span><span class="lab-order-state">'+esc(bookingState)+'</span><span class="lab-order-chevron" aria-hidden="true">⌄</span></summary><div class="lab-order-detail"><div class="lab-detail-grid"><p><b>Patient</b><br>'+esc(o.patient_name||'—')+'</p><p><b>Age / sex</b><br>'+esc(o.patient_age??'—')+' years · '+esc(({female:'Female',male:'Male',other:'Other',prefer_not_to_say:'Prefer not to say'}[o.patient_sex]||o.patient_sex||'—'))+'</p><p><b>Patient ID</b><br>'+esc(patientId)+'</p><p><b>Phone</b><br>'+esc(o.patient_phone||'—')+'</p><p><b>Booking ID</b><br>'+esc(o.request_ref)+'</p><p><b>Collection type</b><br>'+esc(method)+'</p><p><b>Location</b><br>'+esc(o.collection_method==='home'?(o.collection_address||o.service_address_snapshot||o.locality||'—'):(o.locality||'Centre Visit'))+'</p><p><b>Scheduled</b><br>'+esc(o.preferred_date||'—')+' '+esc(o.preferred_time||'')+'</p><p><b>Booking status</b><br>'+esc(bookingState)+'</p></div><h5>Tests selected</h5><p>'+esc(tests.join(', ')||o.package_name||'Diagnostic test')+'</p><p><b>Booked amount:</b> ₹'+(Number(o.final_price_paise_snapshot||0)/100).toFixed(2)+'</p>'+cash+(o.collection_method==='home'?agent:'<p class="muted">Patient is visiting the laboratory. Cash is received at the lab counter.</p>')+'<h5>Sample and report workflow</h5><p>Current status: <b>'+esc(labels[status]||status.replaceAll('_',' '))+'</b></p>'+(next?'<button type="button" class="btn primary small" data-diagnostic-status="'+next+'" data-diagnostic-ref="'+esc(o.request_ref)+'">'+nextLabel+'</button>':status==='report_ready'?'<p class="report-ready"><b>Report prepared.</b> '+esc(o.report_completed_at||'')+' Admin can now mark this booking completed.</p>':o.request_status==='completed'?'<p class="report-ready"><b>Booking completed.</b> This order is retained for reference; no further laboratory updates are available.</p>':'<p class="muted">Complete the previous step before the next update becomes available.</p>')+(history?'<ol class="lab-history">'+history+'</ol>':'<p class="muted">No tracking events recorded yet.</p>')+'</div></details>';
 }).join('')||'<p class="muted">No matching diagnostic orders.</p>';
 if(expandedRef){const card=[...grid.querySelectorAll('.lab-order-card')].find(x=>x.dataset.orderRef===expandedRef);if(card)card.open=true;}
 grid.querySelectorAll('.lab-order-card').forEach(card=>{const order=labDiagnosticOrders.find(x=>x.request_ref===card.dataset.orderRef);const detail=card.querySelector('.lab-order-detail');if(!order||!detail)return;let host=detail.querySelector('.ssj-embed');if(!host){host=document.createElement('div');host.className='ssj-embed';detail.insertBefore(host,detail.querySelector('h5'));}window.SahaysetuJourneyTrack?.render(host,order);});
 const dateMap=new Map(),testMap=new Map(),patientMap=new Map();
 for(const o of labDiagnosticOrders){const date=o.preferred_date||'Unscheduled';dateMap.set(date,(dateMap.get(date)||0)+1);const patient=o.patient_user_id||o.patient_name||'Guest';patientMap.set(patient,(patientMap.get(patient)||0)+1);for(const t of (o.items||[])){const name=t.test_name_snapshot||'Other';testMap.set(name,(testMap.get(name)||0)+1)}}
 const table=(name,map)=>'<section class="lab-analysis-block"><h5>'+name+'</h5><div class="lab-analysis-list">'+([...map.entries()].sort((a,b)=>b[1]-a[1]).map(([k,v])=>'<p><span>'+esc(k)+'</span><b>'+v+'</b></p>').join('')||'<p class="muted">No data yet.</p>')+'</div></section>';
 $('#labAnalysisContent').innerHTML=table('Patient-wise orders',patientMap)+table('Date-wise orders',dateMap)+table('Test-wise volume',testMap);
}
function renderOverview(){
 const counts={total:orders.length,pending:orders.filter(x=>!['completed','cancelled','rejected'].includes(x.request_status)).length,processing:orders.filter(x=>['sample_received','sampling_done','processing','test_done'].includes(x.tracking_status||x.sample_status)).length,ready:orders.filter(x=>(x.tracking_status||x.sample_status)==='report_ready').length};
 $('#labOverviewStats').innerHTML=[['Total orders',counts.total,'orders'],['Open bookings',counts.pending,'orders'],['In progress',counts.processing,'orders'],['Reports ready',counts.ready,'orders']].map(x=>'<article class="lab-kpi"><span>'+x[0]+'</span><b>'+x[1]+'</b><small>Current records</small></article>').join('');
 const recent=[...orders].sort((a,b)=>String(b.updated_at||b.created_at||'').localeCompare(String(a.updated_at||a.created_at||''))).slice(0,4);
 $('#labRecentOrders').innerHTML=recent.length?recent.map(o=>'<article class="lab-order-card"><div class="lab-order-detail"><b>'+esc(o.request_ref)+'</b><p>'+esc(o.patient_name||'Patient')+' · '+esc(o.collection_method==='home'?'Home collection':'Centre visit')+'</p><span class="lab-order-state">'+esc((o.tracking_status||o.sample_status||o.request_status||'requested').replaceAll('_',' '))+'</span><p><button class="btn light small" type="button" data-open-lab-order="'+esc(o.request_ref)+'">Open order</button></p></div></article>').join(''):'<p class="muted">No patient orders have been assigned yet.</p>';
}
async function refresh(){
 if(refreshing)return;refreshing=true;
 try{
  const data=await api('/api/v1/account/provider');
  const p=data.provider||null,a=data.application||null;
  const active=!!(p&&p.verification_status==='verified'&&Number(p.is_active)===1);
  $('#labTopName').textContent=user?.display_name||user?.name||p?.name||'Laboratory account';
  $('#labVerificationBadge').textContent=active?'Verified · Active':p?.verification_status||a?.status||'Application required';
  $('#labApplicationStatus').textContent=p?'Verification: '+(p.verification_status||'pending')+'. '+(active?'Your laboratory operations are active.':'Patient-facing publication remains controlled by Admin.'):(a?'Application '+(a.reference||'')+' is '+(a.status||'pending')+'.':'Complete your facility application. Admin approval and activation are required before patient-facing publication.');
  $('#labProviderSummary').innerHTML=p?'<p><b>'+esc(p.name||'Laboratory')+'</b> · '+esc(p.locality||'')+'</p><p>Verification: <b>'+esc(p.verification_status||'pending')+'</b> · '+(active?'Operations active':'Awaiting Admin activation')+'</p>':'';
  $('#laboratoryApplyForm').hidden=!!p||a?.status==='pending';
  if(p){$('#labProfileForm [name=name]').value=p.name||user?.display_name||'';$('#labProfileForm [name=phone]').value=p.phone||user?.phone||''}
  orders=active?(data.diagnosticOrders||[]):[];
  $('#labOrdersHost').hidden=!active;$('#labActivationNotice').hidden=active;
  if(!active){$('#labOverviewStats').innerHTML='<article class="lab-panel"><h2>Application under review</h2><p>Your laboratory account is authenticated. Operational orders will become available after Admin approval and activation.</p></article>';$('#labRecentOrders').innerHTML=''}
  else{labDiagnosticOrders=orders;renderLaboratoryDashboard(orders);renderOverview();await loadLaboratoryScheduleReadOnly()}
  notice('#labLoginMessage','',true);
 }catch(e){notice('#labLoginMessage','Workspace data could not be refreshed: '+e.message)}
 finally{refreshing=false}
}
async function signOut(){try{if(token)await fetch('/api/v1/auth/logout',{method:'POST',headers:headers(),cache:'no-store'})}catch{}sessionStorage.removeItem(TOKEN);sessionStorage.removeItem(USER);token=null;user=null;if(timer)clearInterval(timer);location.replace('/#professional-access')}
async function boot(){
 if(!token){authView('login');return}
 $('#labAuthRoot').hidden=true;$('#labBootStatus').hidden=false;
 try{const d=await api('/api/v1/auth/me');if(d.user?.role!=='laboratory')throw Error('This account is not authorised for Laboratory Operations.');user=d.user;$('#laboratoryRoot').hidden=false;$('#labAuthRoot').hidden=true;$('#labBootStatus').hidden=true;showPage('overview');$('#labSignOut').addEventListener('click',signOut);$('#labRefresh').addEventListener('click',refresh);await refresh();timer=setInterval(()=>{if(token&&document.visibilityState==='visible')refresh()},30000)}
 catch(e){sessionStorage.removeItem(TOKEN);sessionStorage.removeItem(USER);token=null;$('#labBootStatus').hidden=true;authView('login');notice('#labLoginMessage',e.message)}
}
$('#labShowLogin').addEventListener('click',()=>authView('login'));$('#labBackToLogin').addEventListener('click',()=>authView('login'));$('#labForgotBack').addEventListener('click',()=>authView('login'));$('#labShowRegister').addEventListener('click',()=>authView('register'));$('#labShowForgot').addEventListener('click',()=>authView('forgot'));
$('#labLoginForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button[type=submit]');b.disabled=true;b.textContent='Verifying…';try{const d=await api('/api/v1/auth/login',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),headers:{}});if(d.user?.role!=='laboratory'){if(d.token)await fetch('/api/v1/auth/logout',{method:'POST',headers:{Authorization:'Bearer '+d.token}});throw Error('This is Diagnostic Laboratory-only access. Please use a laboratory account.')}token=d.token;sessionStorage.setItem(TOKEN,token);sessionStorage.setItem(USER,JSON.stringify(d.user));location.replace('/laboratory-dashboard.html')}catch(x){notice('#labLoginMessage',x.message)}finally{b.disabled=false;b.textContent='Sign in to Laboratory Operations'}});
$('#labRegisterForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button[type=submit]');b.disabled=true;try{const payload=Object.fromEntries(new FormData(e.currentTarget));payload.role='laboratory';const d=await api('/api/v1/provider/register',{method:'POST',body:JSON.stringify(payload),headers:{}});if(d.user?.role!=='laboratory')throw Error('The server did not create a laboratory account.');token=d.token;sessionStorage.setItem(TOKEN,token);sessionStorage.setItem(USER,JSON.stringify(d.user));location.replace('/laboratory-dashboard.html')}catch(x){notice('#labRegisterMessage',x.message)}finally{b.disabled=false}});
$('#labForgotForm').addEventListener('submit',async e=>{e.preventDefault();try{const payload=Object.fromEntries(new FormData(e.currentTarget));payload.manualRecoveryConsent=e.currentTarget.elements.manualRecoveryConsent.checked;const d=await api('/api/v1/auth/forgot-password',{method:'POST',body:JSON.stringify(payload),headers:{}});notice('#labForgotMessage',d.message||'Recovery request submitted.',true);e.currentTarget.reset()}catch(x){notice('#labForgotMessage',x.message)}});

$('#labProfileForm').addEventListener('submit',async e=>{e.preventDefault();try{await api('/api/v1/account/profile',{method:'PATCH',body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});notice('#labProfileMessage','Account details updated. Sign out and sign in again to refresh all account details.',true)}catch(x){notice('#labProfileMessage',x.message)}});
$('#labPasswordForm').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,b=form.querySelector('button');b.disabled=true;try{const d=await api('/api/v1/auth/change-password',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(form)))});notice('#labPasswordMessage',d.message||'Password updated. Sign in again.',true);await signOut()}catch(x){notice('#labPasswordMessage',x.message)}finally{b.disabled=false}});
document.addEventListener('click',e=>{
 const nav=e.target.closest('[data-lab-view]');if(nav){showPage(nav.dataset.labView);return}
 const open=e.target.closest('[data-open-lab-order]');if(open){showPage('orders');const card=[...document.querySelectorAll('.lab-order-card')].find(x=>x.dataset.orderRef===open.dataset.openLabOrder);if(card){card.open=true;card.scrollIntoView({behavior:'smooth',block:'center'})}return}
 const k=e.target.closest('[data-lab-kpi]');if(k){labDetailFilter=k.dataset.labKpi;renderLaboratoryDashboard(orders);showPage('orders');return}
 if(e.target.closest('#labDetailClose')){labDetailFilter='';renderLaboratoryDashboard(orders);return}
 const action=e.target.closest('button[data-diagnostic-status]');if(action){const ref=action.dataset.diagnosticRef,status=action.dataset.diagnosticStatus;action.disabled=true;api('/api/v1/account/provider/diagnostic-status',{method:'POST',body:JSON.stringify({reference:ref,status})}).then(refresh).catch(x=>{action.disabled=false;alert(x.message)});}
});
document.addEventListener('change',e=>{const cash=e.target.closest('[data-cash-payment-confirm]');if(cash){if(!cash.checked)return;cash.disabled=true;api('/api/v1/diagnostics/cash-payment/confirm',{method:'POST',body:JSON.stringify({reference:cash.dataset.cashPaymentRef})}).then(refresh).catch(x=>{cash.checked=false;cash.disabled=false;alert(x.message)})}});
$('#labOrderSearch')?.addEventListener('input',()=>renderLaboratoryDashboard(orders));$('#labOrderSort')?.addEventListener('change',()=>renderLaboratoryDashboard(orders));$('#refreshLabOrders')?.addEventListener('click',refresh);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else queueMicrotask(boot);
})();