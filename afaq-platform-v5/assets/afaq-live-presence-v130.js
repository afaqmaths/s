/* V130: live count & supervisor-only usage dashboard. All identity, timing and authorization are computed on the server. */
(function(){
'use strict';
const API='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-live-presence-v130';
const NUM=new Intl.NumberFormat('ar-OM');
const fmt=seconds=>{const n=Math.max(0,Math.floor(Number(seconds)||0)),h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;return (h?NUM.format(h)+' س ':'')+(m?NUM.format(m)+' د ':'')+(!h?NUM.format(s)+' ث':'');};
const time=v=>{if(!v)return '—';try{return new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(v));}catch{return '—'}};
const fullTime=v=>{if(!v)return '—';try{return new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(v));}catch{return '—'}};
const roles={guest:'زائر',student:'طالب',parent:'ولي أمر',teacher:'معلم',supervisor:'المشرف الرئيسي',supervisor_assistant:'المشرف المساعد',director:'مدير المدرسة',deputy:'مساعد المدير',it_viewer:'مشرف تقنية المعلومات',demo:'حساب تجريبي',jana:'مشارك'};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function getId(storage,key){try{const s=storage.getItem(key);if(uuid.test(s||''))return s;const v=crypto.randomUUID();storage.setItem(key,v);return v}catch{return crypto.randomUUID()}}
const safeStore=name=>{try{return window.AFAQ_STORAGE?.[name==='localStorage'?'local':'session']||window[name]}catch{return null}};
const browserId=getId(safeStore('localStorage'),'afaq_public_visitor_v6'),tabId=getId(safeStore('sessionStorage'),'afaq_live_tab_v130');
let failed=false,period='today',lastResult=null,lastSuccess=0,inFlight=false,lastPing=0,lastToken='',lastDetails=false,revision=0,mountScheduled=false,refreshPending=false;
const stored=k=>{try{return safeStore('sessionStorage')?.getItem(k)||''}catch{return ''}};
function authToken(){
 const page=typeof state!=='undefined'?state.page:'';
 const parent=typeof hub!=='undefined'?hub.parentToken:stored('afaq_parent_access_v6');
 if(page==='parent'&&parent)return parent;
 if(/jana-challenge\.html$/i.test(location.pathname)&&stored('afaq_jana_token_v6'))return stored('afaq_jana_token_v6');
 if(typeof auth!=='undefined'&&auth.token)return auth.token;
 if(new URLSearchParams(location.search).get('teacher')==='1'&&stored('afaq_teacher_v79_token'))return stored('afaq_teacher_v79_token');
 return stored('afaq_access_token_v2')||stored('afaq_teacher_v79_token')||parent||'';
}
function supervisorPage(){
 return typeof auth!=='undefined'&&typeof state!=='undefined'&&!!auth.token&&
 ['supervisor','supervisor_assistant'].includes(auth.user?.role)&&state.page==='dashboard'&&auth.section==='overview'&&
 !(typeof window.afaqTeacherNavigationView==='function'&&window.afaqTeacherNavigationView());
}
function badge(){
 let el=document.getElementById('afaq130-online-bar');const slot=document.getElementById('awPresenceSlot');if(el){if(slot&&el.parentElement!==slot)slot.append(el);return el;}
 el=document.createElement('div');el.id='afaq130-online-bar';el.className='afaq130-online-bar';el.dir='rtl';
 el.innerHTML='<span class="afaq130-badge"><span class="afaq130-dot" aria-hidden="true"></span><span>المتصلون حاليًا</span><strong id="afaq130-online-number" aria-live="polite">—</strong><small id="afaq130-online-status">جارٍ التحديث</small></span>';
 const utility=document.getElementById('awUtility');if(slot)slot.append(el);else if(utility)utility.after(el);else document.body.prepend(el);
 return el;
}
function put(el,value){if(el&&el.textContent!==String(value))el.textContent=String(value)}
function publicPaint(){
 const el=badge(),good=!!lastResult&&Date.now()-lastSuccess<100000;
 el.classList.toggle('afaq130-available',good);
 put(el.querySelector('#afaq130-online-number'),good?NUM.format(lastResult.total):'—');
 put(el.querySelector('#afaq130-online-status'),good?'مباشر':(lastSuccess||failed)?'تعذر التحديث':'جارٍ التحديث');
}
function makePanel(){
 const section=document.createElement('section');section.id='afaq130-presence-panel';section.className='afaq130-presence-panel';section.dir='rtl';
 section.innerHTML='<header class="afaq130-heading"><div><h2><span class="afaq130-dot"></span> المتصلون حاليًا ومدة استخدام الأكاديمية</h2><p>متابعة خاصة بالمشرفين • تحديث تلقائي كل ٣٠ ثانية تقريبًا</p></div><button type="button" class="afaq130-refresh" data-afaq130-refresh>تحديث الآن</button></header>'+
 '<div class="afaq130-metrics"><article><strong data-afaq130-total>—</strong><span>إجمالي المتصلين</span></article><article><strong data-afaq130-registered>—</strong><span>بحساب مسجّل</span></article><article><strong data-afaq130-guests>—</strong><span>زوار دون حساب</span></article></div>'+
 '<p data-afaq130-status class="afaq130-status" role="status">جارٍ التحقق من صلاحية الحساب وتحميل البيانات…</p>'+
 '<section><h3>قائمة المتصلين الآن</h3><div class="afaq130-table-wrap"><table><thead><tr><th>الاسم / معرّف الزائر</th><th>نوع الحساب</th><th>الصف / الشعبة</th><th>مدة الاتصال الحالي</th><th>مدة الاستخدام اليوم</th><th>آخر اتصال</th></tr></thead><tbody data-afaq130-roster></tbody></table></div></section>'+
 '<section class="afaq130-ranking"><div class="afaq130-ranking-head"><h3>ترتيب المستخدمين حسب مدة الاستخدام</h3><label>الفترة <select data-afaq130-period><option value="today">اليوم</option><option value="week">آخر ٧ أيام</option><option value="all">الإجمالي منذ تفعيل الميزة</option></select></label></div>'+
 '<div class="afaq130-table-wrap"><table><thead><tr><th>الترتيب</th><th>الاسم / معرّف الزائر</th><th>نوع الحساب</th><th>الصف / الشعبة</th><th>إجمالي مدة الاستخدام</th><th>آخر ظهور</th></tr></thead><tbody data-afaq130-ranking></tbody></table></div><p class="afaq130-note" data-afaq130-rank-note></p></section>'+
 '<p class="afaq130-note">المدة تقديرية من إشارات التواجد في الصفحات الظاهرة؛ يتوقف احتسابها عند مغادرة الأكاديمية أو إخفاء التبويب، ويختفي المتصل بعد نحو ١٠٠ ثانية دون إشارة. لا تُحتسب أكثر من مرة للحساب نفسه. تُسجّل أسماء الحسابات المعتمدة فقط، ويظهر للزائر غير المسجل رمز مجهول. الترتيب يبدأ من تاريخ تفعيل الخدمة ولا ينشر للعامة.</p>';
 section.querySelector('[data-afaq130-period]').value=period;
 section.querySelector('[data-afaq130-period]').addEventListener('change',ev=>{period=ev.target.value;section.dataset.rev='';put(section.querySelector('[data-afaq130-status]'),'جارٍ تحميل الفترة المحددة…');ping(true)});
 section.querySelector('[data-afaq130-refresh]').addEventListener('click',()=>ping(true));
 return section;
}
function mount(){
 mountScheduled=false;publicPaint();
 let panel=document.getElementById('afaq130-presence-panel');
 if(!supervisorPage()){if(panel)panel.remove();return;}
 const home=document.querySelector('#app .as71-dashboard,#app .hub-staff-home');
 if(!home)return;
 if(!panel||!home.contains(panel)){
  if(panel)panel.remove();
  panel=makePanel();const h=home.querySelector('.dashboard-banner,.ss-banner');
  if(h&&h.parentElement===home)h.after(panel);else home.prepend(panel);
 }
 if(panel.dataset.rev===String(revision))return;
 panel.dataset.rev=String(revision);paintPanel(panel);
}
function td(text,cls){const d=document.createElement('td');d.textContent=text||'—';if(cls)d.className=cls;return d}
function rows(tbody,items,ranking){
 const frag=document.createDocumentFragment();
 if(!items.length){const tr=document.createElement('tr'),d=td(ranking?'لا توجد مدة مسجلة لهذه الفترة بعد.':'لا يوجد متصلون في هذه اللحظة.');d.colSpan=6;d.className='afaq130-empty';tr.append(d);frag.append(tr)}
 for(const row of items){
  const tr=document.createElement('tr');
  if(ranking)tr.append(td(NUM.format(row.rank),'afaq130-order'));
  tr.append(td(row.display_name,'afaq130-name'),td(roles[row.role]||row.role),td(row.class_name||'—'));
  if(ranking)tr.append(td(fmt(row.seconds),'afaq130-duration'),td(fullTime(row.last_seen)));
  else tr.append(td(fmt(row.session_seconds),'afaq130-duration'),td(fmt(row.today_seconds),'afaq130-duration'),td(time(row.last_seen)));
  frag.append(tr);
 }
 tbody.replaceChildren(frag);
}
function paintPanel(panel){
 const d=lastResult;
 if(!d||!d.can_view_details||!Array.isArray(d.roster)||!supervisorPage()){
  ['total','registered','guests'].forEach(k=>put(panel.querySelector('[data-afaq130-'+k+']'),'—'));
  put(panel.querySelector('[data-afaq130-status]'),d&&!d.can_view_details?'تعذر التحقق من صلاحية عرض الأسماء.':'جارٍ تحميل البيانات…');
  panel.querySelector('[data-afaq130-roster]').replaceChildren();panel.querySelector('[data-afaq130-ranking]').replaceChildren();return;
 }
 for(const k of ['total','registered','guests'])put(panel.querySelector('[data-afaq130-'+k+']'),NUM.format(d[k]));
 put(panel.querySelector('[data-afaq130-status]'),'آخر تحديث '+time(d.server_time)+(Date.now()-lastSuccess>100000?' • البيانات قديمة':' • متصل بالخادم'));
 rows(panel.querySelector('[data-afaq130-roster]'),d.roster,false);
 if(d.period===period){
  rows(panel.querySelector('[data-afaq130-ranking]'),d.ranking||[],true);
  put(panel.querySelector('[data-afaq130-rank-note]'),'عدد المستخدمين المسجلين في هذه الفترة: '+NUM.format(d.rank_count||0)+(d.rank_count>500?' • تظهر أول ٥٠٠ نتيجة.':''));
 }else{panel.querySelector('[data-afaq130-ranking]').replaceChildren();put(panel.querySelector('[data-afaq130-rank-note]'),'جارٍ تحميل الفترة المحددة…')}
}
function scheduleMount(){if(!mountScheduled){mountScheduled=true;requestAnimationFrame(mount)}}
async function ping(force=false){
 if(document.visibilityState==='hidden')return;
 if(inFlight){if(force)refreshPending=true;return}
 const token=authToken(),details=supervisorPage(),askedPeriod=period;
 if(token!==lastToken||details!==lastDetails){lastResult=null;revision++;lastToken=token;lastDetails=details;scheduleMount()}
 if(!force&&Date.now()-lastPing<26000)return;
 lastPing=Date.now();inFlight=true;
 try{
  const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({browser_id:browserId,tab_id:tabId,details,period:askedPeriod}),cache:'no-store',signal:AbortSignal.timeout(10000)});
  const d=await r.json();if(!r.ok||!d.ok)throw Error('presence_unavailable');
  if(token!==authToken()||details!==supervisorPage())return;
  failed=false;lastResult=d;lastSuccess=Date.now();revision++;scheduleMount();
 }catch{failed=true;revision++;scheduleMount();const p=document.querySelector('#afaq130-presence-panel [data-afaq130-status]');if(p)put(p,'تعذر التحديث الآن؛ ستتم إعادة المحاولة تلقائيًا.')}
 finally{inFlight=false;if(refreshPending){refreshPending=false;ping(true)}}
}
function watch(){
 if(document.visibilityState==='hidden')return;
 if(authToken()!==lastToken||supervisorPage()!==lastDetails){lastResult=null;revision++;scheduleMount();ping(true)}else{ping();scheduleMount()}
}
function start(){
 badge();scheduleMount();ping(true);
 setInterval(watch,2500);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){lastPing=0;ping(true)}});
 const app=document.querySelector('#app');if(app)new MutationObserver(()=>scheduleMount()).observe(app,{childList:true,subtree:true});
}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
