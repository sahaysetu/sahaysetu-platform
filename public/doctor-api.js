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