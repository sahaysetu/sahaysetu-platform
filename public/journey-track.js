/* Shared SAHAYSETU journey tracker. Keeps legacy database status keys internal while showing approved patient-facing milestones. */
(()=> {
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const homeStages=[
  ['confirmed','Service Confirmed','✓'],
  ['agent_assigned','Agent Assignment','♙'],
  ['en_route','On the way','➜'],
  ['arrived','Arrived','⌖'],
  ['sample_collected','Procedure done','◉'],
  ['processing','Procedure going on','⚕'],
  ['report_ready','Report Ready','▣']
 ];
 const visitStages=[
  ['confirmed','Service Confirmed','✓'],
  ['patient_arrived','Patient Arrived','⌖'],
  ['procedure_going_on','Procedure going on','⚕'],
  ['report_ready','Report Ready','▣']
 ];
 const aliases={accepted:'confirmed',confirmed:'confirmed',lab_accepted:'confirmed',booking_confirmed:'confirmed',agent_assignment:'agent_assigned',agent_assignment_rejected:'agent_assigned',assigned:'agent_assigned',agent_en_route:'en_route',agent_arrived:'arrived',collection_agent_arrived:'arrived',sampling_done:'sample_collected',sample_received:'processing',lab_sample_received:'processing',sample_received_at_lab:'processing',testing:'processing',test_in_progress:'processing',test_done:'processing',test_completed:'processing',report_prepared:'report_ready'};
 const icon={};
 function normalize(events,method,requestStatus){
  const isVisit=method==='visit';
  const allowed=new Set((isVisit?visitStages:homeStages).map(x=>x[0]));
  const normalized=(Array.isArray(events)?events:[]).map((e,i)=>{
   let status=aliases[e.status]||e.status;
   if(isVisit&&status==='sample_collected')status='patient_arrived';
   if(isVisit&&status==='processing')status='procedure_going_on';
   return {...e,id:e.id??(String(e.status||'event')+'-'+i),stage_key:allowed.has(status)?status:null,status,title:e.title||'',created_at:e.created_at||'',updated_by:e.updated_by||e.actor_role||'System',responsible:e.responsible||e.actor_role||'SAHAYSETU',details:e.details||e.note||'No additional details recorded.'};
  }).filter(e=>e.stage_key);
  if(['accepted','confirmed','completed','assigned','en_route','arrived','collected'].includes(requestStatus)&&!normalized.some(e=>e.stage_key==='confirmed'))normalized.unshift({stage_key:'confirmed',status:'confirmed',title:'Service Confirmed',created_at:'Confirmed by Admin',updated_by:'Admin',responsible:'SAHAYSETU',details:'Your service has been confirmed.'});
  const currentStatus=aliases[requestStatus]||requestStatus;
  if(allowed.has(currentStatus)&&!normalized.some(e=>e.stage_key===currentStatus))normalized.push({stage_key:currentStatus,status:currentStatus,title:'',created_at:'Current status',updated_by:'System',responsible:'SAHAYSETU',details:'This is the latest recorded operational status.'});
  const currentStatus=aliases[requestStatus]||requestStatus;
  if(allowed.has(currentStatus)&&!normalized.some(e=>e.stage_key===currentStatus))normalized.push({stage_key:currentStatus,status:currentStatus,title:'',created_at:'Current status',updated_by:'System',responsible:'SAHAYSETU',details:'This is the latest recorded operational status.'});
  return normalized;
 }
 function timeline(method,events,requestStatus){
  const stages=method==='visit'?visitStages:homeStages,normalized=normalize(events,method,requestStatus);
  const latest=normalized[normalized.length-1],currentIndex=latest?stages.findIndex(s=>s[0]===latest.stage_key):-1;
  const cards=stages.map((s,i)=>{
   const related=normalized.filter(e=>e.stage_key===s[0]),event=related[related.length-1],state=i<currentIndex?'done':i===currentIndex?'current':'upcoming';
   const details=event?'<span class="ssj-stage-time">'+esc(event.created_at||'Update recorded')+'</span>':'<span class="ssj-stage-time">Upcoming</span>';
   return '<button type="button" class="ssj-stage '+state+'" '+(event?'data-journey-stage="'+esc(s[0])+'"':'disabled')+'><span class="ssj-stage-icon">'+s[2]+'</span><span class="ssj-stage-title">'+esc(s[1])+'</span>'+details+'</button>';
  }).join('');
  return '<section class="ssj-card"><div class="ssj-head"><div><span class="ssj-eyebrow">SAHAYSETU SERVICE JOURNEY</span><h3>'+(method==='visit'?'Centre Visit':'Home Collection')+'</h3></div><span class="ssj-live">'+(currentIndex+1)+' / '+stages.length+' stages</span></div><div class="ssj-scroll" tabindex="0" aria-label="Scrollable service journey"><div class="ssj-rail" style="--ssj-count:'+stages.length+'">'+cards+'</div></div><div class="ssj-hint">Swipe horizontally to view every stage. Select an updated stage for details.</div></section>';
 }
 function render(target,item){
  if(!target)return;
  if(item?.care_type&&item.care_type!=='diagnostic'){target.replaceChildren();target.hidden=true;return;}
  const groups=Array.isArray(item?.fulfilment_groups)?item.fulfilment_groups:[];
  const methods=groups.length?groups.map(g=>({method:g.fulfilment_method||'home',events:g.tracking_history||[]})):[{method:item?.collection_method==='visit'?'visit':'home',events:item?.events||item?.tracking_history||[]}];
  target.hidden=false;
  target.innerHTML=methods.map(g=>timeline(g.method,g.events,item?.status)).join('');
  target.querySelectorAll('[data-journey-stage]').forEach(el=>el.addEventListener('click',()=>{
   const method=methods.find(x=>x.method==='visit')?.method||'home';
   const events=methods.flatMap(x=>normalize(x.events,x.method,item?.status));
   const related=events.filter(e=>e.stage_key===el.dataset.journeyStage),event=related[related.length-1];
   const modal=target.querySelector('.ssj-modal');
   if(!modal)return;
   modal.querySelector('.ssj-modal-title').textContent=event?.title||el.textContent.trim();
   ['created_at','updated_by','responsible','details'].forEach(k=>modal.querySelector('[data-field="'+k+'"]').textContent=event?.[k]||'Not recorded');
   modal.hidden=false;
  }));
  const dialog=document.createElement('div');
  dialog.className='ssj-modal';dialog.hidden=true;dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.innerHTML='<div class="ssj-modal-box"><button type="button" class="ssj-close" aria-label="Close">×</button><span class="ssj-eyebrow">SERVICE UPDATE DETAILS</span><h3 class="ssj-modal-title"></h3><dl><dt>Updated on</dt><dd data-field="created_at"></dd><dt>Updated by</dt><dd data-field="updated_by"></dd><dt>Responsible</dt><dd data-field="responsible"></dd><dt>Details</dt><dd data-field="details"></dd></dl></div>';
  target.append(dialog);
  dialog.querySelector('.ssj-close').addEventListener('click',()=>dialog.hidden=true);
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.hidden=true});
  target.querySelectorAll('.ssj-scroll').forEach(scroll=>{scroll.scrollLeft=0});
 }
 window.SahaysetuJourneyTrack={render};
})();