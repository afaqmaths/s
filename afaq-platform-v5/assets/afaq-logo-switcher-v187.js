/* V197 — ten permanent academy logos; the original source remains intact. */
(function(){
'use strict';
if(window.AfaqLogoV187)return;
const base=new URL('.',document.currentScript.src);
const api='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-logo-settings-v187';
const options=[
 {id:'original',label:'الشعار الأصلي',file:'afaq-math-mark.svg?v=153',type:'image/svg+xml'},
 {id:'current',label:'الخط المحسّن',file:'afaq-math-mark.svg.current.webp',type:'image/webp'},
 {id:'naskh',label:'الطابع النسخي',file:'afaq-math-mark.svg.naskh.webp',type:'image/webp'},
 {id:'kufi',label:'الطابع الكوفي الهندسي',file:'afaq-math-mark.svg.kufi.webp',type:'image/webp'},
 {id:'flag',label:'الإطار المفرد بألوان علم عُمان',file:'afaq-math-mark.svg.flag.webp',type:'image/webp'},
 {id:'diwani_first',label:'6 – الشمس والهلال: الخيار الأول',file:'afaq-math-mark.svg.diwani-first-v196.webp',type:'image/webp'},
 {id:'diwani',label:'7 – الشمس والهلال: الخيار الثاني',file:'afaq-math-mark.svg.diwani-v195.webp',type:'image/webp'},
 {id:'diwani_thuluth',label:'8 – الشمس والهلال: خط الثلث',file:'afaq-math-mark.svg.diwani-thuluth-v197.webp',type:'image/webp'},
 {id:'diwani_naskh',label:'9 – الشمس والهلال: خط النسخ',file:'afaq-math-mark.svg.diwani-naskh-v197.webp',type:'image/webp'},
 {id:'diwani_kufi',label:'10 – الشمس والهلال: الكوفي الهندسي',file:'afaq-math-mark.svg.diwani-kufi-v197.webp',type:'image/webp'}
];
const byId=new Map(options.map(o=>[o.id,{...o,url:new URL(o.file,base).href}]));
const selector='img[src*="afaq-math-mark.svg"]:not([data-afaq-logo-preview]),link[rel~="icon"][href*="afaq-math-mark.svg"]';
let selected='original',loaded=false,pending=false,sequence=0,dlg=null,sessionToken='',saving=false;
const originals=new WeakMap();
function mark(node){
 if(!(node instanceof Element)||!node.matches(selector))return;
 const attr=node.tagName==='LINK'?'href':'src';
 const v=node.getAttribute(attr)||'';
 if(!originals.has(node)){
  const url=new URL(v,document.baseURI);
  originals.set(node,{path: url.pathname.endsWith('/afaq-math-mark.svg')?v:byId.get('original').url,type:node.getAttribute('type')});
 }
 const orig=originals.get(node);
 const opt=byId.get(selected);
 const next=selected==='original'?orig.path:opt.url;
 const nextType=selected==='original'?orig.type:opt.type;
 if(v!==next)node.setAttribute(attr,next);
 if(attr==='href'){
  if(nextType&&node.getAttribute('type')!==nextType)node.setAttribute('type',nextType);
  if(!nextType&&node.hasAttribute('type'))node.removeAttribute('type');
 }
}
function scan(root){
 if(root instanceof Element)mark(root);
 if(root.querySelectorAll)root.querySelectorAll(selector).forEach(mark);
}
function apply(id){
 if(!byId.has(id))return;
 selected=id;loaded=true;scan(document);
}
const observer=new MutationObserver(records=>{
 if(!loaded||selected==='original')return;
 for(const r of records){
  if(r.type==='attributes')mark(r.target);
  else for(const n of r.addedNodes)scan(n);
 }
});
observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','href']});
const can=()=>typeof auth!=='undefined'&&!!auth.token&&auth.user?.role==='supervisor'&&!window.AFAQ_ROLE_PREVIEW;
async function fetchState(){
 if(saving||pending)return false;
 pending=true;const seq=++sequence;
 try{
  const r=await fetch(api,{cache:'no-store',signal:AbortSignal.timeout(10000)});
  const d=await r.json();
  if(!r.ok||!d.ok||!byId.has(d.choice))throw Error('unavailable');
  if(seq===sequence&&!saving){apply(d.choice);return true}
 }catch{}finally{pending=false}
 return false;
}
function dismiss(){
 if(!dlg||saving)return;
 const el=dlg;dlg=null;sessionToken='';el.close();el.remove();
}
function status(message,kind=''){
 if(!dlg)return;
 const e=dlg.querySelector('[data-v187-status]');e.textContent=message;e.dataset.kind=kind;
}
function renderSelected(){
 if(!dlg)return;
 for(const input of dlg.querySelectorAll('input[name="afaq-logo-v187"]')){
  input.checked=input.value===selected;
  const indicator=input.closest('label').querySelector('[data-v187-current]');
  indicator.textContent=input.value===selected?'الشعار المعتمد':'';
 }
}
async function open(){
 if(!can()||dlg)return;
 sessionToken=auth.token;
 dlg=document.createElement('dialog');dlg.className='afaq187-logo-dialog';dlg.dir='rtl';
 dlg.setAttribute('aria-label','اختيار شعار الأكاديمية');
 dlg.innerHTML='<form class="afaq187-logo-form"><header><h2>اختيار شعار الأكاديمية</h2><button type="button" aria-label="إغلاق" data-v187-close>×</button></header><p>اختر أحد الشعارات العشرة . سيظهر الشعار المعتمد لجميع المستخدمين ، وتبقى الخيارات الأخرى محفوظة .</p><div class="afaq187-logo-grid">'+options.map(o=>'<label class="afaq187-logo-card"><input type="radio" name="afaq-logo-v187" value="'+o.id+'"><img data-afaq-logo-preview src="'+byId.get(o.id).url+'" alt="'+o.label+'" width="160" height="160"><strong>'+o.label+'</strong><small data-v187-current></small></label>').join('')+'</div><p role="status" aria-live="polite" data-v187-status></p><footer><button type="submit" data-v187-save>اعتماد الشعار</button><button type="button" data-v187-close>إلغاء</button></footer></form>';
 document.body.append(dlg);
 renderSelected();
 const el=dlg,save=el.querySelector('[data-v187-save]');
 save.disabled=true;
 el.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 el.addEventListener('click',e=>{if(e.target.closest('[data-v187-close]'))dismiss()});
 el.querySelector('form').addEventListener('submit',async e=>{
  e.preventDefault();if(!can()||auth.token!==sessionToken||saving)return;
  const value=el.querySelector('input[name="afaq-logo-v187"]:checked')?.value;
  if(!byId.has(value))return;
  saving=true;++sequence;
  el.querySelectorAll('button,input').forEach(x=>x.disabled=true);
  status('جارٍ اعتماد الشعار …');
  try{
   const r=await fetch(api,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+sessionToken},body:JSON.stringify({choice:value}),signal:AbortSignal.timeout(15000)});
   const d=await r.json();
   if(!r.ok||!d.ok||!byId.has(d.choice))throw Error(d.error||'unavailable');
   apply(d.choice);renderSelected();status('تم اعتماد الشعار بنجاح . يمكنك تغييره في أي وقت .','success');
  }catch(error){status(error.message==='forbidden'?'انتهت صلاحية الجلسة . سجّل الدخول مجدداً .':'تعذر حفظ الاختيار . لم يتم تغيير الشعار محلياً .','error')}
  finally{saving=false;if(dlg===el)el.querySelectorAll('button,input').forEach(x=>x.disabled=false);if(!can()||auth.token!==sessionToken)dismiss()}
 });
 el.showModal();status('جارٍ التحقق من الشعار المعتمد …');
 // A concurrent initial refresh may already be running. Wait briefly rather than overwriting the saved preference.
 if(pending)for(let i=0;i<45&&pending;i++)await new Promise(r=>setTimeout(r,220));
 const ok=await fetchState();
 if(dlg!==el)return;
 if(!can()||auth.token!==sessionToken){dismiss();return}
 renderSelected();save.disabled=!ok&&!loaded;
 status(ok||loaded?'':'تعذر قراءة الشعار المعتمد . أغلق النافذة وأعد المحاولة .','error');
}
if(typeof staffPanel==='function'&&typeof render==='function'){
 const oldPanel=staffPanel;
 staffPanel=function(...args){
  const content=oldPanel.apply(this,args);
  return can()&&auth.section==='overview'?'<section class="afaq187-logo-launch" dir="rtl"><div><h2>هوية الأكاديمية والشعارات</h2><p>اختر الشعار المعتمد من بين الشعارات العشرة المحفوظة .</p></div><button type="button" data-v187-open>اختيار شعار الأكاديمية</button></section>'+content:content;
 };
 const previousRender=render;
 render=function(...args){if(dlg&&(!can()||auth.token!==sessionToken))dismiss();return previousRender.apply(this,args)};
 document.addEventListener('click',e=>{if(e.target.closest?.('[data-v187-open]')){e.preventDefault();void open()}});
 // The app may already have rendered an authenticated overview before this script loads.
 if(can()&&auth.section==='overview'&&!document.querySelector('[data-v187-open]'))try{render()}catch{}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void fetchState()});
setInterval(()=>{if(!document.hidden)void fetchState()},120000);
window.AfaqLogoV187={get choice(){return selected},refresh:fetchState};
void fetchState();
})();