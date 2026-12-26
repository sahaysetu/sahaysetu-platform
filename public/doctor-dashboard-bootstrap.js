
const bootDoctorWorkspace=async()=>{
 const panel=document.getElementById('doctorBootStatus');
 const say=(heading,detail,showLink=true)=>{
  if(!panel)return;
  panel.querySelector('strong').textContent=heading;
  panel.querySelector('p').textContent=detail;
  const link=panel.querySelector('a');if(link)link.hidden=!showLink;
 };
 try{
  const token=sessionStorage.getItem('ss_account_token');
  if(!token){say('Doctor sign-in required','Your secure Doctor session was not found in this browser tab. Please sign in again.');return;}
  if(typeof window.bootstrapDoctorWorkspaceFromLogin==='function'){
   let cachedIdentity=null;
   try{cachedIdentity=JSON.parse(sessionStorage.getItem('ss_account_user')||'null');}catch{}
   if(cachedIdentity?.role==='doctor'){
    const fast=window.bootstrapDoctorWorkspaceFromLogin(cachedIdentity);
    if(fast?.ok)return;
    say('Doctor workspace could not start',fast?.error||'The Doctor workspace controller is unavailable.');return;
   }
  }
  if(typeof window.loadAccount!=='function'){say('Doctor workspace could not start','The account controller did not initialize. Please refresh once; if this continues, report this message.');return;}
  const result=await window.loadAccount();
  const user=window.accountUser||window.sahaysetuAccountUser;
  if(result?.ok!==false&&user?.role==='doctor'&&typeof window.activateDoctorPortal==='function'){
   document.body.classList.add('doctor-dashboard-mode');
   window.activateDoctorPortal();
   say('','',false);
   return;
  }
  say('Doctor workspace could not be opened',result?.error||'This session is not linked to a Doctor account. Please sign in again.');
 }catch(error){say('Doctor workspace failed to load',error?.message||'An unexpected error occurred. Please sign in again.');}
};
// Do not wait for window.load: images, fonts and unrelated subresources must not gate secure sign-in.
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bootDoctorWorkspace,{once:true});
else queueMicrotask(bootDoctorWorkspace);
