/* V94: private, supervisor-only inventory. Never cache or export passwords. */
(()=>{
'use strict';
const SECTION='account_inventory',eligible=()=>auth.user?.role==='supervisor'&&!!auth.token&&!window.afaqTeacherNavigationView?.(),here=()=>eligible()&&state.page==='dashboard'&&auth.section===SECTION;
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const roles={student:'طالب',demo:'حساب تدريبي',director:'مدير المدرسة',deputy:'مساعد المدير',it_viewer:'مشرف تقنية المعلومات',supervisor_assistant:'المشرف المساعد',teacher:'معلم الرياضيات',supervisor:'المشرف الرئيسي',parent:'ولي الأمر',tester:'حساب تجريبي للمسابقة'};
const label=r=>roles[r.role]||r.role;
const fmt=v=>v?new Date(v).toLocaleString('ar-OM',{timeZone:'Asia/Muscat'}):'—';
const normalize=v=>String(v??'').toLowerCase().replace(/[٠-٩۰-۹]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.includes(d)?'٠١٢٣٤٥٦٧٨٩'.indexOf(d):'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).trim();
let owner='',data=null,busy=false,error='',filter={q:'',role:'all',cls:'all',status:'all',pin:'all'};
function clear(){owner=auth.token||'';data=null;busy=false;error='';filter={q:'',role:'all',cls:'all',status:'all',pin:'all'};}
function rows(){
 if(!data)return [];
 return [
 ...(data.accounts||[]).map(a=>({...a,name:roles[a.role]||a.role,cls:a.grade?'الصف '+a.grade:'',pin:'unknown'})),
 ...(data.students||[]).map(s=>({...s,role:s.class_name==='حسابات المشرف التجريبية'?'tester':'student',username:s.login_name,name:s.full_name||s.display_name,cls:s.class_name,pin:s.student_pin_changed_at?'changed':'initial'})),
 ...(data.teachers||[]).map(t=>({...t,role:'teacher',name:t.username==='1MA4'?'سعيد بن جمعة بن عبدالله البريكي':'معلم الرياضيات',cls:(t.classes||[]).join('، '),locked_until:t.lock_until,pin:t.must_change?'initial':'changed'})),
 ...(data.parents||[]).map(p=>({...p,role:'parent',username:'رقم الطالب '+(p.serial_no??'—'),name:'ولي أمر '+(p.student_name||'طالب'),cls:p.class_name,pin:'unknown'})),
 ...(data.supervisor_keys||[]).map(k=>({...k,role:'supervisor',name:k.label,username:'دخول مباشر',pin:'unknown',cls:''}))
 ];
}
const locked=r=>r.active&&r.locked_until&&Date.parse(r.locked_until)>Date.now();
const status=r=>!r.active?'inactive':locked(r)?'locked':'active';
const statusText=r=>({inactive:'غير مفعّل',locked:'موقوف مؤقتًا',active:'مفعّل'})[status(r)];
const pinText=r=>r.pin==='changed'?'تم التغيير':r.pin==='initial'?'لم يغيّر الرمز الأولي':'محفوظ بأمان';
const knownReset=new Set(['student','demo','director','deputy','supervisor_assistant','supervisor']);
const selected=(rows)=>rows.filter(r=>(filter.role==='all'||r.role===filter.role)&&(filter.cls==='all'||r.cls===filter.cls)&&(filter.status==='all'||status(r)===filter.status)&&(filter.pin==='all'||r.pin===filter.pin)&&(!filter.q||normalize([r.name,r.username,r.cls,label(r),r.serial_no].join(' ')).includes(normalize(filter.q))));
function bar(title,total,active,changed,initial){const percent=n=>total?100*n/total:0;return '<article class="ai94-chart"><header><strong>'+esc(title)+'</strong><b>'+total+'</b></header><div class="ai94-bar"><span style="width:'+percent(active)+'%;background:#27846f"></span><span style="width:'+percent(total-active)+'%;background:#b5bdc8"></span></div><small>مفعّل '+active+' • غير مفعّل '+(total-active)+'</small>'+(changed!==null?'<div class="ai94-bar"><span style="width:'+percent(changed)+'%;background:#3473ba"></span><span style="width:'+percent(initial)+'%;background:#d8a64e"></span></div><small>غيّر الرمز '+changed+' • لم يغيّره '+initial+'</small>':'')+'</article>'}
function metrics(all){
 const count=(fn)=>all.filter(fn).length;
 const m=[['الحسابات المسجلة',all.length],['الحسابات المفعلة',count(r=>r.active)],['غير المفعلة',count(r=>!r.active)],['الموقوفة مؤقتًا',count(r=>locked(r))],['طلاب غيّروا الرمز',count(r=>r.role==='student'&&r.pin==='changed')],['طلاب لم يغيّروا الرمز',count(r=>r.role==='student'&&r.pin==='initial')]];
 return '<div class="ai94-metrics">'+m.map(([k,v])=>'<article><small>'+esc(k)+'</small><strong>'+v+'</strong></article>').join('')+'</div>';
}
function charts(all){const pupils=all.filter(r=>r.role==='student'),names=[...new Set(pupils.map(r=>r.cls))];return '<h3>إحصاءات الشعب</h3><div class="ai94-charts">'+names.map(n=>{const a=pupils.filter(r=>r.cls===n);return bar(n,a.length,a.filter(r=>r.active).length,a.filter(r=>r.pin==='changed').length,a.filter(r=>r.pin==='initial').length)}).join('')+'</div><h3>الحسابات حسب الفئة</h3><div class="ai94-charts">'+[...new Set(all.map(r=>r.role))].map(k=>{const a=all.filter(r=>r.role===k);return bar(roles[k]||k,a.length,a.filter(r=>r.active).length,null,null)}).join('')+'</div>'}
function opt(value,text){return '<option value="'+esc(value)+'">'+esc(text)+'</option>'}
function action(r,i){if(r.role==='student')return '<button type="button" class="outline" data-v121-from-inventory="'+esc(r.cls)+'|'+esc(r.serial_no)+'">إدارة رمز الطالب</button>';if(knownReset.has(r.role))return '<button type="button" class="outline" data-ai94-reset="'+i+'">إعادة تعيين الرمز</button>';if(r.role==='teacher')return '<a href="teacher.html?reset=1" class="outline ai94-link">إدارة رمز المعلم</a>';if(r.role==='parent')return '<button type="button" class="outline" data-tab="hub_parent_codes">إدارة رمز ولي الأمر</button>';return '<span class="ai94-muted">إدارة خاصة بالنظام</span>'}
function table(){const all=rows(),shown=selected(all);return '<p class="ai94-muted">عرض '+shown.length+' من '+all.length+' حسابًا</p><div class="ai94-scroll"><table><thead><tr><th>صاحب الحساب</th><th>اسم الدخول</th><th>الفئة / الشعبة</th><th>الحالة</th><th>حالة الرمز</th><th>الخصائص</th><th>الإدارة</th></tr></thead><tbody>'+shown.map(r=>'<tr><td>'+esc(r.name||'—')+'</td><td dir="ltr">'+esc(r.username||'—')+'</td><td>'+esc(label(r))+'<small>'+esc(r.cls||'')+'</small></td><td><span class="ai94-state '+status(r)+'">'+statusText(r)+'</span></td><td>'+pinText(r)+(r.student_pin_changed_at?'<small>'+esc(fmt(r.student_pin_changed_at))+'</small>':'')+'</td><td>'+(r.role==='student'?'المسابقة: '+(r.contest_enabled?'مسموحة بحسب الأذونات':'غير مفعّلة'):r.role==='demo'?'تدريب تحت إشراف المشرف':r.role==='it_viewer'?'عرض فقط':r.role==='teacher'?'تحضير ورصد الشعب المعتمدة':r.role==='supervisor'?'إشراف رئيسي':r.role==='tester'?'حساب اختبار غير طلابي':'حسب الدور المعتمد')+(locked(r)?'<small>حتى '+esc(fmt(r.locked_until))+'</small>':'')+'</td><td>'+action(r,all.indexOf(r))+'</td></tr>').join('')+'</tbody></table></div>'+(shown.length?'':'<p>لا توجد حسابات مطابقة للبحث.</p>')}
function populate(){
 if(!here())return;const host=document.getElementById('ai94-content');if(!host)return;
 if(!data){host.innerHTML='<p role="status">'+esc(error||'جارٍ جلب بيانات الحسابات من الخادم…')+'</p>';return;}
 const all=rows(),cls=[...new Set(all.map(r=>r.cls).filter(Boolean))],role=[...new Set(all.map(r=>r.role))];
 const focused=document.activeElement?.id==='ai94-q',pos=focused?document.activeElement.selectionStart:null;
 host.innerHTML='<p class="ai94-time">آخر تحديث: '+esc(fmt(data.as_of))+(busy?' • جارٍ التحديث':error?' • تعذر التحديث: '+esc(error):'')+'</p>'+metrics(all)+charts(all)+'<h3>كشف الحسابات التفصيلي</h3><div class="ai94-filters"><label>بحث بالاسم أو اسم الدخول<input id="ai94-q" type="search" value="'+esc(filter.q)+'" placeholder="ابحث في الحسابات"></label><label>الفئة<select id="ai94-role">'+opt('all','جميع الفئات')+role.map(k=>opt(k,roles[k]||k)).join('')+'</select></label><label>الصف أو الشعبة<select id="ai94-cls">'+opt('all','جميع الشعب')+cls.map(k=>opt(k,k)).join('')+'</select></label><label>الحالة<select id="ai94-status">'+opt('all','جميع الحالات')+opt('active','مفعّل')+opt('inactive','غير مفعّل')+opt('locked','موقوف مؤقتًا')+'</select></label><label>حالة الرمز<select id="ai94-pin">'+opt('all','جميع الحالات')+opt('changed','تم التغيير')+opt('initial','لم يغيّر الرمز الأولي')+opt('unknown','غير متاح للإحصاء')+'</select></label></div><div id="ai94-table">'+table()+'</div>';
 for(const k of ['role','cls','status','pin']){const node=document.getElementById('ai94-'+k);node.value=filter[k];node.onchange=()=>{filter[k]=node.value;document.getElementById('ai94-table').innerHTML=table();}}
 const q=document.getElementById('ai94-q');q.oninput=()=>{filter.q=q.value;document.getElementById('ai94-table').innerHTML=table()};if(focused){q.focus();try{q.setSelectionRange(pos,pos)}catch{}}
}
async function load(){
 if(!here()||busy)return;
 if(owner!==auth.token)clear();const token=auth.token;busy=true;error='';
 try{const x=await api('account_inventory');if(token!==auth.token||!eligible())return;data=x;}
 catch(e){if(token===auth.token){error=e.message||'تعذر تحميل الحسابات';}}
 finally{if(token===auth.token){busy=false;populate();}}
}
function markup(){return '<div class="container ai94" dir="rtl"><div class="dashboard-banner"><div><h2>إدارة الحسابات والأرقام السرية</h2><p>بيانات مباشرة من السجلات الأصلية لجميع الحسابات المفعّلة وغير المفعّلة.</p></div><button type="button" class="outline" data-tab="overview">لوحة المشرف الرئيسية</button></div><div class="ai94-tools"><button class="primary" type="button" data-ai94-refresh>تحديث الآن</button><button class="outline" data-tab="student_security">إدارة كلمات مرور الطلاب</button><button class="outline" data-tab="security">إدارة الرموز والصلاحيات</button><button class="outline" data-tab="hub_parent_codes">رموز أولياء الأمور</button><a class="outline ai94-link" href="teacher.html?reset=1">تفعيل / إعادة تعيين المعلم</a></div><p class="notice">التحديث كل ٣٠ ثانية أثناء عرض الصفحة. لا تُعرض كلمات المرور الحالية. تغيير الرموز يتم عبر إجراءات المشرف الأصلية. «مفعّل» لا يعني أن المستخدم متصل الآن.</p><section id="ai94-content" aria-live="polite"></section></div>'}
const oldPanel=staffPanel;staffPanel=function(...args){if(auth.section===SECTION)return eligible()?markup():'<p class="notice">هذا القسم للمشرف الرئيسي فقط.</p>';return oldPanel.apply(this,args)};
const oldRender=render;render=function(...args){if(owner!==auth.token||!eligible())clear();const x=oldRender.apply(this,args);if(here()){populate();if(!data&&!busy&&!error)Promise.resolve().then(load);}return x;};
document.addEventListener('click',ev=>{
 if(!here())return;
 if(ev.target.closest('[data-ai94-refresh]')){void load();return;}
 const b=ev.target.closest('[data-ai94-reset]');if(!b)return;
 const r=rows()[Number(b.dataset.ai94Reset)];if(!r||!knownReset.has(r.role))return;
 auth.section='security';render();
 const set=(id,value)=>{const el=document.getElementById(id);if(el)el.value=value??'';};
 set('targetRole',r.role);set('targetUser',r.role==='student'?r.serial_no:r.username);if(r.role==='student')set('targetStudentClass',r.class_name);if(r.role==='demo')set('targetGrade',r.grade);
 document.getElementById('passwordForm')?.scrollIntoView({block:'start',behavior:'smooth'});
});
setInterval(()=>{if(here()&&!document.hidden)void load();},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&here())void load()});
})();