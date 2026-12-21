const escHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fmtDate=value=>{if(!value)return 'â€”';const d=new Date(value);return Number.isNaN(d.getTime())?escHtml(value):new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeZone:'Asia/Kolkata'}).format(d)};
async function loadPrescription(){
 const params=new URLSearchParams(location.search),token=params.get('token'),reference=params.get('reference');
 let response;
 if(token){response=await fetch('/api/v1/prescription/access?token='+encodeURIComponent(token),{cache:'no-store'})}
 else if(reference){
  const session=sessionStorage.getItem('ss_account_token');
  if(!session)throw new Error('Please sign in to your SAHAYSETU patient account, then reopen this prescription.');
  response=await fetch('/api/v1/account/prescription?reference='+encodeURIComponent(reference),{headers:{Authorization:'Bearer '+session}});
 }else throw new Error('A valid secure prescription link is required.');
 const data=await response.json();if(!response.ok)throw new Error(data.message||'Prescription could not be retrieved.');
 if(token)history.replaceState(null,'',location.pathname);
 return data.record;
}
function renderPrescription(r){
 const doctor=r.doctor||{},patient=r.patient||{},consultation=r.consultation||{},items=Array.isArray(r.prescription)?r.prescription:[];
 const section=(title,value)=>value&&String(value).trim()?'<section><h3>'+title+'</h3><p>'+escHtml(value)+'</p></section>':'';
 const medicineRows=items.map((m,i)=>'<tr><td>'+(i+1)+'</td><td>'+escHtml(m.form)+'</td><td><b class="medicine-print-name">'+escHtml(m.name)+'</b>'+(m.instructions?'<br>'+escHtml(m.instructions):'')+'</td><td>'+escHtml(m.strength)+'</td><td>'+escHtml(m.route)+'</td><td>'+escHtml(m.frequency)+'</td><td>'+escHtml(m.duration)+'</td></tr>').join('');
 const follow=consultation.followUpRequired?('Yes â€” '+(consultation.followUpDate?fmtDate(consultation.followUpDate):'date to be arranged')):'No';
 document.querySelector('#prescriptionContent').innerHTML=
 '<header class="header"><div class="brand"><img src="/sahaysetu-logo.png" alt="SAHAYSETU logo"></div><div class="doctor"><h2>'+escHtml(doctor.name||'Doctor')+'</h2><p>'+escHtml(doctor.qualification||'')+'</p><p>'+escHtml(doctor.specialty||'')+'</p><p>Registration No.: '+escHtml(doctor.registration||'Not recorded')+'</p></div></header>'+
 '<h1>MEDICAL PRESCRIPTION</h1><div class="patient">'+
 '<div class="field"><small>Patient name</small><strong>'+escHtml(patient.name||'â€”')+'</strong></div>'+
 '<div class="field"><small>Age</small><strong>'+(patient.age===0?'0':escHtml(patient.age||'â€”'))+'</strong></div>'+
 '<div class="field"><small>Sex</small><strong>'+escHtml(patient.sex||'â€”')+'</strong></div>'+
 '<div class="field"><small>Consultation date</small><strong>'+fmtDate(consultation.endedAt||r.issuedAt)+'</strong></div>'+
 '<div class="field"><small>Appointment date / time</small><strong>'+fmtDate(r.appointment?.date)+' Â· '+escHtml(r.appointment?.time||'â€”')+'</strong></div>'+

 '<div class="field"><small>Appointment reference</small><strong>'+escHtml(r.reference||'â€”')+'</strong></div>'+
 '<div class="field"><small>Prescription version</small><strong>'+escHtml(r.version||1)+'</strong></div></div>'+
 (r.patientReason?'<section><h3>Patient&#39;s reason for consultation</h3><p>'+escHtml(r.patientReason)+'</p></section>':'')+
 section('Relevant history',consultation.history)+section('Laboratory / investigation reports shown by patient',consultation.labReports)+section('Diagnosis / clinical assessment',consultation.diagnosis)+section('Consultation summary / clinical notes',consultation.summary)+(r.revisionReason?section('Correction note',r.revisionReason):'')+
 (items.length?'<section><div class="rx">â„ž</div><h3>Prescription</h3><table><thead><tr><th>#</th><th>Formulation</th><th>Medicine</th><th>Strength</th><th>Route</th><th>Frequency</th><th>Duration</th></tr></thead><tbody>'+medicineRows+'</tbody></table></section>':'<section><div class="rx">â„ž</div><h3>Prescription</h3><p>No medicine prescribed; clinical advice only.</p></section>')+
 section('Advice / Instructions',consultation.advice)+
 (consultation.followUpRequired||consultation.followUpInstructions?'<section class="follow"><h3>Follow-up</h3><p>'+escHtml(consultation.followUpRequired?follow:'')+'</p>'+(consultation.followUpInstructions?'<p>'+escHtml(consultation.followUpInstructions)+'</p>':'')+'</section>':'')+
 '<div class="emergency"><b>Emergency medical advice:</b> If you experience severe symptoms, sudden deterioration or a medical emergency, seek immediate medical attention at the nearest hospital or emergency department. Do not delay emergency care while waiting for an online consultation.</div>'+
 '<div class="signature"><strong>'+escHtml(doctor.name||'Doctor')+'</strong><small>Doctor authentication recorded by SAHAYSETU</small><small>Registration No.: '+escHtml(doctor.registration||'â€”')+'</small><small>Issued: '+fmtDate(r.issuedAt)+'</small></div>'+
 '<footer class="footer">SAHAYSETU Â· Prescription ID '+escHtml(r.reference||'')+' Â· Version '+escHtml(r.version||1)+'<br>Generated from the preserved consultation record. Verify the source link before relying on this document.</footer>';
 document.querySelector('#prescriptionState').hidden=true;document.querySelector('#prescriptionContent').hidden=false;
}
const sheet=document.querySelector('#prescriptionContent');
window.addEventListener('beforeprint',()=>{const pageHeight=1020;const contentHeight=sheet.scrollHeight;const scale=contentHeight>pageHeight?Math.max(.72,pageHeight/contentHeight):1;sheet.style.setProperty('--print-scale',String(scale));});
window.addEventListener('afterprint',()=>sheet.style.removeProperty('--print-scale'));
document.querySelector('#printPrescription').addEventListener('click',()=>window.print());
loadPrescription().then(renderPrescription).catch(error=>{const state=document.querySelector('#prescriptionState');state.className='error';state.textContent=error.message;});
