/* Accessible mobile navigation for the public SAHAYSETU header. */
(()=>{
 const toggle=document.getElementById('mobileNavToggle');
 const nav=document.getElementById('siteNavigation');
 if(!toggle||!nav)return;
 const isOpen=()=>toggle.getAttribute('aria-expanded')==='true';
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
  const firstControl=nav.querySelector('a,button');
  if(firstControl)firstControl.focus();
 };
 toggle.addEventListener('click',()=>isOpen()?close():open());
 nav.addEventListener('click',event=>{
  if(event.target.closest('a,button'))close();
 });
 document.addEventListener('click',event=>{
  if(isOpen()&&!nav.contains(event.target)&&!toggle.contains(event.target))close();
 });
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&isOpen()){
   event.preventDefault();
   close({restoreFocus:true});
  }
 });
 window.addEventListener('hashchange',()=>close());
 window.addEventListener('pageshow',()=>close());
 window.addEventListener('resize',()=>{
  if(window.matchMedia('(min-width: 1051px)').matches)close();
 });
})();