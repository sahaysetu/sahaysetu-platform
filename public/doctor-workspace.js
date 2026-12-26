/* Doctor workspace usability repair: presentation + refresh resilience.
   API authorization remains server-enforced; doctors cannot confirm/reject requests. */
(()=>{
 const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const style=document.createElement('style');style.textContent=`
 body.doctor-dashboard-mode> *:not(#doctorWorkspaceShell){display:none!important}
 #doctorWorkspaceShell{position:fixed;inset:0;z-index:99999;display:grid;grid-template-columns:250px minmax(0,1fr);background:#f3f6fa;color:#18364a;font-family:inherit;overflow:hidden}
 #doctorWorkspaceShell *{box-sizing:border-box}
 .dw-sidebar{background:#123b50;color:#fff;padding:22px 14px;display:flex;flex-direction:column;gap:8px;overflow:auto}
 .dw-brand{display:flex;align-items:center;gap:10px;padding:4px 10px 22px;font-weight:800;letter-spacing:.08em}.dw-brand img{width:38px;height:38px;object-fit:contain;background:white;border-radius:9px}.dw-brand small{display:block;font-size:10px;opacity:.7;letter-spacing:.12em}
 .dw-nav{border:0;background:transparent;color:#d7e7ee;text-align:left;padding:13px 14px;border-radius:10px;font:600 14px inherit;cursor:pointer}.dw-nav.active,.dw-nav:hover{background:#1c6172;color:#fff}
 .dw-sidefoot{margin-top:auto;font-size:12px;opacity:.7;padding:12px}
 .dw-main{overflow:auto;padding:clamp(18px,3vw,36px);min-width:0}
 .dw-top{display:flex;justify-content:space-between;gap:15px;align-items:center;margin-bottom:22px}.dw-top h1{font-size:clamp(25px,3vw,36px);margin:4px 0}.dw-top p{margin:0;color:#718292}.dw-tag{font-size:11px;font-weight:800;letter-spacing:.18em;color:#168b83}
 #doctorOperations{display:block!important;visibility:visible!important;background:transparent!important;color:inherit!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;width:auto!important;height:auto!important;overflow:visible!important;position:static!important}
 #doctorOperations .doctor-workspace-header{display:none!important}
 #doctorOperations .doctor-workspace-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:0 0 24px}
 #doctorOperations .doctor-workspace-metrics article{background:#fff;border:1px solid #dce5ed;border-radius:14px;padding:20px;box-shadow:0 3px 12px #19384a08}
 #doctorOperations .doctor-workspace-metrics small{color:#728293}#doctorOperations .doctor-workspace-metrics b{display:block;font-size:30px;margin-top:8px}
 .dw-panel{background:#fff;border:1px solid #dce5ed;border-radius:15px;padding:22px;margin-bottom:18px;box-shadow:0 3px 12px #19384a08}
 .dw-panel h2{font-size:20px;margin:0 0 18px}.dw-panel h4{margin:0 0 16px}
 .dw-panel .form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.dw-panel label{display:block}.dw-panel input,.dw-panel select,.dw-panel textarea{width:100%;max-width:100%;margin-top:6px}
 .dw-panel .wide{grid-column:1/-1}.dw-panel .doctor-appointments{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px}
 .dw-panel .doctor-appointment-card{background:#f8fafc;border:1px solid #dce5ed;border-radius:12px;padding:16px;overflow-wrap:anywhere}
 .dw-panel .doctor-appointment-card .status{display:inline-block;padding:4px 9px;border-radius:99px;background:#e8eef7;font-size:12px}
 .dw-toolbar{display:flex;gap:10px;align-items:center;margin-bottom:15px}.dw-toolbar input{max-width:420px!important}
 @media(max-width:760px){#doctorWorkspaceShell{grid-template-columns:72px minmax(0,1fr)}.dw-sidebar{padding:12px 6px}.dw-brand{padding:4px 6px 18px}.dw-brand span,.dw-nav span,.dw-sidefoot{display:none}.dw-nav{text-align:center;padding:14px 5px}.dw-panel .form-grid{grid-template-columns:1fr}.dw-panel .wide{grid-column:auto}.dw-top{align-items:flex-start;flex-direction:column}#doctorOperations .doctor-workspace-metrics{grid-template-columns:1fr}}
 `;document.head.appendChild(style);
 function buildWorkspace(ops){
  const existing=$('#doctorWorkspaceShell');if(existing){const target=existing.querySelector('#dwWorkspaceContent');if(target&&!target.contains(ops)){target.append(ops);ops.hidden=false;}return;}
  const shell=document.createElement('div');shell.id='doctorWorkspaceShell';
  const nav=[['overview','Overview'],['appointments','Appointments'],['availability','Availability'],['video','Video consultations'],['notes','Clinical notes']];
  shell.innerHTML='<aside class="dw-sidebar"><div class="dw-brand"><img src="/sahaysetu-logo.png" alt=""><span>SAHAYSETU<small>DOCTOR PORTAL</small></span></div>'+nav.map(([id,label])=>'<button class="dw-nav" data-dw-tab="'+id+'">▪ <span>'+label+'</span></button>').join('')+'<button type="button" class="dw-nav" id="doctorWorkspaceLogout" aria-label="Sign out of Doctor workspace">↪ <span>Sign out</span></button><div class="dw-sidefoot">Secure clinical workspace<br>Booking decisions by Admin</div></aside><main class="dw-main"><header class="dw-top"><div><span class="dw-tag">CLINICAL OPERATIONS</span><h1>Doctor workspace</h1><p>Appointments, availability, consultations and clinical records</p></div><div id="dwHeaderActions"></div></header><div id="dwWorkspaceContent"></div></main>';
  document.body.append(shell);const content=shell.querySelector('#dwWorkspaceContent');content.append(ops);
  shell.querySelector('#doctorWorkspaceLogout')?.addEventListener('click',()=>document.querySelector('#accountLogout')?.click());
  ops.hidden=false;
  const sections=[...ops.querySelectorAll('h4')].map((h,i)=>{const section=document.createElement('section');section.className='dw-panel';section.dataset.dwSection= i===0?'appointments':i===1?'availability':i===2?'video':'notes';h.parentNode.insertBefore(section,h);let node=h;while(node&&node!==section.nextSibling){const next=node.nextSibling;section.append(node);if(next&&next.tagName==='H4')break;node=next;}return section;});
  const metrics=ops.querySelector('.doctor-workspace-metrics');if(metrics){const overview=document.createElement('section');overview.className='dw-panel';overview.dataset.dwSection='overview';overview.innerHTML='<h2>Today at a glance</h2><p>Monitor your assigned requests and confirmed consultations. Appointment decisions remain with SAHAYSETU Admin/Staff Admin.</p>';overview.insertBefore(metrics,overview.firstChild);content.insertBefore(overview,ops);}
  const head=ops.querySelector('.doctor-workspace-header');if(head){const refresh=head.querySelector('#refreshDoctorWorkspace');if(refresh)shell.querySelector('#dwHeaderActions').append(refresh);}
  const status=ops.querySelector('#doctorWorkspaceRefreshStatus');if(status)status.style.display='block';
  shell.querySelectorAll('[data-dw-tab]').forEach(b=>b.addEventListener('click',()=>{shell.querySelectorAll('[data-dw-tab]').forEach(x=>x.classList.toggle('active',x===b));content.querySelectorAll('[data-dw-section]').forEach(x=>x.hidden=b.dataset.dwTab!=='overview'&&x.dataset.dwSection!==b.dataset.dwTab);}));
  shell.querySelector('[data-dw-tab="overview"]').click();
  const tool=document.createElement('div');tool.className='dw-toolbar';tool.innerHTML='<input type="search" id="dwAppointmentSearch" placeholder="Search patient, booking reference, status…">';const appointment=content.querySelector('[data-dw-section="appointments"]');if(appointment)appointment.insertBefore(tool,appointment.querySelector('#doctorAppointmentsList'));
  tool.querySelector('input').addEventListener('input',e=>appointment.querySelectorAll('.doctor-appointment-card').forEach(c=>c.hidden=!c.textContent.toLowerCase().includes(e.target.value.toLowerCase())));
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
 // A dedicated, session-validated bootstrap for the standalone Doctor page.
 // The cached identity only selects the expected portal; loadAccount() must validate
 // the bearer token with /api/v1/auth/me before the Doctor shell is revealed.
 window.bootstrapDoctorWorkspaceFromLogin=function(cachedIdentity){
  const panel=document.getElementById('doctorBootStatus');
  const say=(heading,detail)=>{
   if(!panel)return;
   const title=panel.querySelector('strong'),message=panel.querySelector('p');
   if(title)title.textContent=heading;
   if(message)message.textContent=detail;
  };
  if(cachedIdentity?.role!=='doctor')return {ok:false,error:'A Doctor account is required for this workspace.'};
  if(!sessionStorage.getItem('ss_account_token'))return {ok:false,error:'Your secure Doctor session was not found. Please sign in again.'};
  if(typeof window.loadAccount!=='function')return {ok:false,error:'The Doctor account controller did not initialize. Refresh and try again.'};
  say('Verifying your Doctor sign-in…','Validating your secure session and opening your dedicated workspace.');
  Promise.resolve().then(async()=>{
   try{
    const result=await window.loadAccount();
    const identity=window.sahaysetuAccountUser||window.accountUser;
    if(result?.ok===false||identity?.role!=='doctor')throw new Error(result?.error||'This session is not linked to an active Doctor account.');
    if(typeof window.activateDoctorPortal!=='function')throw new Error('The Doctor workspace controller did not initialize.');
    window.activateDoctorPortal();
    const status=document.getElementById('doctorWorkspaceRefreshStatus');
    if(status)status.textContent='Doctor workspace ready · secure sign-in verified';
   }catch(error){
    say('Doctor workspace could not be opened',error?.message||'Sign-in verification failed. Please return to Doctor sign-in.');
   }
  });
  return {ok:true,pending:true};
 };
 function install(){
  const ops=$('#doctorOperations');if(!ops)return;
  if(document.body.classList.contains('doctor-dashboard-mode')){ops.classList.add('doctor-fullscreen');renderRequests(window.sahaysetuDoctorData?.requests||[]);}
  if(!$('#doctorAppointmentsList')){const h=document.createElement('section');h.innerHTML='<h4>Appointment requests & patient details</h4><div id="doctorAppointmentsList" class="doctor-appointments"></div><p class="doctor-workspace-refresh-status" id="doctorWorkspaceRefreshStatus" role="status" aria-live="polite">Workspace ready.</p>';ops.insertBefore(h,ops.querySelector('.doctor-workspace-metrics'));}
  window.activateDoctorPortal=function(){document.body.classList.add('doctor-dashboard-mode');ops.hidden=false;buildWorkspace(ops);const shell=$('#doctorWorkspaceShell');if(shell){shell.hidden=false;shell.removeAttribute('aria-hidden');shell.style.cssText+=';display:grid!important;visibility:visible!important;position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;z-index:2147483647!important;';shell.querySelector('.dw-main')?.style.setProperty('overflow','auto','important');document.querySelectorAll('body> *:not(#doctorWorkspaceShell)').forEach(el=>{el.setAttribute('data-doctor-hidden','1');el.setAttribute('aria-hidden','true');el.style.setProperty('display','none','important');});}renderRequests(window.sahaysetuDoctorData?.requests||[]);
   const clinicPanel=$('#doctorAvailabilityPanel');
   if(clinicPanel&&typeof window.loadDoctorClinicWorkspace==='function'&&!clinicPanel.querySelector('#dcaForm')){
    window.loadDoctorClinicWorkspace().catch(error=>{const message=$('#dcaMessage');if(message){message.textContent='Clinic availability could not be loaded: '+error.message;message.className='dca-message error';}else{clinicPanel.textContent='Clinic availability could not be loaded: '+error.message;}});
   }
  };
  window.deactivateDoctorPortal=function(){document.body.classList.remove('doctor-dashboard-mode');const shell=$('#doctorWorkspaceShell');const currentOps=$('#doctorOperations');if(currentOps&&shell?.contains(currentOps)){const host=$('#providerDashboard');if(host)host.append(currentOps);currentOps.hidden=false;}shell?.remove();document.querySelectorAll('[data-doctor-hidden="1"]').forEach(el=>{el.removeAttribute('data-doctor-hidden');el.removeAttribute('aria-hidden');el.style.removeProperty('display');el.hidden=false;});};
  if(document.body.classList.contains('doctor-dashboard-mode'))window.activateDoctorPortal();
  const original=window.loadAccount;
  if(typeof original==='function'&&!original.__doctorDraftSafe){
   const wrapped=async function(...args){
    const drafts=captureDrafts(ops);
    const result=await original.apply(this,args);
    const user=window.accountUser||window.sahaysetuAccountUser;
    if(user?.role==='doctor'||document.body.classList.contains('doctor-dashboard-mode')){
     ops.classList.add('doctor-fullscreen');
     renderRequests(window.sahaysetuDoctorData?.requests||[]);
     const clinicPanel=$('#doctorAvailabilityPanel');
     if(clinicPanel&&typeof window.loadDoctorClinicWorkspace==='function'&&(!clinicPanel.querySelector('#dcaForm')||window.__dcaForceRefresh)){
      window.__dcaForceRefresh=false;
      // Availability is secondary hydration; never await it in the authentication handoff.
      Promise.resolve().then(()=>window.loadDoctorClinicWorkspace()).catch(error=>{
       const message=$('#dcaMessage');if(message){message.textContent='Clinic availability could not be loaded: '+error.message;message.className='dca-message error';}
       else{clinicPanel.textContent='Clinic availability could not be loaded: '+error.message;}
      });
     }
     restoreDrafts(ops,drafts);
     const status=$('#doctorWorkspaceRefreshStatus');if(status)status.textContent=result?.ok===false?'Workspace refresh failed; session retained. '+(result.error||''):'Workspace updated · '+new Date().toLocaleTimeString();
    }
    return result;
   };wrapped.__doctorDraftSafe=true;window.loadAccount=wrapped;
  }
 }
 document.addEventListener('click',e=>{if(e.target.closest('#refreshDoctorWorkspace')){window.__dcaForceRefresh=true;const status=$('#doctorWorkspaceRefreshStatus');if(status)status.textContent='Refreshing account, appointments, clinic affiliations and availability…';}});
 const observer=new MutationObserver(()=>{if(document.body.classList.contains('doctor-dashboard-mode'))install();});observer.observe(document.body,{attributes:true,attributeFilter:['class']});
 install();setTimeout(install,800);setTimeout(install,2000);
 setInterval(()=>{if(document.body.classList.contains('doctor-dashboard-mode')&&document.visibilityState==='visible'&&!document.querySelector('#doctorOperations :focus')&&typeof window.loadAccount==='function')window.loadAccount().catch(()=>{});},30000);
})();