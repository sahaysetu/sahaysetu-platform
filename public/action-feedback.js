(function(){
 'use strict';
 if(window.SahaysetuActionFeedback)return;
 const timers=new WeakMap();
 const liveRegion=()=>{
  let node=document.getElementById('ssActionFeedbackRegion');
  if(node)return node;
  node=document.createElement('div');
  node.id='ssActionFeedbackRegion';
  node.className='ss-action-feedback-region';
  node.setAttribute('aria-live','polite');
  node.setAttribute('aria-atomic','true');
  node.setAttribute('role','status');
  document.body.appendChild(node);
  return node;
 };
 const resolve=(target)=>{
  if(target&&typeof target!=='string'&&target.nodeType===1)return target;
  if(typeof target==='string'){
   try{return document.querySelector(target)}catch(_){return null}
  }
  return null;
 };
 function render(target,type,message,nextStep){
  const text=String(message||'');
  let node=resolve(target);
  if(!node){
   const region=liveRegion();
   node=document.createElement('div');
   node.className='ss-action-feedback';
   region.replaceChildren(node);
  }else if(!node.classList.contains('ss-action-feedback')){
   let sibling=node.nextElementSibling;
   if(!sibling||!sibling.classList.contains('ss-action-feedback')){
    sibling=document.createElement('div');
    sibling.className='ss-action-feedback';
    sibling.setAttribute('aria-atomic','true');
    node.insertAdjacentElement('afterend',sibling);
   }
   node=sibling;
  }
  const old=timers.get(node);
  if(old)clearTimeout(old);
  node.replaceChildren();
  node.className='ss-action-feedback ss-action-feedback--'+type;
  node.setAttribute('role',type==='failure'?'alert':'status');
  node.setAttribute('aria-live',type==='failure'?'assertive':'polite');
  const messageNode=document.createElement('span');
  messageNode.textContent=text;
  node.appendChild(messageNode);
  if(nextStep){
   const detail=document.createElement('span');
   detail.className='ss-action-feedback__next';
   detail.textContent=String(nextStep);
   node.appendChild(detail);
  }
  node.hidden=false;
  if(type==='success'||type==='failure'||type==='unconfirmed'){
   timers.set(node,setTimeout(()=>{node.replaceChildren();node.hidden=true},8000));
  }else node.hidden=false;
  return node;
 }
 window.SahaysetuActionFeedback=Object.freeze({
  showPending:(target,message='Processing…')=>render(target,'pending',message),
  showSuccess:(target,message='Completed successfully.')=>render(target,'success',message),
  showFailure:(target,message='Could not complete this action.',nextStep)=>render(target,'failure',message,nextStep),
  showUnconfirmed:(target,message='The result could not be confirmed.',nextStep)=>render(target,'unconfirmed',message,nextStep),
  clear:(target)=>{const node=resolve(target);if(node){const feedback=node.classList.contains('ss-action-feedback')?node:node.nextElementSibling;if(feedback&&feedback.classList.contains('ss-action-feedback')){const timer=timers.get(feedback);if(timer)clearTimeout(timer);feedback.replaceChildren();feedback.hidden=true}}}
 });
})();