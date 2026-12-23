/* Role-level doctor portal takeover. Authenticated doctor accounts get a dedicated workspace; other roles retain the normal site. */
(()=> {
 'use strict';
 const STYLE_ID='doctor-role-router-style',SHELL_ID='doctorWorkspaceShell';
 if(!document.getElementById(STYLE_ID)){
  const css=document.createElement('style');css.id=STYLE_ID;
  css.textContent=`
  html:has(body.doctor-dashboard-mode),body.doctor-dashboard-mode{height:100%;min-height:100%;margin:0!important;overflow:hidden!important;background:#f3f6fa!important}
  body.doctor-dashboard-mode> :not(#doctorWorkspaceShell){display:none!important;visibility:hidden!important}
  body.doctor-dashboard-mode #doctorWorkspaceShell{display:grid!important;visibility:visible!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;z-index:2147483647!important;grid-template-columns:250px minmax(0,1fr)!important;overflow:hidden!important;background:#f3f6fa!important}
  body.doctor-dashboard-mode #doctorWorkspaceShell .dw-main{display:block!important;visibility:visible!important;position:relative!important;width:100%!important;height:100%!important;max-height:100%!important;overflow:auto!important}
  body.doctor-dashboard-mode #doctorWorkspaceShell #doctorOperations{display:block!important;visibility:visible!important;opacity:1!important}
  @media(max-width:760px){body.doctor-dashboard-mode #doctorWorkspaceShell{grid-template-columns:64px minmax(0,1fr)!important}}
  `;document.head.append(css);
 }
 function isDoctor(){
  const user=window.accountUser||window.sahaysetuAccountUser;
  if(user?.role)return String(user.role).toLowerCase()==='doctor';
  const meta=document.querySelector('#accountMeta')?.textContent?.toLowerCase()||'';
  return /(?:^|[Â·|])\s*doctor account\b/.test(meta);
 }
 function enter(){
  if(!isDoctor())return;
  const ops=document.querySelector('#doctorOperations');if(!ops)return;
  document.body.classList.add('doctor-dashboard-mode');
  if(typeof window.activateDoctorPortal==='function')window.activateDoctorPortal();
  let shell=document.getElementById(SHELL_ID);
  if(!shell){
   shell=document.createElement('div');shell.id=SHELL_ID;
   shell.innerHTML='<aside class="dw-sidebar"><div class="dw-brand"><img src="/sahaysetu-logo.png" alt=""><span>SAHAYSETU<small>DOCTOR PORTAL</small></span></div><div class="dw-sidefoot">Secure clinical workspace<br>Booking decisions by Admin</div></aside><main class="dw-main"><header class="dw-top"><div><span class="dw-tag">CLINICAL OPERATIONS</span><h1>Doctor Portal</h1><p>Appointments, availability, consultations and clinical records</p></div></header><div id="dwWorkspaceContent"></div></main>';
   document.body.append(shell);
  }
  const sidebar=shell.querySelector('.dw-sidebar');
  if(sidebar&&!sidebar.querySelector('#doctorWorkspaceLogout')){
   const logout=document.createElement('button');
   logout.type='button';logout.id='doctorWorkspaceLogout';logout.className='dw-nav doctor-workspace-logout';logout.textContent='Sign out';
   logout.setAttribute('aria-label','Sign out of Doctor workspace');
   logout.addEventListener('click',()=>document.querySelector('#accountLogout')?.click());
   sidebar.append(logout);
  }
  const content=shell.querySelector('#dwWorkspaceContent');
  if(ops.parentElement!==content)content.append(ops);
  ops.hidden=false;ops.removeAttribute('aria-hidden');
  document.querySelectorAll('body>*:not(#doctorWorkspaceShell)').forEach(el=>{el.hidden=true;el.setAttribute('aria-hidden','true');el.style.setProperty('display','none','important');});
  shell.hidden=false;shell.removeAttribute('aria-hidden');
  shell.style.setProperty('display','grid','important');shell.style.setProperty('position','fixed','important');shell.style.setProperty('inset','0','important');shell.style.setProperty('z-index','2147483647','important');
 }
 function leave(){
  document.body.classList.remove('doctor-dashboard-mode');
  const shell=document.getElementById(SHELL_ID),ops=document.querySelector('#doctorOperations');
  if(ops&&shell?.contains(ops)){const host=document.querySelector('#providerDashboard');if(host)host.append(ops);}
  shell?.remove();
  document.querySelectorAll('[aria-hidden="true"]').forEach(el=>{if(el.hasAttribute('data-doctor-hidden'))return;});
  document.querySelectorAll('body>*').forEach(el=>{if(el.id===SHELL_ID)return;if(el.getAttribute('aria-hidden')==='true'){el.removeAttribute('aria-hidden');el.hidden=false;el.style.removeProperty('display');}});
 }
 window.deactivateDoctorPortal=leave;
 const observer=new MutationObserver(()=>{if(isDoctor())enter();});
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});
 document.addEventListener('DOMContentLoaded',enter);window.addEventListener('load',enter);
 window.addEventListener('storage',()=>{if(!sessionStorage.getItem('ss_account_token'))leave();});
 setTimeout(enter,300);setTimeout(enter,1000);setTimeout(enter,2500);
})();