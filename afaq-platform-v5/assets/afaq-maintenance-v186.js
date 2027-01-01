/* V186: maintenance notice for academy HTML pages; only the verified main supervisor bypasses it. */
(function(){
'use strict';
const api='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-operations-v186';
let status=null,managerToken='',busy=false,overlay=null,locked=[],lastToken='',tries=0;
const token=()=>{try{return typeof auth!=='undefined'&&auth.user?.role==='supervisor'&&!window.AFAQ_ROLE_PREVIEW?auth.token||'':''}catch{return ''}};
function unlock(){for(const el of locked)if(el?.isConnected)el.removeAttribute('inert');locked=[];if(overlay){overlay.remove();overlay=null}}
function login(){try{if(typeof selectEntryGate==='function'&&!new URLSearchParams(location.search).has('teacher')&&document.getElementById('authDialog')){selectEntryGate('supervision');const el=document.getElementById('loginRole');if(el){for(const o of el.options){o.hidden=o.value!=='supervisor';o.disabled=o.value!=='supervisor'}el.value='supervisor';el.hidden=true;if(typeof loginUi==='function')loginUi()}const title=document.getElementById('loginDialogTitle');if(title)title.textContent='دخول المشرف الرئيسي — وضع الصيانة';return}}catch{}location.href='https://afaqmaths.github.io/s/afaq-platform-v5/?maintenance_admin=1#home'}
function paint(){
 if(!status?.maintenance||token()&&managerToken===token()){unlock();return}
 if(!document.body)return;
 if(!overlay){overlay=document.createElement('section');overlay.id='afaq186-maintenance';overlay.dir='rtl';overlay.setAttribute('role','alert');overlay.innerHTML='<div class="afaq186-maint-card"><img src="/s/afaq-platform-v5/assets/afaq-math-mark.svg?v=153" alt="شعار أكاديمية آفاق"><p class="afaq186-academy">أكاديمية آفاق التعليمية الشاملة</p><h1>الموقع في وضع الصيانة</h1><p data-afaq186-message></p><div class="afaq186-maint-actions"><button type="button" data-afaq186-check>التحقق من إعادة الفتح</button><button type="button" data-afaq186-supervisor>دخول المشرف الرئيسي</button></div><small>شكرًا لتفهمكم . يمكن العودة عند انتهاء الصيانة .</small></div>';document.body.appendChild(overlay);overlay.querySelector('[data-afaq186-supervisor]').addEventListener('click',login);overlay.querySelector('[data-afaq186-check]').addEventListener('click',()=>void refresh(true));}
 overlay.querySelector('[data-afaq186-message]').textContent=status.message||'نعمل على تحديث الأكاديمية . يرجى العودة لاحقًا .';
 for(const node of document.body.children){if(node===overlay||node.tagName==='SCRIPT'||node.tagName==='STYLE'||node.id==='authDialog'||node.querySelector?.('#authDialog')||node.hasAttribute('inert'))continue;node.setAttribute('inert','');locked.push(node)}
 const d=document.getElementById('authDialog'),role=document.getElementById('loginRole');if(d?.open&&role&&role.value!=='supervisor')d.close();
}
async function refresh(force=false){if(busy)return;const t=token();busy=true;try{const headers={'Content-Type':'application/json'};if(t)headers.Authorization='Bearer '+t;const r=await fetch(api,{method:'POST',cache:'no-store',headers,body:JSON.stringify({action:'public_status'})});const x=await r.json();if(!r.ok||!x.ok||typeof x.maintenance!=='boolean')throw Error();status=x;managerToken=x.manager&&t===token()?t:'';lastToken=token();paint();}catch{paint()}finally{busy=false}}
function start(){void refresh();setInterval(()=>{if(!document.hidden){if(token()!==lastToken){managerToken='';paint()}void refresh()}},15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh()});document.addEventListener('click',e=>{if(status?.maintenance&&e.target.closest?.('#portalLogout')){managerToken='';setTimeout(()=>{paint();void refresh()},0)}});setInterval(()=>{if(status?.maintenance&&token()!==lastToken){lastToken=token();managerToken='';paint();void refresh()}},1000)}
window.AfaqMaintenance186={refresh,set(x){if(typeof x?.maintenance==='boolean'){status={maintenance:x.maintenance,message:x.message};managerToken=token();paint();void refresh()}}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
/* V187: load the independent logo preference on international and legacy academy pages
   which share this entry point but do not yet declare the logo script themselves. */
(function(){
 'use strict';
 const base=new URL('.',document.currentScript.src);
 function loadLogoPreference(){
  if(window.AfaqLogoV187||document.querySelector('script[src*="afaq-logo-switcher-v187.js"]'))return;
  if(!document.querySelector('img[src*="afaq-math-mark.svg"],link[rel~="icon"][href*="afaq-math-mark.svg"]'))return;
  const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('afaq-logo-switcher-v187.css?v=187',base).href;document.head.append(css);
  const script=document.createElement('script');script.src=new URL('afaq-logo-switcher-v187.js?v=187',base).href;document.body.append(script);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadLogoPreference,{once:true});else loadLogoPreference();
})();
