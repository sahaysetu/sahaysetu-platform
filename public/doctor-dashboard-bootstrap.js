// Doctor login has already been authenticated by POST /api/v1/auth/login.
// Use that server-issued identity to open the isolated shell immediately; independently
// revalidate the bearer session in the background. Every data API remains server-authorized.
const bootDoctorWorkspace=()=>{
 const panel=document.getElementById('doctorBootStatus');
 const say=(heading,detail,showLink=true)=>{
  if(!panel)return;
  const title=panel.querySelector('strong'),message=panel.querySelector('p'),link=panel.querySelector('a');
  if(title)title.textContent=heading;
  if(message)message.textContent=detail;
  if(link)link.hidden=!showLink;
 };
 const token=sessionStorage.getItem('ss_account_token');
 if(!token){say('Doctor sign-in required','Your secure Doctor session was not found. Please sign in again.');return;}
 let identity=null;
 try{identity=JSON.parse(sessionStorage.getItem('ss_account_user')||'null');}catch{}
 if(!identity||identity.role!=='doctor'){say('Doctor sign-in required','Please sign in with a Doctor account to open this workspace.');return;}
 try{
  window.sahaysetuAccountUser={...identity,display_name:identity.display_name||identity.name||''};
  if(typeof window.activateDoctorPortal!=='function')throw new Error('The Doctor workspace controller did not initialize. Please return to professional sign-in.');
  document.body.classList.add('doctor-dashboard-mode');
  window.activateDoctorPortal();
  if(panel)panel.hidden=true;
 }catch(error){
  say('Doctor workspace could not be opened',error?.message||'The Doctor workspace could not initialize.',true);
  return;
 }
 const status=document.getElementById('doctorWorkspaceRefreshStatus');
 if(status)status.textContent='Doctor workspace opened · verifying secure session…';
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 fetch('/api/v1/auth/me',{method:'GET',headers:{Authorization:'Bearer '+token},cache:'no-store',signal:controller.signal})
  .then(async response=>{
   let data;try{data=await response.json();}catch{throw new Error('Unexpected response while validating your session.');}
   if(!response.ok||data?.ok!==true||data?.user?.role!=='doctor')throw new Error(data?.message||'Your Doctor session is invalid or expired. Please sign in again.');
   window.sahaysetuAccountUser={...data.user,display_name:data.user.display_name||data.user.name||''};
   if(status)status.textContent='Doctor workspace ready · secure session verified';
   if(typeof window.loadAccount==='function')return window.loadAccount(data.user);
  })
  .catch(error=>{
   if(error?.name==='AbortError'){
    if(status)status.textContent='Workspace opened, but session verification timed out. Refresh your sign-in to continue securely.';
    return;
   }
   if(status)status.textContent='Session verification failed: '+(error?.message||'Please sign in again.');
   // Do not leave a cached identity with access to the dashboard after server rejection.
   document.body.classList.remove('doctor-dashboard-mode');
   say('Doctor sign-in required',error?.message||'Please sign in again.',true);
  })
  .finally(()=>clearTimeout(timer));
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bootDoctorWorkspace,{once:true});
else queueMicrotask(bootDoctorWorkspace);
