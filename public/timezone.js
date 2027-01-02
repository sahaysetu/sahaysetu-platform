/* SAHAYSETU timezone contract: event instants are UTC; business display/calendar is Asia/Kolkata. */
(function(){
 const zone='Asia/Kolkata';
 function parseInstant(value){
  if(value===null||value===undefined||value==='')return null;
  if(value instanceof Date)return Number.isNaN(value.getTime())?null:value;
  let s=String(value).trim();
  if(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(s))s=s.replace(' ','T')+'Z';
  const d=new Date(s);return Number.isNaN(d.getTime())?null:d;
 }
 function formatDateTime(value,options={}){
  const d=parseInstant(value);if(!d)return value?String(value):'—';
  return new Intl.DateTimeFormat('en-IN',{timeZone:zone,day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true,...options}).format(d)+' IST';
 }
 function formatDate(value,options={}){
  if(value===null||value===undefined||value==='')return '—';
  const s=String(value).trim();
  if(/^\d{4}-\d{2}-\d{2}$/.test(s)){
   const [y,m,day]=s.split('-').map(Number),d=new Date(Date.UTC(y,m-1,day,12));
   return new Intl.DateTimeFormat('en-IN',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric',...options}).format(d);
  }
  const d=parseInstant(s);return d?new Intl.DateTimeFormat('en-IN',{timeZone:zone,day:'numeric',month:'short',year:'numeric',...options}).format(d):s;
 }
 function formatTime(value){
  if(value===null||value===undefined||value==='')return '—';
  const s=String(value).trim();
  if(/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(s)){const [h,m]=s.split(':').map(Number);return new Intl.DateTimeFormat('en-IN',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:'UTC'}).format(new Date(Date.UTC(2000,0,1,h,m)))}
  const d=parseInstant(s);return d?new Intl.DateTimeFormat('en-IN',{timeZone:zone,hour:'numeric',minute:'2-digit',hour12:true}).format(d)+' IST':s;
 }
 function calendarDateKey(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
 function today(){return new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
 function dateKey(d){return new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(d)}
 window.SAHAYSETU_TIME=Object.freeze({zone,parseInstant,formatDateTime,formatDate,formatTime,today,dateKey,calendarDateKey});
})();