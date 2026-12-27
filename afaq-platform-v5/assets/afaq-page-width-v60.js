/* Full-width screen mode, shared by the V5 pages only. */
(function(){
 'use strict';
 const root=document.documentElement,key='afaq_v5_page_width_v60';
 let wide=true;
 try{wide=localStorage.getItem(key)!=='standard'}catch{}
 root.classList.toggle('afaq-wide-v60',wide);
 function mount(){
  if(document.getElementById('afaqPageWidthToggle'))return;
  const host=document.getElementById('awWidthSlot')||document.querySelector('.header-actions,.contest-header-actions')||document.querySelector('header.topbar,header.toolbar,header nav,.jana-top');
  if(!host)return;
  const button=document.createElement('button');
  button.type='button';button.id='afaqPageWidthToggle';
  button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 12H6m0 0 2-2m-2 2 2 2m6-2h4m0 0-2-2m2 2-2 2"/></svg><span></span>';
  function sync(){root.classList.toggle('afaq-wide-v60',wide);button.setAttribute('aria-pressed',String(wide));button.querySelector('span').textContent=wide?'العرض المعتاد':'ملء عرض الصفحة';button.title=wide?'العودة إلى العرض المعتاد':'ملء عرض الصفحة من اليمين واليسار';}
  sync();button.addEventListener('click',()=>{wide=!wide;try{localStorage.setItem(key,wide?'wide':'standard')}catch{}sync()});host.appendChild(button);
  window.addEventListener('storage',ev=>{if(ev.key===key){wide=ev.newValue!=='standard';sync()}});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();