/* Accessible mobile navigation for the public SAHAYSETU header. */
(()=>{
 const toggle=document.getElementById('mobileNavToggle');
 const nav=document.getElementById('siteNavigation');
 if(!toggle||!nav)return;
 const close=({restoreFocus=false}={})=>{
  nav.classList.remove('is-open');
  toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-label','Open navigation');
  if(restoreFocus)toggle.focus();
 };
 const open=()=>{
  nav.classList.add('is-open');
  toggle.setAttribute('aria-expanded','true');
  toggle.setAttribute('aria-label','Close navigation');
 };
 toggle.addEventListener('click',()=>toggle.getAttribute('aria-expanded')==='true'?close():open());
 nav.addEventListener('click',event=>{
  const link=event.target.closest('a');
  if(link||event.target.closest('button'))close();
 });
 document.addEventListener('click',event=>{
  if(toggle.getAttribute('aria-expanded')!=='true')return;
  if(!nav.contains(event.target)&&!toggle.contains(event.target))close();
 });
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true')close({restoreFocus:true});
 });
 window.addEventListener('resize',()=>{
  if(window.matchMedia('(min-width: 1051px)').matches)close();
 });
})();
