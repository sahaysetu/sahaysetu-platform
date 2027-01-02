/* Shared SAHAYSETU vertical service journey for patient and provider dashboards. */
(()=> {
 const ssTime=window.SAHAYSETU_TIME;const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const homeStages=[['confirmed','Service Confirmed'],['agent_assigned','Agent Assignment'],['en_route','On the way'],['arrived','Arrived'],['sample_collected','Procedure done'],['processing','Test going on at Diagnostic centre'],['report_ready','Report Ready']];
 const visitStages=[['confirmed','Service Confirmed'],['patient_arrived','Patient Arrived'],['procedure_going_on','Test going on at Diagnostic centre'],['report_ready','Report Ready']];
 const aliases={requested:'confirmed',accepted:'confirmed',confirmed:'confirmed',lab_accepted:'confirmed',booking_confirmed:'confirmed',agent_assignment:'agent_assigned',agent_assignment_rejected:'agent_assigned',assigned:'agent_assigned',agent_en_route:'en_route',agent_arrived:'arrived',collection_agent_arrived:'arrived',sampling_done:'sample_collected',sample_received:'processing',lab_sample_received:'processing',sample_received_at_lab:'processing',testing:'processing',test_in_progress:'processing',test_done:'processing',test_completed:'processing',report_prepared:'report_ready'};
 function normalize(events,method,requestStatus){
  const stages=method==='visit'?visitStages:homeStages,allowed=new Set(stages.map(x=>x[0]));
  const normalized=(Array.isArray(events)?events:[]).map((e,i)=>{
   let status=aliases[e.status]||e.status;
   if(method==='visit'&&status==='sample_collected')status='patient_arrived';
   if(method==='visit'&&status==='processing')status='procedure_going_on';
   return {...e,id:e.id??(String(e.status||'event')+'-'+i),stage_key:allowed.has(status)?status:null,status,created_at:e.created_at||'',updated_by:e.updated_by||e.actor_role||'System',responsible:e.responsible||e.actor_role||'SAHAYSETU',details:e.details||e.note||'No additional details recorded.'};
  }).filter(e=>e.stage_key);
  if(['accepted','confirmed','completed','assigned','en_route','arrived','collected'].includes(requestStatus)&&!normalized.some(e=>e.stage_key==='confirmed'))normalized.unshift({stage_key:'confirmed',status:'confirmed',title:'Service Confirmed',created_at:'Confirmed by Admin',updated_by:'Admin',responsible:'SAHAYSETU',details:'Your service has been confirmed.'});
  const currentStatus=aliases[requestStatus]||requestStatus;
  if(allowed.has(currentStatus)&&!normalized.some(e=>e.stage_key===currentStatus))normalized.push({stage_key:currentStatus,status:currentStatus,created_at:'Current status',updated_by:'System',responsible:'SAHAYSETU',details:'This is the latest recorded operational status.'});
  return normalized;
 }
 function timeline(method,events,requestStatus,centre){
  const stages=method==='visit'?visitStages:homeStages,normalized=normalize(events,method,requestStatus);
  const latest=normalized[normalized.length-1],currentIndex=latest?stages.findIndex(s=>s[0]===latest.stage_key):-1;
  const cards=stages.map((s,i)=>{
   const related=normalized.filter(e=>e.stage_key===s[0]),event=related[related.length-1],state=i<currentIndex?'done':i===currentIndex?'current':'upcoming';
   const stamp=event?.created_at||'Upcoming';
   return '<li class="ssj-stage '+state+'" data-stage-status="'+state+'"><span class="ssj-marker" aria-hidden="true">'+(state==='done'?'✓':state==='current'?'●':'')+'</span><div class="ssj-stage-body"><b>'+esc(s[1])+'</b><small>'+(event?esc(event?ssTime.formatDateTime(stamp):stamp):'Upcoming')+'</small></div><span class="ssj-stage-state">'+(state==='done'?'Completed':state==='current'?'Current':'Upcoming')+'</span></li>';
  }).join('');
  const fulfilmentLabel=method==='visit'?'Centre Visit':'Home Collection';
  return '<section class="ssj-card"><div class="ssj-head"><div><h3>Service Journey</h3><p class="ssj-centre">Diagnostic Centre: <b>'+esc(centre||'Selected Diagnostic Centre')+'</b><small class="ssj-fulfilment"> · '+fulfilmentLabel+'</small></p></div><span class="ssj-live">'+(Math.max(0,currentIndex+1))+' / '+stages.length+' stages</span></div><ol class="ssj-timeline">'+cards+'</ol></section>';
 }
 function centreName(item,group){
  return String(group?.diagnostic_centre_name||group?.diagnostic_centre?.name||group?.diagnostic_lab_name||group?.lab_name||item?.diagnostic_centre_name||item?.diagnostic_centre?.name||item?.diagnostic_lab_name||item?.lab_name||item?.labName||item?.name||'').trim();
 }
 function render(target,item){
  if(!target)return;
  if(item?.care_type&&item.care_type!=='diagnostic'){target.replaceChildren();target.hidden=true;return;}
  const groups=Array.isArray(item?.fulfilment_groups)?item.fulfilment_groups:[];
  const methods=groups.length?groups.map(g=>({method:g.fulfilment_method||'home',events:g.tracking_history||[],group:g})):[{method:item?.collection_method==='visit'?'visit':'home',events:item?.events||item?.tracking_history||[],group:null}];
  target.hidden=false;
  target.innerHTML=methods.map(g=>timeline(g.method,g.events,item?.status||item?.request_status,centreName(item,g.group))).join('');
 }
 window.SahaysetuJourneyTrack={render};
})();