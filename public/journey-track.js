/* SAHAYSETU reusable medical ECG journey tracker â€” adapts to the existing live event ledger. */
(()=> {
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const stages=[
  ['booking_received','Booking received','clipboard'],
  ['lab_accepted','Booking confirmed','calendar'],
  ['agent_assigned','Agent assignment','user'],
  ['agent_en_route','Agent on the way','route'],
  ['agent_arrived','Agent arrived','pin'],
  ['sample_collected','Sample collected','tube'],
  ['sample_received','Received at laboratory','building'],
  ['testing','Testing in progress','microscope'],
  ['report_ready','Report ready','report']
 ];
 const icons={clipboard:'â–¤',calendar:'â–¦',user:'â™™',route:'âŒ–',pin:'âŒ–',tube:'â—‰',building:'â–¥',microscope:'âš•',report:'â–§'};
 const stageForStatus={requested:'booking_received',accepted:'lab_accepted',confirmed:'lab_accepted',agent_assigned:'agent_assigned',agent_assignment_rejected:'agent_assigned',en_route:'agent_en_route',arrived:'agent_arrived',sample_collected:'sample_collected',sample_received:'sample_received',sampling_done:'sample_collected',processing:'testing',test_done:'testing',report_ready:'report_ready'};
 const titleForStatus={requested:'Booking received',accepted:'Booking confirmed',agent_assigned:'Agent assigned',agent_assignment_rejected:'Agent declined assignment — awaiting reassignment',en_route:'Agent on the way',arrived:'Agent arrived',payment_done:'Cash payment confirmed',sample_collected:'Sample collected',sample_received:'Sample received at laboratory',sampling_done:'Sample collection confirmed at laboratory',processing:'Testing in progress',test_done:'Testing completed',report_ready:'Report ready',cancelled:'Booking cancelled'};
 function normalize(item){
  const raw=Array.isArray(item.events)?item.events:(Array.isArray(item.tracking_history)?item.tracking_history:[]);
  const events=raw.map((e,i)=>({id:e.id??(String(e.status||e.stage_key||'event')+'-'+i),stage_key:e.stage_key||stageForStatus[e.status]||null,title:e.title||titleForStatus[e.status]||String(e.status||'Update').replaceAll('_',' '),created_at:e.created_at||'',updated_by:e.updated_by||e.actor_role||'System',responsible:e.responsible||e.actor_role||'SAHAYSETU',details:e.details||e.note||'No additional details recorded.'}));
  const latest=[...events].reverse().find(e=>e.stage_key);
  const current=latest?.stage_key||stageForStatus[item.tracking_status]||stageForStatus[item.sample_status]||stageForStatus[item.status]||'booking_received';
  const idx=Math.max(0,stages.findIndex(s=>s[0]===current));
  return {events,idx};
 }
 function render(target,item){
  if(!target)return;
  // JourneyTrack is exclusively for home-collection diagnostic orders. Never render it for doctor appointments, video/audio telemedicine or other service requests.
  if(item?.care_type!=='diagnostic'||item?.collection_method!=='home'){target.replaceChildren();target.hidden=true;return;}
  target.hidden=false;
  const {events,idx}=normalize(item);
  const visible=item.collection_method==='visit'?stages.filter(s=>!s[0].startsWith('agent_')):stages;
  const currentKey=stages[idx]?.[0],stageIndex=Math.max(0,visible.findIndex(s=>s[0]===currentKey));
  const boxes=visible.map((s,i)=>{
   const done=i<stageIndex,current=i===stageIndex,cls=done?'done':current?'current':'upcoming';
   const hasEvents=events.some(e=>e.stage_key===s[0]);
   const stage='<button type="button" class="ssj-stage '+cls+'" '+(hasEvents?'data-journey-stage="'+esc(s[0])+'"':'disabled')+' aria-label="'+esc(s[1])+(done?' â€” completed':'')+'"><span class="ssj-stage-icon">'+icons[s[2]]+'</span><span class="ssj-stage-title">'+esc(s[1])+'</span>'+(done?'<span class="ssj-check">âœ“</span>':'')+'</button>';
   const connector=i<visible.length-1?'<span class="ssj-connector '+(i<stageIndex?'completed':'upcoming')+'" aria-hidden="true"></span>':'';
   return stage+connector;
  }).join('');
  target.innerHTML='<section class="ssj-card"><div class="ssj-head"><div><span class="ssj-eyebrow">SAHAYSETU JOURNEYTRACK</span><h3>Home collection diagnostic journey</h3></div><span class="ssj-live"><i></i> Live updates</span></div><div class="ssj-scroll" tabindex="0" aria-label="Scrollable diagnostic journey"><div class="ssj-rail">'+boxes+'</div></div><div class="ssj-hint">Swipe horizontally to view every stage. Select a completed or current milestone for details.</div></section><div class="ssj-modal" hidden role="dialog" aria-modal="true" aria-label="Journey update details"><div class="ssj-modal-box"><button type="button" class="ssj-close" aria-label="Close">Ã—</button><span class="ssj-eyebrow">STATUS UPDATE DETAILS</span><h3 class="ssj-modal-title"></h3><dl><dt>Updated on</dt><dd data-field="created_at"></dd><dt>Updated by</dt><dd data-field="updated_by"></dd><dt>Responsible</dt><dd data-field="responsible"></dd><dt>Details</dt><dd data-field="details"></dd></dl></div></div>';
  const modal=target.querySelector('.ssj-modal');
  function open(e){if(!e)return;modal.querySelector('.ssj-modal-title').textContent=e.title||'Status update';['created_at','updated_by','responsible','details'].forEach(k=>modal.querySelector('[data-field="'+k+'"]').textContent=e[k]||'Not recorded');modal.hidden=false;}
  target.querySelectorAll('[data-journey-stage]').forEach(el=>el.addEventListener('click',()=>{
   const related=events.filter(e=>e.stage_key===el.dataset.journeyStage);
   const latestEvent=related[related.length-1];
   open(latestEvent?{...latestEvent,details:[latestEvent.details,...related.slice(0,-1).map(e=>e.title+' Â· '+e.created_at+' Â· '+e.updated_by)].filter(Boolean).join('\\n')}:{title:stages.find(s=>s[0]===el.dataset.journeyStage)?.[1],created_at:'Historical event not retained',updated_by:'Not recorded',responsible:'Not recorded',details:'This milestone is complete based on the latest recorded booking status. An individual historical event is not available for this older update.'});
  }));
  target.querySelector('.ssj-close').addEventListener('click',()=>modal.hidden=true);
  modal.addEventListener('click',e=>{if(e.target===modal)modal.hidden=true});
  target.querySelector('.ssj-scroll').scrollLeft=Math.max(0,stageIndex*142-90);
 }
 window.SahaysetuJourneyTrack={render};
})();