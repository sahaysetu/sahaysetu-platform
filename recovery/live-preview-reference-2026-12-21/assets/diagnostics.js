(()=>{
'use strict';
const report=(message,source='',line=0)=>{
 try{
  const text=String(message||'Browser error').slice(0,500);
  const safe=text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,'[email]').replace(/\b[6-9]\d{9}\b/g,'[mobile]');
  const id='JS-'+crypto.randomUUID();
  fetch('/api/v1/client-errors',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({clientErrorId:id,message:safe,source:String(source||'').slice(0,200),line:Number(line)||0,route:location.pathname})}).catch(()=>{});
 }catch{}
};
window.addEventListener('error',event=>report(event.message,event.filename,event.lineno));
window.addEventListener('unhandledrejection',event=>report(event.reason?.message||String(event.reason||'Unhandled promise rejection'),'promise',0));
})();