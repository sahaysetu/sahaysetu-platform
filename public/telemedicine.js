const teleEsc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
async function teleApi(path,body){
 if(!window.DoctorAPI)throw new Error('Doctor services are still loading. Refresh and try again.');
 return window.DoctorAPI.post(path,body);
}
async function teleGet(path){
 if(!window.DoctorAPI)throw new Error('Doctor services are still loading. Refresh and try again.');
 return window.DoctorAPI.get(path);
}
function populateConsultationForm(form,data){
 const record=data.record,encounter=data.encounter||{},consultation=record?.consultation||{};
 const patient=record?.patient||{};
 const draft=(()=>{try{return JSON.parse(encounter.prescription_draft_json||'{}')}catch{return {}}})();
 const values=record?{
  age:patient.age,sex:patient.sex,history:consultation.history,labReports:consultation.labReports,diagnosis:consultation.diagnosis,summary:consultation.summary,advice:consultation.advice,
  followUpRequired:consultation.followUpRequired,followUpDate:consultation.followUpDate,followUpInstructions:consultation.followUpInstructions,
  noMedication:record.noMedication,prescription:record.prescription||[]
 }:{
  age:encounter.patient_age,sex:encounter.patient_sex,history:encounter.patient_history,labReports:draft.labReports,diagnosis:encounter.diagnosis,summary:encounter.clinical_summary,advice:encounter.advice,
  followUpRequired:Number(encounter.follow_up_required)===1,followUpDate:encounter.follow_up_date,followUpInstructions:encounter.follow_up,
  noMedication:draft.noMedication===true,prescription:draft.prescription||[]
 };
 form.elements.patientAge.value=values.age??'';
 form.elements.patientSex.value=values.sex||'';
 form.elements.history.value=values.history||'';
 form.elements.labReports.value=values.labReports||'';
 form.elements.diagnosis.value=values.diagnosis||'';
 form.elements.summary.value=values.summary||'';
 form.elements.advice.value=values.advice||'';
 form.elements.followUpRequired.value=values.followUpRequired?'yes':'no';
 form.elements.followUpDate.value=values.followUpDate||'';
 form.elements.followUpInstructions.value=values.followUpInstructions||'';
 form.elements.revisionReason.value='';
 const items=Array.isArray(values.prescription)?values.prescription:[];
 form.querySelector('[data-medicine-list]').innerHTML=(items.length?items:[{}]).map(()=>medicineRow()).join('');
 [...form.querySelectorAll('[data-medicine-row]')].forEach((row,i)=>{
  const m=items[i]||{};
  [['medicineName','name'],['medicineStrength','strength'],['medicineForm','form'],['medicineRoute','route'],['medicineFrequency','frequency'],['medicineDuration','duration'],['medicineInstructions','instructions']].forEach(([field,key])=>{row.querySelector('[name='+field+']').value=m[key]||''});
 });
 form.elements.noMedication.checked=values.noMedication===true;
 const list=form.querySelector('[data-medicine-list]');list.hidden=values.noMedication===true;
 list.querySelectorAll('input').forEach(input=>{input.disabled=values.noMedication===true});
 form.querySelector('[data-add-medicine]').hidden=values.noMedication===true;
 form.querySelector('[data-prescription-link]').hidden=true;
 form.querySelector('[data-revision-panel]').hidden=true;
 form.querySelector('[data-issue-revision]').hidden=true;
 form.querySelector('[data-complete-consultation]').hidden=!!record;
 form.querySelector('button[type=submit]').hidden=!!record;
 form.querySelectorAll('input,select,textarea').forEach(el=>{el.disabled=!!record});
 form.querySelectorAll('[data-remove-medicine]').forEach(el=>{el.disabled=!!record});
 if(record){
  form.querySelector('[data-add-medicine]').hidden=true;
  form.querySelector('[data-prescription-link]').hidden=false;
  form.querySelector('[data-prescription-link]').innerHTML='<p><b>Issued prescription version '+teleEsc(record.version)+'</b> · Earlier versions are preserved.</p><button type="button" class="btn light small" data-regenerate-prescription-link>Generate a replacement secure link</button><button type="button" class="btn light small" data-start-revision>Create correction / revised prescription</button><button type="button" class="btn primary small" data-end-consultation>Mark consultation completed</button>';
 }
}
const DOCTOR_GUIDELINES_VERSION='SAHAYSETU-RMP-ACK-2026-11-v1';
// Small starter generic-name index only; not a complete Indian drug database or prescribing recommendation. Doctor must verify each medicine.
const teleMedicineNames=["acetaminophen","paracetamol","ibuprofen","naproxen","diclofenac","amoxicillin","amoxicillin clavulanate","azithromycin","cefixime","cefuroxime","doxycycline","metronidazole","pantoprazole","omeprazole","famotidine","cetirizine","levocetirizine","fexofenadine","loratadine","salbutamol","budesonide","metformin","glimepiride","insulin","amlodipine","telmisartan","losartan","atorvastatin","rosuvastatin","aspirin","clopidogrel","ondansetron","domperidone","oral rehydration salts","lactulose","polyethylene glycol","ferrous ascorbate","folic acid","vitamin d3","calcium carbonate","mupirocin","clotrimazole","fluconazole","acyclovir","hydrocortisone","lidocaine","chlorhexidine","povidone iodine"];
document.addEventListener('input',async event=>{const input=event.target.closest('[name=medicineName]');if(!input)return;const row=input.closest('[data-medicine-row]'),panel=row?.querySelector('[data-medicine-suggestions]');if(!panel)return;const q=input.value.trim().toLowerCase();panel.innerHTML='';panel.hidden=true;if(q.length<2)return;let records=[];try{if(window.SahaySetuTelemedicineCatalogue)records=await window.SahaySetuTelemedicineCatalogue.search(q,12)}catch(error){/* Manual entry remains available. */}if(input.value.trim().toLowerCase()!==q)return;const matches=records.length?records:teleMedicineNames.filter(n=>n.includes(q)).slice(0,12).map(name=>({generic_ingredient:name,displayColour:'AMBER',pathway_code:'UNMAPPED',consultation_conditions:'Reference classification unavailable; manual review required.'}));panel.innerHTML=matches.map(record=>{const ref=window.SahaySetuTelemedicineCatalogue?.renderReference(record)||{title:record.generic_ingredient,colour:'AMBER',colourLabel:'Amber · unmapped / review required',pathway:'UNMAPPED',conditions:'Manual review required.'};return '<button type="button" class="medicine-suggestion" role="option" data-medicine-choice="'+teleEsc(ref.title)+'" data-medicine-colour="'+teleEsc(ref.colour)+'" data-medicine-pathway="'+teleEsc(ref.pathway)+'" data-medicine-conditions="'+teleEsc(ref.conditions)+'"><span style="color:'+medicineColourCss(ref.colour)+';font-weight:700">'+teleEsc(ref.title)+'</span><small>'+teleEsc(ref.colourLabel+' · '+ref.pathway)+'</small></button>'}).join('');panel.hidden=!matches.length;});
document.addEventListener('click',event=>{const choice=event.target.closest('[data-medicine-choice]');if(choice){const row=choice.closest('[data-medicine-row]'),input=row.querySelector('[name=medicineName]');input.value=choice.dataset.medicineChoice;input.style.setProperty('color',medicineColourCss(choice.dataset.medicineColour),'important');input.style.fontWeight='700';input.dataset.medicineColour=choice.dataset.medicineColour;let note=row.querySelector('[data-medicine-reference-note]');if(!note){note=document.createElement('details');note.setAttribute('data-medicine-reference-note','');note.className='medicine-reference-details';note.innerHTML='<summary>Classification & verification details</summary><small></small>';input.closest('label').appendChild(note)}note.querySelector('small').textContent=choice.dataset.medicineColour+' · '+choice.dataset.medicinePathway+'. '+choice.dataset.medicineConditions+' Verify exact product and suitability with the RMP; catalogue is reference-only.';note.open=false;note.style.display='block';note.style.marginTop='8px';note.style.padding='8px 12px';note.style.border='1px solid #cbd5e1';note.style.borderRadius='8px';note.style.background='#f8fafc';note.querySelector('summary').style.cursor='pointer';note.querySelector('summary').style.color='#176b67';note.querySelector('summary').style.fontWeight='700';note.querySelector('summary').textContent='Show classification & verification details â–¸';row.querySelector('[data-medicine-suggestions]').hidden=true;input.dispatchEvent(new Event('change',{bubbles:true}));return}if(!event.target.closest('[data-medicine-row]'))document.querySelectorAll('[data-medicine-suggestions]').forEach(panel=>panel.hidden=true);document.querySelectorAll('[data-medicine-reference-note][open]').forEach(details=>{if(!details.contains(event.target))details.open=false});});

