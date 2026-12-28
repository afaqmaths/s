/* V164: account directory, role-aware access and approved Noor integration adapter. */
(function(){
'use strict';
if(typeof auth==='undefined'||typeof staffPanel!=='function'||typeof render!=='function')return;
const endpoint='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-professional-tools';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roles={supervisor:'المشرف الرئيسي',supervisor_assistant:'المشرف المساعد',director:'مدير المدرسة',deputy:'مساعد المدير',teacher:'معلم',it_viewer:'مشرف تقنية المعلومات',demo:'حساب تدريبي',student:'طالب'};
const labels={preparations:'التحاضير',units:'الوحدات',pdf_pages:'صفحات التحضير',tasks:'المهام الإلكترونية',task_questions:'أسئلة المهام',attachments:'المرفقات',videos:'الفيديوهات',exams:'الاختبارات',class_activities:'الأنشطة الصفية',game_references:'مراجع الألعاب',embedded_image_references:'مراجع الصور',lesson_link_references:'مراجع الروابط',virtual_lessons:'الحصص الافتراضية المجدولة',virtual_lessons_scheduled_minutes:'المدة المجدولة بالدقائق',virtual_lessons_recordings_available:'التسجيلات المتاحة'};
const fmt=v=>{try{return new Intl.DateTimeFormat('ar-OM',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Muscat'}).format(new Date(v))}catch{return '—'}};
const role=()=>auth.user?.role||'';
const canDirectory=()=>!!auth.token&&['supervisor','supervisor_assistant','teacher'].includes(role());
const canNoor=()=>!!auth.token&&['supervisor','teacher','director'].includes(role());
const isPrimary=()=>role()==='supervisor'&&!window.afaqTeacherNavigationView?.();
const ready=()=>state.page==='dashboard'&&auth.section==='overview';
let token='',dirData=null,dirBusy=false,dirError='',term='1',noorStatus=null,noorData=null,noorBusy=false,noorError='',dirOpen=false,noorOpen=false,filter={q:'',role:'all'},generation=0;
function reset(){
 token=auth.token||'';dirData=null;dirBusy=false;dirError='';term='1';noorStatus=null;noorData=null;noorBusy=false;noorError='';dirOpen=false;noorOpen=false;filter={q:'',role:'all'};generation++;
 if(role()==='teacher'&&new URLSearchParams(location.search).get('accounts')==='1')dirOpen=true;
}
function context(){if(token!==(auth.token||''))reset()}
async function call(action,extra={}){
 const t=auth.token;
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},body:JSON.stringify({action,...extra}),cache:'no-store'});
 const x=await response.json();if(!response.ok||!x.ok)throw Error(x.error||'service_unavailable');return x;
}
const normalize=x=>String(x??'').toLowerCase().replace(/[٠-٩۰-۹]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.includes(d)?'٠١٢٣٤٥٦٧٨٩'.indexOf(d):'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).trim();
function mainCard(){
 if(!canDirectory())return '';context();
 if(isPrimary())return '<section class="at164-panel at164-main" dir="rtl"><div><h2>مركز إدارة الحسابات والأرقام السرية</h2><p>كشف مركزي لجميع الحسابات والأدوار ، تحديث مباشر ، وإعادة تعيين الرمز بإجراءات المصادقة المعتمدة .</p></div><div class="at164-actions"><button class="at164-mainbtn" type="button" data-tab="account_inventory">فتح الكشف الشامل للحسابات</button><button type="button" data-tab="security">إعادة تعيين الأرقام السرية</button><button type="button" data-tab="student_security">حسابات الطلاب</button></div><p class="at164-note">لا تُسترجع الرموز الحالية من قاعدة البيانات ؛ تختار رمزًا جديدًا عند الحاجة ، وتسلّمه لصاحب الحساب عبر قناة خاصة .</p></section>';
 if(role()==='supervisor')return '';
 const scope=role()==='teacher'?'الحسابات العامة وحسابات الطلبة في الشعب المسندة إليك':'دليل الحسابات العامة والطلبة المفعّلين في المدرسة';
 return '<details class="at164-panel at164-directory" dir="rtl"'+(dirOpen?' open':'')+' data-at164-directory><summary><span><strong>دليل أسماء المستخدمين وحالة الدخول</strong><small>'+scope+' — اطلاع فقط</small></span><b class="at164-badge">محدّث من الخادم</b></summary><p class="at164-note">يعرض الدليل اسم المستخدم وحالة حسابه بحسب الصلاحية . لا يعرض كلمات المرور ، ولا يمنح صلاحية تعديل حسابات المشرف أو إدارة المدرسة . إعادة التعيين من حساب المشرف الرئيسي .</p><div class="at164-actions"><button type="button" class="at164-mainbtn" data-at164-dir-refresh>تحديث أسماء المستخدمين</button></div><div data-at164-dir-content aria-live="polite">'+directoryContent()+'</div></details>';
}
function directoryContent(){
 if(!dirData)return '<p class="at164-note" role="status">'+esc(dirBusy?'جارٍ التحقق من الصلاحية وتحميل الدليل…':dirError||'افتح الدليل لتحميل الحسابات من السجلات الأصلية.')+'</p>';
 const rows=Array.isArray(dirData.rows)?dirData.rows:[],unique=[...new Set(rows.map(r=>r.role))];
 const options='<option value="all">جميع الفئات</option>'+unique.map(r=>'<option value="'+esc(r)+'"'+(r===filter.role?' selected':'')+'>'+esc(roles[r]||r)+'</option>').join('');
 return '<div class="at164-stats"><div><strong>'+rows.length+'</strong><span>الحسابات في نطاق الاطلاع</span></div><div><strong>'+rows.filter(r=>r.role==='student').length+'</strong><span>الطلاب المفعّلون</span></div><div><strong>'+esc(fmt(dirData.as_of))+'</strong><span>آخر تحديث</span></div></div>'+
 '<div class="at164-filters"><label>البحث بالاسم أو اسم المستخدم<input type="search" data-at164-q value="'+esc(filter.q)+'" placeholder="اسم المستخدم أو الطالب"></label><label>الفئة<select data-at164-role>'+options+'</select></label></div><div data-at164-rows>'+directoryRows(rows)+'</div>'+(dirError?'<p class="at164-note">'+esc(dirError)+'</p>':'');
}
function directoryRows(rows){
 const matches=rows.filter(r=>(filter.role==='all'||r.role===filter.role)&&(!filter.q||normalize([r.name,r.username,r.class_name,r.serial_no,roles[r.role]].join(' ')).includes(normalize(filter.q))));
 return '<p class="at164-note">عرض '+matches.length+' من '+rows.length+' حسابًا</p><div class="at164-scroll"><table><thead><tr><th>صاحب الحساب</th><th>اسم المستخدم</th><th>الفئة / الشعبة</th><th>الحالة</th><th>حالة الرقم السري</th></tr></thead><tbody>'+matches.map(r=>'<tr><td>'+esc(r.name||'—')+'</td><td dir="ltr">'+esc(r.username||'—')+(r.username&&r.username!=='دخول مباشر'?'<button type="button" class="at164-copy" data-at164-copy="'+esc(r.username)+'" aria-label="نسخ اسم المستخدم">نسخ</button>':'')+'</td><td>'+esc(roles[r.role]||r.role)+(r.class_name?'<small>'+esc(r.class_name)+'</small>':'')+'</td><td>'+esc(r.active===true?'مفعّل':r.active===false?'غير مفعّل':'حسب صلاحية الإدارة')+'</td><td>'+esc(r.state||'لا يُعرض')+'</td></tr>').join('')+'</tbody></table></div>'+(matches.length?'':'<p>لا توجد حسابات مطابقة للبحث .</p>');
}
function repaintDirectory(){const host=document.querySelector('[data-at164-dir-content]');if(host&&canDirectory()&&token===auth.token)host.innerHTML=directoryContent()}
async function getDirectory(){
 context();if(!canDirectory()||!['teacher','supervisor_assistant'].includes(role())||dirBusy||!document.querySelector('[data-at164-directory]')?.open)return;
 const my=generation,t=auth.token;dirBusy=true;dirError='';if(!dirData)repaintDirectory();
 try{const x=await call('directory');if(t!==auth.token||my!==generation)return;dirData=x;dirError=''}
 catch{if(t===auth.token&&my===generation)dirError='تعذّر جلب الدليل. تحقق من تسجيل الدخول وأعد المحاولة .'}
 finally{if(t===auth.token&&my===generation){dirBusy=false;repaintDirectory()}}
}
function noorMarkup(){
 if(!canNoor())return '';context();if(!noorStatus&&!noorBusy&&!noorError)Promise.resolve().then(()=>{if(!noorStatus&&!noorBusy&&canNoor()&&document.querySelector('[data-at164-noor]'))void syncNoor(false)});
 const status=noorData?'تم استلام مؤشرات حية موثقة':noorStatus?.configured?'واجهة الربط مُعَدّة للتحقق':noorStatus?'يتطلب تكاملًا رسميًا معتمدًا':'لم يُتحقق من الاتصال';
 return '<section class="at164-panel at164-noor" dir="rtl" data-at164-noor><div class="at164-noor-head"><div><h2>المزامنة المباشرة مع منصة نور</h2><p>جلب المؤشرات المهنية المجمعة من واجهة نور المعتمدة ، دون إرسال كلمة مرور المعلم أو بيانات الطلاب .</p></div><b class="at164-badge'+(noorData?' at164-good':'')+'">'+esc(status)+'</b></div><div class="at164-actions"><label>الفصل <select data-at164-term><option value="1"'+(term==='1'?' selected':'')+'>الأول — 2026/2027</option><option value="2"'+(term==='2'?' selected':'')+'>الثاني — 2026/2027</option></select></label><button type="button" data-at164-noor-status>التحقق من حالة الربط</button><button type="button" class="at164-mainbtn" data-at164-noor-read'+(noorBusy?' disabled':'')+'>مزامنة مباشرة الآن</button><a href="https://lms.moe.gov.om/teacher/vcrs" target="_blank" rel="noopener noreferrer">فتح نور الرسمية</a></div><div data-at164-noor-content aria-live="polite">'+noorContent()+'</div></section>';
}
function noorContent(){
 if(noorBusy)return '<p class="at164-note">جارٍ التحقق من واجهة الربط وجلب المؤشرات…</p>';
 if(noorError)return '<p class="at164-warning">'+esc(noorError)+'</p>';
 if(noorData){
  return '<p class="at164-good">نتيجة استعلام مباشر تم التحقق منها — وقت إصدار المصدر '+esc(fmt(noorData.extracted))+' . لا تستبدل بيانات الأرشيف السابق .</p><div class="at164-noor-metrics">'+Object.entries(noorData.counts).map(([k,v])=>'<div><strong>'+esc(v)+'</strong><span>'+esc(labels[k]||k)+'</span></div>').join('')+'</div>';
 }
 if(noorStatus&&!noorStatus.configured)return '<p class="at164-warning">لم تُهيّأ الجهة الرسمية واجهة القراءة المعتمدة وبيانات تفويض الخدمة في الخادم بعد . لا توجد مزامنة حية حاليًا ؛ يبقى أرشيف 26 ديسمبر 2026 مستقلًا ومتاحًا وفق الفترة .</p>';
 if(noorStatus?.configured)return '<p class="at164-note">تم العثور على إعدادات الربط في الخادم . اضغط «مزامنة مباشرة الآن» للتحقق من الاتصال واستلام المؤشرات .</p>';
 return '<p class="at164-note">اضغط التحقق من حالة الربط لمعرفة جاهزية المصدر الرسمي .</p>';
}
function repaintNoor(){
 if(!canNoor()||token!==auth.token)return;
 document.querySelectorAll('[data-at164-noor]').forEach(panel=>{
  const content=panel.querySelector('[data-at164-noor-content]');if(content)content.innerHTML=noorContent();
  const badge=panel.querySelector('.at164-badge');if(badge){badge.textContent=noorData?'تم استلام مؤشرات حية موثقة':noorStatus?.configured?'واجهة الربط مُعَدّة للتحقق':noorStatus?'يتطلب تكاملًا رسميًا معتمدًا':'لم يُتحقق من الاتصال';badge.classList.toggle('at164-good',!!noorData);}
  panel.querySelector('[data-at164-noor-read]').disabled=noorBusy;
  panel.querySelector('[data-at164-noor-status]').disabled=noorBusy;
  panel.querySelector('[data-at164-term]').value=term;
 });
}
async function syncNoor(read){
 context();if(!canNoor()||noorBusy)return;
 const t=auth.token,my=generation,wanted=term;noorBusy=true;noorError='';if(read)noorData=null;repaintNoor();
 try{
  const x=await call(read?'noor_read':'noor_status',read?{academic_year:'2026/2027',semester:Number(wanted)}:{});
  if(t!==auth.token||my!==generation)return;
  noorStatus=x;if(x.connected&&x.snapshot&&x.snapshot.year==='2026/2027'&&String(x.snapshot.semester)===wanted&&x.snapshot.counts)noorData=x.snapshot;
 }catch(e){
  if(t===auth.token&&my===generation)noorError=({noor_connection_failed:'فشل الاتصال بواجهة نور المعتمدة ؛ لم يتغير الأرشيف السابق .',noor_report_invalid:'استجابة المصدر لا تطابق مواصفات المؤشرات المجمعة المعتمدة ؛ لم تُعرض أو تُحفظ أي بيانات .',forbidden:'غير مخوّل أو انتهت الجلسة .'})[e.message]||'تعذّر التحقق من الربط .';
 }finally{if(t===auth.token&&my===generation){noorBusy=false;repaintNoor()}}
}
window.AfaqTools164=Object.freeze({noorMarkup, getNoorSnapshot:(year,wanted)=>{context();return canNoor()&&noorData?.year===year&&(wanted==='all'||String(noorData.semester)===String(wanted))?noorData:null;}});
const originalPanel=staffPanel;
staffPanel=function(...args){
 context();const body=originalPanel.apply(this,args);
 if(!ready())return body;
 const card=mainCard(),noor=canNoor()&&(role()==='director'||isPrimary())?noorMarkup():'';
 return card+noor+body;
};
const oldRender=render;
render=function(...args){context();const result=oldRender.apply(this,args);if(ready()&&dirOpen&&!dirData&&!dirBusy&&!dirError)Promise.resolve().then(getDirectory);return result;};
document.addEventListener('toggle',ev=>{
 const d=ev.target;if(!d.matches?.('[data-at164-directory]'))return;
 dirOpen=d.open;if(dirOpen&&!dirBusy)void getDirectory();
},true);
document.addEventListener('change',ev=>{
 const e=ev.target;
 if(e.id==='targetRole'){const d=document.getElementById('at164-newpin');if(d){d.hidden=true;d.textContent=''}const a=document.getElementById('newPin'),c=document.getElementById('confirmPin');if(a)a.value='';if(c)c.value='';}
 if(e.matches?.('[data-at164-role]')){filter.role=e.value;const host=document.querySelector('[data-at164-rows]');if(host&&dirData&&token===auth.token)host.innerHTML=directoryRows(dirData.rows||[])}
 if(e.matches?.('[data-at164-term]')&&canNoor()){term=['1','2'].includes(e.value)?e.value:'1';noorData=null;noorError='';generation++;noorBusy=false;dirBusy=false;repaintNoor()}
});
document.addEventListener('input',ev=>{const e=ev.target;if(e.id==='newPin'||e.id==='confirmPin'){const d=document.getElementById('at164-newpin');if(d){d.hidden=true;d.textContent=''}}if(!e.matches?.('[data-at164-q]')||!dirData||token!==auth.token)return;filter.q=e.value.slice(0,180);const host=document.querySelector('[data-at164-rows]');if(host)host.innerHTML=directoryRows(dirData.rows||[])});
document.addEventListener('click',async ev=>{
 const b=ev.target.closest?.('[data-at164-dir-refresh],[data-at164-noor-status],[data-at164-noor-read],[data-at164-copy],[data-at164-pin-generate]');
 if(!b||!auth.token)return;
 if(b.hasAttribute('data-at164-dir-refresh'))void getDirectory();
 else if(b.hasAttribute('data-at164-noor-status'))void syncNoor(false);
 else if(b.hasAttribute('data-at164-noor-read'))void syncNoor(true);
 else if(b.hasAttribute('data-at164-copy')&&dirData&&canDirectory()&&token===auth.token&&dirData.rows.some(r=>r.username===b.dataset.at164Copy)){
  try{await navigator.clipboard.writeText(b.dataset.at164Copy);b.textContent='تم النسخ';setTimeout(()=>{if(b.isConnected)b.textContent='نسخ'},1200)}catch{b.textContent='حدد الاسم وانسخه'}
 }else if(b.hasAttribute('data-at164-pin-generate')&&isPrimary()&&auth.section==='security'){
  const target=document.getElementById('targetRole')?.value;
  const a=document.getElementById('newPin'),c=document.getElementById('confirmPin'),display=document.getElementById('at164-newpin');
  if(!target||!a||!c||!display)return;
  const len=target==='student'?4:target==='supervisor'?8:10;
  const digits=[];while(digits.length<len){const val=crypto.getRandomValues(new Uint8Array(1))[0];if(val<250)digits.push(val%10)}
  const pin=digits.join('');a.value=pin;c.value=pin;display.textContent='الرمز الجديد المقترح — لم يتم حفظه بعد : '+pin+' . أكّد المصادقة واحفظه إذا أردت اعتماده .';display.hidden=false;
 }
});
if(typeof securityAdmin==='function'){
 const originalSecurity=securityAdmin;
 securityAdmin=function(...args){
  const html=originalSecurity.apply(this,args);
  if(!isPrimary())return html;
  return html.replace('<button class="primary" type="submit">حفظ الرقم الجديد وإلغاء الجلسات القديمة</button>','<div class="at164-pin-controls"><button type="button" class="outline" data-at164-pin-generate>توليد رقم سري جديد</button><p id="at164-newpin" class="at164-warning" hidden aria-live="polite"></p><p class="at164-note">يظهر الرقم المقترح فقط في هذه الجلسة لتسليمه لصاحب الحساب بعد اعتماده . لا يُخزّن كنص ظاهر ، ولا يمكن استرجاعه بعد الحفظ .</p></div><button class="primary" type="submit">حفظ الرقم الجديد وإلغاء الجلسات القديمة</button>');
 };
}
document.addEventListener('submit',ev=>{if(ev.target?.id==='passwordForm'){const d=document.getElementById('at164-newpin');if(d){d.hidden=true;d.textContent=''}}},true);
setInterval(()=>{if(ready()&&dirOpen&&!document.hidden&&document.querySelector('[data-at164-directory]')?.open)void getDirectory()},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dirOpen&&ready())void getDirectory()});
if(state.page==='dashboard'&&auth.token)render();
})();
