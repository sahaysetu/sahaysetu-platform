// Standalone Doctor handoff: validate the bearer session directly, reveal the workspace,
// then hydrate operational data in the background. Dashboard rendering must not wait on it.
const bootDoctorWorkspace=async()=>{
 const panel=document.getElementById('doctorBootStatus');
 const say=(heading,detail,showLink=true)=>{
  if(!panel)return;
  const title=panel.querySelector('strong'),message=panel.querySelector('p'),link=panel.querySelector('a');
  if(title)title.textContent=heading;
  if(message)message.textContent=detail;
  if(link)link.hidden=!showLink;
 };
 try{
  const token=sessionStorage.getItem('ss_account_token');
  if(!token){say('Doctor sign-in required','Your secure Doctor session was not found in this browser tab. Please sign in again.');return;}
  let cachedIdentity=null;
  try{cachedIdentity=JSON.parse(sessionStorage.getItem('ss_account_user')||'null');}catch{}
  if(cachedIdentity?.role!=='doctor'){say('Doctor sign-in required','Please sign in with a Doctor account to open this workspace.');return;}
  say('Verifying your Doctor sign-in…','Validating your secure session.');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  let response,data;
  try{
   response=await fetch('/api/v1/auth/me',{method:'GET',headers:{Authorization:'Bearer '+token},cache:'no-store',signal:controller.signal});
   data=await response.json();
  }finally{clearTimeout(timer);}
  if(!response.ok||data?.ok!==true||data?.user?.role!=='doctor'){
   throw new Error(data?.message||'The saved session is invalid or does not belong to a Doctor account. Please sign in again.');
  }
  const identity=data.user;
  window.sahaysetuAccountUser={...identity,display_name:identity.display_name||identity.name||''};
  if(typeof window.activateDoctorPortal!=='function'){
   throw new Error('The Doctor workspace controller did not initialize. Please reload the sign-in page.');
  }
  document.body.classList.add('doctor-dashboard-mode');
  window.activateDoctorPortal();
  if(panel)panel.hidden=true;
  // Refresh account/provider data after the shell is visible. This must never block handoff.
  if(typeof window.loadAccount==='function'){
   Promise.resolve().then(()=>window.loadAccount(identity)).catch(error=>{
    const status=document.getElementById('doctorWorkspaceRefreshStatus');
    if(status)status.textContent='Workspace is open. Some account data could not refresh: '+(error?.message||'Please use Refresh workspace.');
   });
  }
 }catch(error){
  const message=error?.name==='AbortError'?'Doctor sign-in verification timed out. Check your connection and sign in again.':(error?.message||'Unable to verify Doctor sign-in.');
  say('Doctor workspace could not be opened',message,true);
 }
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bootDoctorWorkspace,{once:true});
else queueMicrotask(bootDoctorWorkspace);