document.addEventListener('change',event=>{const input=event.target.closest('[name=medicineName]');if(!input||!window.SahaySetuTelemedicineCatalogue)return;const chosen=input.value.trim();if(!chosen)return;window.SahaySetuTelemedicineCatalogue.search(chosen,30).then(records=>{const record=records.find(item=>String(item.generic_ingredient||'').toLowerCase()===chosen.toLowerCase());if(!record)return;const ref=window.SahaySetuTelemedicineCatalogue.renderReference(record);input.style.setProperty('color',medicineColourCss(ref.colour),'important');input.style.fontWeight='700';input.dataset.medicineColour=ref.colour;let note=input.closest('label')?.querySelector('[data-medicine-reference-note]');if(!note){note=document.createElement('details');note.setAttribute('data-medicine-reference-note','');note.className='medicine-reference-details';note.innerHTML='<summary>Classification & verification details</summary><small></small>';input.closest('label')?.appendChild(note)}if(note){note.querySelector('small').textContent=ref.colourLabel+' · '+ref.pathway+'. '+ref.conditions+' '+ref.disclaimer;note.open=false;}}).catch(()=>{});});
function medicineColourCss(colour){return colour==='GREEN'?'#18794e':colour==='RED'?'#b42318':'#a15c00'}
function medicineRow(){return '<div class="account-list-item" data-medicine-row><div class="form-grid"><label class="medicine-autocomplete">Medicine / generic or brand<input name="medicineName" autocomplete="off" maxlength="160" aria-autocomplete="list" aria-expanded="false"><small class="muted">Search suggestions appear directly below while typing. Verify identity and suitability; manual entry allowed.</small><div class="medicine-suggestions" data-medicine-suggestions role="listbox" hidden></div></label><label>Strength<input name="medicineStrength" maxlength="80"></label><label>Dosage form<input name="medicineForm" maxlength="80" placeholder="Tablet / capsule / syrup etc."></label><label>Route<input name="medicineRoute" maxlength="40" placeholder="Oral / topical etc."></label><label>Frequency<input name="medicineFrequency" maxlength="100"></label><label>Duration<input name="medicineDuration" maxlength="80"></label><label class="wide">Special instructions<input name="medicineInstructions" maxlength="240"></label></div><button type="button" class="btn light small" data-remove-medicine>Remove medicine</button></div>'}
function consultationPayload(form){
 const medicines=[...form.querySelectorAll('[data-medicine-row]')].map(row=>Object.fromEntries([['name','medicineName'],['strength','medicineStrength'],['form','medicineForm'],['route','medicineRoute'],['frequency','medicineFrequency'],['duration','medicineDuration'],['instructions','medicineInstructions']].map(([key,name])=>[key,row.querySelector('[name='+name+']')?.value?.trim()||'']))).filter(m=>m.name);
 return {reference:form.dataset.consultationRef,patientAge:Number(form.elements.patientAge.value),patientSex:form.elements.patientSex.value,history:form.elements.history.value,labReports:form.elements.labReports.value,diagnosis:form.elements.diagnosis.value,summary:form.elements.summary.value,advice:form.elements.advice.value,followUpRequired:form.elements.followUpRequired.value==='yes',followUpDate:form.elements.followUpDate.value||null,followUpInstructions:form.elements.followUpInstructions.value,noMedication:form.elements.noMedication.checked,revisionReason:form.elements.revisionReason?.value||'',prescription:medicines};
}
function consultationEditor(ref,patient={}){
 return '<form class="account-list-item" data-consultation-form data-consultation-ref="'+teleEsc(ref)+'"><h4>Consultation record & prescription</h4><div class="form-grid"><label>Customer age (years)<input name="patientAge" type="number" min="0" max="120" value="'+(patient.patient_age??'')+'" required></label><label>Customer sex<select name="patientSex" required><option value="">Select</option><option value="female" '+(patient.patient_sex==='female'?'selected':'')+'>Female</option><option value="male" '+(patient.patient_sex==='male'?'selected':'')+'>Male</option><option value="other" '+(patient.patient_sex==='other'?'selected':'')+'>Other</option><option value="not_specified" '+(['not_specified','prefer_not_to_say'].includes(patient.patient_sex)?'selected':'')+'>Not specified</option></select></label><label class="wide">Relevant history<textarea name="history" maxlength="3000"></textarea></label><label class="wide">Customer-shown lab / investigation reports (optional)<textarea name="labReports" maxlength="4000" placeholder="Test name, date if known, result, units/reference range if shown, Doctor interpretation. Not platform-verified."></textarea></label><label class="wide">Diagnosis / clinical assessment (optional)<input name="diagnosis" maxlength="1000"></label><label class="wide">Consultation summary / clinical notes (optional)<textarea name="summary" maxlength="5000"></textarea></label><label class="wide">Advice / instructions<textarea name="advice" maxlength="3000"></textarea></label><label>Follow-up required?<select name="followUpRequired"><option value="no">No</option><option value="yes">Yes</option></select></label><label>Suggested follow-up date<input name="followUpDate" type="date"></label><label class="wide">Follow-up instructions<textarea name="followUpInstructions" maxlength="1000"></textarea></label></div><div data-revision-panel hidden><label>Reason for correction (required)<textarea name="revisionReason" maxlength="500"></textarea></label></div><h4>Prescription medicines</h4><label class="wide"><span><input type="checkbox" name="noMedication"> No medication prescribed — advice only</span></label><div data-medicine-list>'+medicineRow()+'</div><button type="button" class="btn light small" data-add-medicine>Add another medicine</button><div class="inline-actions"><button type="submit" class="btn light">Save draft</button><button type="button" class="btn primary" data-complete-consultation>Complete consultation & issue prescription</button><button type="button" class="btn light" data-issue-revision hidden>Issue corrected version</button></div><p class="form-message" data-consultation-message aria-live="polite"></p><div data-prescription-link hidden></div></form>';
}
window.renderDoctorTelemedicine=function(requests,provider){
 const host=document.querySelector('#doctorTelemedicineRequests');if(!host)return;
 const tele=(requests||[]).filter(r=>r.care_type==='video');
 const opdHtml='';
 if(!tele.length){host.innerHTML=opdHtml+'<section class="doctor-video-appointments"><p class="muted">No video appointments assigned yet. Appointments coordinated by SAHAYSETU Admin will appear here.</p></section>';return}
 host.innerHTML=opdHtml+'<section class="doctor-video-appointments"><h5>Video teleconsultations</h5>'+tele.map(r=>{
  if(r.status!=='confirmed')return '<article class="account-list-item" data-doctor-consultation-card="'+teleEsc(r.reference)+'"><b>'+teleEsc(r.patient_name||'Customer')+'</b><p>'+teleEsc(r.reference)+' · '+teleEsc(r.preferred_date||'')+' · '+teleEsc(r.preferred_time||'')+'</p><p>Video teleconsultation · '+teleEsc(String(r.status||'pending').replaceAll('_',' '))+'</p><p class="muted">SAHAYSETU Admin is coordinating this appointment. Consultation tools become available after confirmation.</p></article>';
  const phone=String(r.patient_phone||'').replace(/\D/g,'');
  const patientDetails=[r.patient_age!=null?'Age: '+r.patient_age+' years':'',r.patient_sex?'Sex: '+String(r.patient_sex).replaceAll('_',' '):'',r.patient_weight_kg!=null?'Weight: '+r.patient_weight_kg+' kg':'',r.patient_height_cm!=null?'Height: '+r.patient_height_cm+' cm':''].filter(Boolean).join(' · ');
  const patientAddress=r.patient_address?'<p>Customer address: '+teleEsc(r.patient_address)+'</p>':'';
  const whatsapp=phone.length===10?'https://wa.me/91'+phone:'';
  const acknowledged=!!r.doctor_acknowledged_at,started=!!r.consultation_started_at,ended=!!r.consultation_ended_at;
  const ackDetails=!acknowledged?'<details class="account-list-item"><summary>Doctor telemedicine acknowledgement required · version 2026-11-v1</summary><p>Before contacting the customer: confirm customer identity and suitability of remote consultation; explain video limitations; protect confidentiality; follow applicable prescribing restrictions; advise in-person or emergency care when required; and maintain the clinical record. WhatsApp is a third-party service and SAHAYSETU does not record the call.</p><button type="button" class="btn primary small" data-acknowledge-consultation="'+teleEsc(r.reference)+'">I acknowledge the doctor guidelines</button></details>':'';
  const nextAction=ended?'<button type="button" class="btn light small" data-load-consultation-record>View saved consultation / corrections</button>':started?'<button type="button" class="btn light small" data-resume-consultation>Resume consultation documentation</button>':acknowledged?'<button type="button" class="btn primary small" data-start-consultation="'+teleEsc(r.reference)+'">Call connected — start consultation timer</button>':'<button type="button" class="btn primary small" data-start-consultation="'+teleEsc(r.reference)+'" hidden>Start consultation timer</button>';
  const completionAction=ended?'<span class="status" role="status">Consultation Completed</span>':started?'<button type="button" class="btn primary small" data-end-consultation-card="'+teleEsc(r.reference)+'">Mark Consultation Completed</button>':'';
  return '<article class="account-list-item" data-doctor-consultation-card="'+teleEsc(r.reference)+'"><div><b>'+teleEsc(r.patient_name||'Customer')+'</b><p>'+teleEsc(r.reference)+' · '+teleEsc(r.preferred_date||'')+' · '+teleEsc(r.preferred_time||'')+'</p>'+(patientDetails?'<p>'+teleEsc(patientDetails)+'</p>':'')+patientAddress+'<p>Customer WhatsApp: '+teleEsc(r.patient_phone||'Not provided')+'</p>'+(r.patient_notes?'<p>Reason for consultation: '+teleEsc(r.patient_notes)+'</p>':'')+'</div>'+
   '<a class="btn light small" data-whatsapp-link href="'+(whatsapp||'#')+'" target="_blank" rel="noopener noreferrer" '+(acknowledged&&whatsapp?'':'hidden')+'><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" style="display:inline-block;vertical-align:-4px;margin-right:6px;fill:currentColor"><path d="M12.04 2a9.87 9.87 0 0 0-8.49 14.9L2 22l5.27-1.38A9.96 9.96 0 1 0 12.04 2Zm0 18.2a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.12.82.83-3.04-.2-.31A8.2 8.2 0 1 1 12.04 20.2Zm4.5-6.14c-.25-.12-1.47-.73-1.7-.81-.23-.08-.4-.12-.57.12-.17.25-.65.81-.8.98-.15.16-.3.18-.55.06-.25-.12-1.05-.39-2-.1-.74-.66-1.23-1.48-1.37-1.73-.14-.25-.02-.38.1-.5.11-.1.25-.29.37-.43.12-.15.16-.25.25-.42.08-.16.04-.31-.02-.43-.06-.12-.57-1.37-.78-1.88-.2-.49-.41-.42-.57-.43h-.49c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1s.9 2.43 1.02 2.6c.12.16 1.77 2.7 4.29 3.79.6.26 1.07.41 1.44.52.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.06-.1-.23-.16-.48-.29Z"/></svg><span>Open WhatsApp chat</span></a>'+ackDetails+nextAction+completionAction+
   '<p class="muted">After the customer and doctor connect on WhatsApp video, start the consultation timer here. The timer records actual consultation start and end times; it does not monitor or record the call.</p><div data-consultation-editor hidden>'+consultationEditor(r.reference,r)+'</div></article>';
 }).join('')+'</section>';
};

