/* V179: preliminary grade-100 honor announcement. No ordinary result gate is modified. */
(function(){
'use strict';
const endpoint='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-top20-results-v179';
const key='afaq_top20_pending_v179';
const nf=new Intl.NumberFormat('ar-OM',{maximumFractionDigits:2});
const num=v=>nf.format(v);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let dlg=null,sequence=0,identity='',currentData=null,certificateIndex=null,publication=null,busy=false,loading=false;
const levels={'أ':'لؤلؤي','ب':'أزرق','ج':'أخضر','د':'ذهبي','هـ':'وردي'};
const prevHome=hubHome;
hubHome=function(...args){
 const original=prevHome.apply(this,args),m=document.createElement('div');m.innerHTML=original;
 const section=m.querySelector('#afaq117-results'),grid=section?.querySelector('.afaq117-result-grid');
 if(!section||!grid||section.querySelector('[data-top20-open]'))return original;
 const header=section.querySelector('h2');
 const html='<h2 class="at179-heading"><button type="button" class="at179-banner" data-top20-open aria-haspopup="dialog"><span class="at179-ornament" aria-hidden="true">✦</span><span><strong>إعلان النتائج الأولية</strong><span class="at179-subtitle">العشرون الأوائل في الرياضيات — من ١٠٠</span><small data-top20-state>'+bannerStatus()+'</small></span><span class="at179-ornament" aria-hidden="true">✦</span></button></h2>';
 if(header)header.outerHTML=html;else grid.insertAdjacentHTML('beforebegin',html);
 return m.innerHTML;
};
function bannerStatus(){return publication===true?'اطّلع على لوحة التفوق وشهادات التقدير':publication===false?'الإعلان غير متاح حاليًا للطلاب':'النتائج الأولية • الفصل الدراسي الأول'}
function updateBanner(){document.querySelectorAll('[data-top20-state]').forEach(n=>n.textContent=bannerStatus())}
function authNow(){
 const parent=typeof hub!=='undefined'&&hub.parentToken?String(hub.parentToken):'';
 const role=typeof auth!=='undefined'&&auth.user?.role?String(auth.user.role):'';
 const token=typeof auth!=='undefined'&&auth.token?String(auth.token):'';
 if(parent&&(state.page==='parent'||!token))return {token:parent,role:'parent'};
 return token?{token,role}:null;
}
const idOf=a=>a?a.role+':'+a.token:'';
async function call(action,token='',params={}){
 const res=await fetch(endpoint,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({action,...params})});
 const data=await res.json();
 if(!res.ok||!data.ok)throw Object.assign(Error(data.error||'request_failed'),{status:res.status});
 return data;
}
async function status(){try{const d=await call('status');publication=d.enabled===true;updateBanner()}catch{}}
function close(){sequence++;identity='';currentData=null;certificateIndex=null;busy=false;loading=false;if(dlg){const old=dlg;dlg=null;if(old.open)old.close();old.remove()}}
function shell(){
 close();dlg=document.createElement('dialog');dlg.dir='rtl';dlg.className='at179-dialog';dlg.setAttribute('aria-labelledby','at179-title');
 dlg.innerHTML='<header><div><h2 id="at179-title">لوحة التفوق الدراسي</h2><p>النتائج الأولية من ١٠٠ • رياضيات الصف السادس • الفصل الدراسي الأول</p></div><button type="button" class="at179-close" data-top20-close aria-label="إغلاق">×</button></header><main aria-live="polite"></main>';
 document.body.appendChild(dlg);dlg.addEventListener('cancel',e=>{e.preventDefault();close()});dlg.showModal();return dlg;
}
function main(html){if(dlg)dlg.querySelector('main').innerHTML=html}
function login(){
 main('<div class="at179-empty"><strong>إعلان العشرين الأوائل</strong><p>'+(publication===false?'لم يُتح الإعلان للطلاب حاليًا .':'سجّل الدخول للاطلاع على نتائج التفوق الأولية وشهادات التقدير .')+'</p><div class="at179-login"><button type="button" data-top20-login="student">دخول الطالب</button><button type="button" data-top20-login="parent">دخول ولي الأمر</button><button type="button" data-top20-login="teacher">دخول المعلم</button><button type="button" data-top20-login="supervision">دخول المشرف</button><button type="button" data-top20-login="management">دخول مدير المدرسة</button></div></div>');
}
function same(a,b){return a&&b&&JSON.stringify(a)===JSON.stringify(b)}
function listView(){
 if(!currentData)return;
 const d=currentData,rows=Array.isArray(d.rows)?d.rows:[];
 const manage=d.can_manage&&!window.AFAQ_ROLE_PREVIEW;
 const statusText=d.enabled?'الإعلان الأولي متاح لحسابات الطلاب المصرّح لها .':'الإعلان مخفي عن الطلاب — معاينة للجهات المخوّلة .';
 const control=manage?'<div class="at179-controls"><span>'+statusText+'</span><button type="button" data-top20-toggle="'+(!d.enabled)+'">'+(d.enabled?'إخفاء الإعلان عن الطلاب':'إظهار الإعلان للطلاب')+'</button></div>':'';
 const joint=rows.length>20?'<p class="at179-note">شمل الإعلان الطالبين المتعادلين في المركز العشرين ؛ ترتيب الدرجات المتساوية مشترك .</p>':'';
 const list=rows.length?'<div class="at179-list" role="list">'+rows.map((r,i)=>'<article class="at179-row" role="listitem"><div class="at179-rank" aria-label="المركز '+num(r.rank)+'"><span>✦</span>'+num(r.rank)+'</div><div class="at179-name">'+esc(r.name)+'</div><strong class="at179-score" dir="rtl">'+num(r.total)+' / ١٠٠</strong><span class="at179-level" title="المستوى '+esc(levels[r.level]||r.level)+'"><span>✧</span> '+esc(r.level)+'</span>'+(r.can_certificate?'<button type="button" class="at179-certificate" data-top20-cert="'+i+'">شهادة التقدير</button>':'')+'</article>').join('')+'</div>':('<p class="at179-empty">'+(!d.enabled?'الإعلان غير متاح حاليًا للطلاب .':d.personal_only?'لا توجد شهادة ضمن هذه القائمة المرتبطة بحساب ولي الأمر .':'لا توجد نتائج متاحة لحسابك في هذا الإعلان .')+'</p>');
 main(control+'<div class="at179-intro"><strong>'+(d.personal_only?'نتيجة التفوق المرتبطة بحسابك':'العشرون الأوائل في التحصيل الدراسي')+'</strong><span>نتائج أولية — لا تُعد شهادة درجات نهائية .</span></div>'+joint+list);
}
function certPayload(r){
 const master=window.AfaqCertificate;
 return {...master.defaults(),name:r.name,section:'الصف السادس',activity:'التفوق الدراسي في مادة الرياضيات',reason:'المركز '+num(r.rank)+' في نتائج الفصل الدراسي الأول — '+num(r.total)+' من ١٠٠ .\nتقديرًا لتفوقه الدراسي وجهوده المتميزة ، مع أطيب الأمنيات بدوام النجاح .\nشهادة تقدير مستندة إلى النتائج الأولية ، وليست شهادة درجات نهائية .',year:'2026 / 2027',date:'٢٨ ديسمبر ٢٠٢٦',theme:'gold',orientation:'landscape'};
}
function showCertificate(i){
 const r=currentData?.rows?.[i],master=window.AfaqCertificate;
 if(!r?.can_certificate||!master?.preview)return;
 certificateIndex=i;
 const payload=certPayload(r);
 main('<div class="at179-cert-actions"><button type="button" data-top20-back>العودة إلى الأوائل</button><button type="button" data-top20-print>طباعة / حفظ PDF</button></div><p class="at179-note">شهادة تقدير وفق النموذج العُماني المعتمد في آفاق — مبنية على النتائج الأولية .</p><div class="at179-cert-preview">'+master.preview(payload)+'</div>');
}
async function load(force=false){
 if(!dlg?.open||loading)return;
 const a=authNow();
 if(!a){if(identity){close();return}login();return}
 const id=idOf(a);
 if(identity&&id!==identity){close();return}
 identity=id;loading=true;
 const seq=sequence;
 if(force||!currentData)main('<p class="at179-empty" role="status">جارٍ تحميل إعلان التفوق …</p>');
 try{
  const d=await call('list',a.token);
  if(!dlg?.open||seq!==sequence||idOf(authNow())!==id)return;
  publication=d.enabled===true;updateBanner();
  if(!force&&same(currentData,d))return;
  currentData=d;certificateIndex=null;listView();
 }catch(e){
  if(dlg?.open&&seq===sequence&&idOf(authNow())===id){currentData=null;certificateIndex=null;main('<p class="at179-empty">'+(e.status===401||e.status===403?'لا يملك هذا الحساب صلاحية الاطلاع على الإعلان .':'تعذّر تحميل الإعلان .')+'</p><button type="button" data-top20-retry>إعادة المحاولة</button>')}
 }finally{if(seq===sequence)loading=false}
}
function open(){shell();const a=authNow();if(a){identity=idOf(a);void load(true)}else login()}
function remember(gate){try{window.AFAQ_STORAGE.session.setItem(key,JSON.stringify({gate,at:Date.now()}))}catch{}}
function pending(){
 let p;try{p=JSON.parse(window.AFAQ_STORAGE.session.getItem(key)||'null')}catch{return}
 if(!p)return;const forget=()=>{try{window.AFAQ_STORAGE.session.removeItem(key)}catch{}};
 if(Date.now()-p.at>600000){forget();return}
 const a=authNow();if(!a)return;
 const valid=p.gate==='parent'?state.page==='parent'&&a.role==='parent':state.page==='dashboard'&&(p.gate==='student'?a.role==='student':p.gate==='teacher'?a.role==='teacher':p.gate==='management'?['director','deputy'].includes(a.role):['supervisor','supervisor_assistant'].includes(a.role));
 if(valid){forget();open()}
}
const prevRender=render;
render=function(...args){const result=prevRender.apply(this,args);if(dlg?.open&&identity&&idOf(authNow())!==identity)close();updateBanner();pending();return result};
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-top20-open],[data-top20-close],[data-top20-login],[data-top20-cert],[data-top20-back],[data-top20-print],[data-top20-toggle],[data-top20-retry]');if(!b)return;
 if(b.hasAttribute('data-top20-open')){open();return}
 if(b.hasAttribute('data-top20-close')){close();return}
 if(b.dataset.top20Login){const gate=b.dataset.top20Login;close();remember(gate);if(gate==='parent'){route('parent');pending()}else selectEntryGate(gate);return}
 if(!dlg?.open)return;
 if(b.hasAttribute('data-top20-retry')){void load(true);return}
 if(identity!==idOf(authNow())){close();return}
 if(b.hasAttribute('data-top20-cert')){showCertificate(Number(b.dataset.top20Cert));return}
 if(b.hasAttribute('data-top20-back')){certificateIndex=null;listView();return}
 if(b.hasAttribute('data-top20-print')){
  const r=currentData?.rows?.[certificateIndex];if(r?.can_certificate)window.AfaqCertificate.print(certPayload(r));return
 }
 if(b.hasAttribute('data-top20-toggle')){
  if(busy||!currentData?.can_manage||window.AFAQ_ROLE_PREVIEW)return;
  const next=b.dataset.top20Toggle==='true',a=authNow(),seq=sequence;
  if(!window.confirm(next?'إتاحة إعلان الأوائل الأولي من ١٠٠ للطلاب؟':'إخفاء إعلان الأوائل الأولي عن الطلاب؟'))return;
  busy=true;b.disabled=true;
  try{const d=await call('set_visibility',a.token,{enabled:next});if(seq===sequence&&dlg){publication=d.enabled;updateBanner();currentData=null;void load(true)}}catch{if(seq===sequence&&dlg)alert('تعذّر تغيير ظهور الإعلان .')}finally{if(seq===sequence){busy=false;b.disabled=false}}
 }
});
setInterval(()=>{void status();if(dlg?.open){if(identity&&idOf(authNow())!==identity)close();else if(identity&&!busy)void load()}},15000);
window.addEventListener('focus',()=>{void status();if(dlg?.open&&identity&&!busy)void load()});
void status();if(state.page==='home')render();else pending();
})();