function teleMsg(form,message,ok=false){const el=form.querySelector('[data-consultation-message]');if(el){el.textContent=message;el.className='form-message '+(ok?'success':'')}}
document.addEventListener('change',event=>{
 if(event.target.name==='noMedication'){
  const form=event.target.closest('[data-consultation-form]');if(!form)return;
  const disabled=event.target.checked,list=form.querySelector('[data-medicine-list]');
  if(list){list.hidden=disabled;list.querySelectorAll('input').forEach(input=>{input.disabled=disabled;if(disabled)input.value=''})}
  const add=form.querySelector('[data-add-medicine]');if(add)add.hidden=disabled;
 }
});
document.addEventListener('click',async event=>{
 const acknowledge=event.target.closest('[data-acknowledge-consultation]');
 if(acknowledge){const ref=acknowledge.dataset.acknowledgeConsultation,card=acknowledge.closest('[data-doctor-consultation-card]');acknowledge.disabled=true;try{const result=await teleApi('/api/v1/account/provider/consultation/acknowledge',{reference:ref,guidelinesVersion:DOCTOR_GUIDELINES_VERSION});const details=acknowledge.closest('details');if(details)details.hidden=true;const wa=card.querySelector('[data-whatsapp-link]');if(wa&&result.whatsappUrl){wa.href=result.whatsappUrl;wa.hidden=false;}const phone=card.querySelector('[data-patient-whatsapp]');if(phone)phone.textContent='Customer WhatsApp: Ready to open';const start=card.querySelector('[data-start-consultation]');if(start)start.hidden=false;}catch(error){acknowledge.disabled=false;alert(error.message)}return}
 const start=event.target.closest('[data-start-consultation]');
 if(start){const ref=start.dataset.startConsultation;start.disabled=true;try{await teleApi('/api/v1/account/provider/consultation/start',{reference:ref});start.hidden=true;const card=start.closest('[data-doctor-consultation-card]');card.querySelector('[data-consultation-editor]').hidden=false;}catch(error){start.disabled=false;alert(error.message)}return}
 const resume=event.target.closest('[data-resume-consultation], [data-load-consultation-record]');
 if(resume){const card=resume.closest('[data-doctor-consultation-card]'),form=card.querySelector('[data-consultation-form]'),ref=form.dataset.consultationRef;resume.disabled=true;try{const data=await teleGet('/api/v1/account/provider/consultation?reference='+encodeURIComponent(ref));populateConsultationForm(form,data);card.querySelector('[data-consultation-editor]').hidden=false;resume.hidden=true;}catch(error){resume.disabled=false;alert(error.message)}return}
 const add=event.target.closest('[data-add-medicine]');if(add){add.closest('form').querySelector('[data-medicine-list]').insertAdjacentHTML('beforeend',medicineRow());return}
 const remove=event.target.closest('[data-remove-medicine]');if(remove){const list=remove.closest('[data-medicine-list]');if(list?.querySelectorAll('[data-medicine-row]').length>1)remove.closest('[data-medicine-row]').remove();return}

 const endConsultation=event.target.closest('[data-end-consultation], [data-end-consultation-card]');
 if(endConsultation){const form=endConsultation.closest('[data-consultation-form]'),ref=form?.dataset.consultationRef||endConsultation.dataset.endConsultationCard;if(!ref)return;if(!confirm('Mark this video consultation as completed?'))return;endConsultation.disabled=true;try{await teleApi('/api/v1/account/provider/consultation/end',{reference:ref});if(form){teleMsg(form,'Consultation marked completed successfully.',true);endConsultation.hidden=true;}else{endConsultation.outerHTML='<span class="status" role="status">Consultation Completed</span>';}window.sahaysetuDoctorRefresh?.();}catch(error){endConsultation.disabled=false;if(form)teleMsg(form,error.message);else alert(error.message)}return}
 const complete=event.target.closest('[data-complete-consultation], [data-issue-revision]');
 if(complete){
  const form=complete.closest('[data-consultation-form]');if(!form.reportValidity())return;
  const payload=consultationPayload(form),isRevision=complete.hasAttribute('data-issue-revision');
  if(isRevision&&!payload.revisionReason.trim()){teleMsg(form,'Enter the reason for this correction.');return}
  complete.disabled=true;
  try{
   const result=await teleApi('/api/v1/account/provider/consultation/complete',payload);
   teleMsg(form,(result.isRevision?'Corrected prescription version ':'Consultation and prescription version ')+result.version+' preserved successfully.',true);
   const panel=form.querySelector('[data-prescription-link]');panel.hidden=false;
   panel.innerHTML='<p><b>Secure customer prescription link · Version '+teleEsc(result.version)+'</b></p><p><a href="'+teleEsc(result.prescriptionLink)+'" target="_blank" rel="noopener noreferrer">Open printable prescription</a></p><button type="button" class="btn light small" data-copy-prescription-link="'+teleEsc(result.prescriptionLink)+'">Copy secure link to share on WhatsApp</button><button type="button" class="btn light small" data-regenerate-prescription-link>Replace secure link</button><button type="button" class="btn light small" data-start-revision>Create correction / revised prescription</button>';
   form.querySelector('[data-complete-consultation]').hidden=true;
   form.querySelector('[data-issue-revision]').hidden=true;
   form.querySelector('[data-revision-panel]').hidden=true;
   form.querySelector('[data-add-medicine]').hidden=true;
   form.querySelectorAll('input,select,textarea').forEach(el=>{el.disabled=true});
   form.querySelectorAll('[data-remove-medicine]').forEach(el=>el.disabled=true);
   form.querySelector('button[type=submit]').hidden=true;
   complete.disabled=false;
  }catch(error){complete.disabled=false;teleMsg(form,error.message)}
  return;
 }
 const regen=event.target.closest('[data-regenerate-prescription-link]');
 if(regen){
  const form=regen.closest('[data-consultation-form]'),ref=form.dataset.consultationRef;regen.disabled=true;
  try{const result=await teleApi('/api/v1/account/provider/prescription-link',{reference:ref});const panel=form.querySelector('[data-prescription-link]');panel.innerHTML='<p><b>Secure prescription link · Version '+teleEsc(result.version)+'</b></p><p><a href="'+teleEsc(result.prescriptionLink)+'" target="_blank" rel="noopener noreferrer">Open printable prescription</a></p><button type="button" class="btn light small" data-copy-prescription-link="'+teleEsc(result.prescriptionLink)+'">Copy secure link to share on WhatsApp</button><button type="button" class="btn light small" data-regenerate-prescription-link>Replace secure link</button><button type="button" class="btn light small" data-start-revision>Create correction / revised prescription</button>';}
  catch(error){teleMsg(form,error.message);regen.disabled=false}return;
 }
 const revise=event.target.closest('[data-start-revision]');
 if(revise){
  const form=revise.closest('[data-consultation-form]');
  form.querySelectorAll('input,select,textarea').forEach(el=>{el.disabled=false});
  form.querySelectorAll('[data-remove-medicine]').forEach(el=>{el.disabled=false});
  const noMedication=form.elements.noMedication.checked;
  const list=form.querySelector('[data-medicine-list]');
  if(list){list.hidden=noMedication;list.querySelectorAll('input').forEach(input=>{input.disabled=noMedication})}
  form.querySelector('[data-add-medicine]').hidden=noMedication;
  form.querySelector('[data-revision-panel]').hidden=false;
  form.elements.revisionReason.required=true;
  revise.hidden=true;
  form.querySelector('[data-issue-revision]').hidden=false;
  return;
 }
 const copy=event.target.closest('[data-copy-prescription-link]');if(copy){const value=copy.dataset.copyPrescriptionLink;try{await navigator.clipboard.writeText(value);copy.textContent='Link copied';}catch{prompt('Copy this secure prescription link',value)}}
});
document.addEventListener('submit',async event=>{
 const form=event.target.closest('[data-consultation-form]');if(!form)return;event.preventDefault();if(!form.reportValidity())return;
 const payload=consultationPayload(form);const save=form.querySelector('button[type=submit]');save.disabled=true;
 try{await teleApi('/api/v1/account/provider/encounter',payload);teleMsg(form,'Draft saved. You can continue the consultation and update this record.',true)}
 catch(error){teleMsg(form,error.message)}finally{save.disabled=false}
});

if(window.sahaysetuDoctorData)window.renderDoctorTelemedicine(window.sahaysetuDoctorData.requests||[],window.sahaysetuDoctorData.provider||null);
