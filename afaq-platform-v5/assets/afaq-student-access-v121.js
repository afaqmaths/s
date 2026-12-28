/* V121 — supervisor-only student account access, without revealing credentials. */
(()=>{
'use strict';
const SECTION='student_security',PENDING='afaq_v121_student_security_pending';
const CLASSES=['السادس / ٤','السادس / ٥','السادس / ٦'];
const eligible=()=>!!auth.token&&auth.user?.role==='supervisor'&&!window.afaqTeacherNavigationView?.();
const here=()=>eligible()&&state.page==='dashboard'&&auth.section===SECTION;
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const norm=v=>String(v??'').toLowerCase().replace(/[٠-٩۰-۹]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.includes(d)?'٠١٢٣٤٥٦٧٨٩'.indexOf(d):'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).trim();
let owner='',data=null,busy=false,msg='',error='',filter={cls:'all',q:''},serverOffset=0,selected=null;
function clear(){owner=auth.token||'';data=null;busy=false;msg='';error='';filter={cls:'all',q:''};serverOffset=0;selected=null;document.getElementById('v121-reset-dialog')?.remove();}
const rows=()=>Array.isArray(data)?data:[];
const remaining=r=>Math.max(0,Math.ceil((Date.parse(r.locked_until||'')-(Date.now()+serverOffset))/1000)||0);
const locked=r=>r.active&&remaining(r)>0;
const visible=()=>rows().filter(r=>(filter.cls==='all'||r.class_name===filter.cls)&&(!filter.q||norm([r.full_name,r.display_name,r.login_name,r.serial_no].join(' ')).includes(norm(filter.q))));
const rowName=r=>r.full_name||r.display_name||'طالب';
const same=r=>r.class_name===selected?.cls&&Number(r.serial_no)===selected?.serial;
function markup(){return '<section class="container v121-access" dir="rtl"><div class="dashboard-banner"><div><h2>إدارة كلمات مرور الطلاب</h2><p>السادس / ٤ ، السادس / ٥ ، السادس / ٦</p></div><button class="outline" type="button" data-tab="overview">العودة إلى لوحة المشرف</button></div><div class="v121-actions"><button type="button" class="primary" data-v121-refresh>تحديث الحسابات</button><button class="outline" type="button" data-tab="account_inventory">إدارة بقية الحسابات</button></div><p class="v121-notice">يمكنك فك الإيقاف دون تغيير الرقم السري ، أو تعيين رقم جديد من أربعة أرقام لطالب محدد . لا تُعرض الأرقام السرية الحالية .</p><div id="v121-status" role="status"></div><div id="v121-body"></div></section>'}
function status(r){if(!r.active)return '<span class="v121-tag off">غير مفعّل</span>';if(locked(r))return '<span class="v121-tag locked">موقوف · '+Math.ceil(remaining(r)/60)+' د</span>';return '<span class="v121-tag active">متاح للدخول</span>'}
function table(){const all=rows(),show=visible();return '<p class="v121-count">عرض '+show.length+' حسابًا</p><div class="v121-scroll"><table><thead><tr><th>م</th><th>اسم الطالب</th><th>الشعبة</th><th>اسم المستخدم</th><th>حالة الدخول</th><th>المحاولات الخاطئة</th><th>إدارة الدخول</th></tr></thead><tbody>'+show.map(r=>'<tr><td>'+esc(r.serial_no)+'</td><td class="v121-name">'+esc(rowName(r))+'</td><td>'+esc(r.class_name)+'</td><td dir="ltr"><b>'+esc(r.login_name||'—')+'</b></td><td>'+status(r)+'</td><td>'+esc(r.failed_attempts||0)+'</td><td><div class="v121-row-actions"><button class="outline" type="button" data-v121-unlock="'+all.indexOf(r)+'" '+(!r.active||busy?'disabled':'')+'>فك الإيقاف</button><button class="primary" type="button" data-v121-reset="'+all.indexOf(r)+'" '+(!r.active||busy?'disabled':'')+'>رقم سري جديد</button></div></td></tr>').join('')+'</tbody></table></div>'+(show.length?'':'<p>لا يوجد حساب مطابق للبحث .</p>')}
function refreshTable(){const node=document.getElementById('v121-table');if(node)node.innerHTML=table();}
function populate(){
 if(!here())return;
 const host=document.getElementById('v121-body'),notice=document.getElementById('v121-status');if(!host)return;
 notice.className=error?'v121-error':msg?'v121-success':'';notice.textContent=error||msg||(busy?'جارٍ الاتصال بالخادم…':'');
 const reload=document.querySelector('[data-v121-refresh]');if(reload)reload.disabled=busy;
 if(!data){host.innerHTML='<p>'+esc(error||'جارٍ جلب بيانات حسابات الطلاب…')+'</p>';return;}
 const all=rows(),active=all.filter(r=>r.active),n=all.filter(locked).length;
 const focus=document.activeElement?.id==='v121-search',pos=focus?document.activeElement.selectionStart:null;
 host.innerHTML='<div class="v121-metrics"><div><b>'+active.length+'</b><span>حسابات مفعّلة</span></div><div><b>'+n+'</b><span>إيقاف مؤقت</span></div><div><b>'+active.filter(r=>Number(r.failed_attempts)>0).length+'</b><span>حسابات لها محاولات خاطئة</span></div></div><div class="v121-class-tabs">'+['all',...CLASSES].map(cls=>'<button type="button" class="'+(filter.cls===cls?'primary':'outline')+'" data-v121-class="'+esc(cls)+'" aria-pressed="'+(filter.cls===cls)+'">'+(cls==='all'?'الشعب الثلاث':esc(cls))+' ('+active.filter(r=>cls==='all'||r.class_name===cls).length+')</button>').join('')+'</div><div class="v121-search-row"><label for="v121-search">البحث عن طالب</label><input id="v121-search" type="search" placeholder="الاسم أو اسم المستخدم أو رقم التسلسل" value="'+esc(filter.q)+'"><button class="v121-unlock-all" type="button" data-v121-bulk '+(busy?'disabled':'')+'>'+(filter.cls==='all'?'فك إيقاف الشعب الثلاث':'فك إيقاف الشعبة')+'</button></div><div id="v121-table">'+table()+'</div>';
 const q=document.getElementById('v121-search');q.oninput=()=>{filter.q=q.value;refreshTable();};if(focus){q.focus();try{q.setSelectionRange(pos,pos)}catch{}}
}
function adopt(x){data=x.students||[];serverOffset=Date.parse(x.server_now||'')-Date.now()||0;}
async function load(){if(!here()||busy)return;const token=auth.token;busy=true;error='';populate();try{const x=await api('student_access_list');if(token!==auth.token||!eligible())return;adopt(x);if(selected){const r=rows().find(same);selected=null;if(r){filter.cls=r.class_name;filter.q=r.login_name||String(r.serial_no);}}}catch(e){if(token===auth.token)error=e.message||'تعذر جلب الحسابات';}finally{if(token===auth.token){busy=false;populate();}}}
async function unlock(r){
 if(!here()||busy)return;const cls=r?r.class_name:filter.cls;
 if(!r&&!confirm('فك الإيقاف وتصفير المحاولات الخاطئة لـ '+(cls==='all'?'الشعب الثلاث':cls)+' دون تغيير الأرقام السرية ؟'))return;
 const token=auth.token;busy=true;error='';msg='';populate();
 try{const x=await api('student_access_unlock',{class_name:cls,...(r?{serial_no:r.serial_no}:{})});if(token!==auth.token||!eligible())return;adopt(x);msg=r?'تم فك الإيقاف عن '+rowName(r)+' دون تغيير الرقم السري .':'تم فك الإيقاف وتصفير المحاولات لـ '+x.affected+' حسابًا .';}
 catch(e){if(token===auth.token)error=e.message||'تعذر فك الإيقاف';}
 finally{if(token===auth.token){busy=false;populate();}}
}
function resetDialog(r){
 if(!here()||busy||!r?.active)return;
 document.getElementById('v121-reset-dialog')?.remove();
 const d=document.createElement('dialog');d.id='v121-reset-dialog';d.className='v121-reset-dialog';d.dir='rtl';
 d.innerHTML='<form class="dialog-inner" method="dialog"><div class="modal-top"><h3>تعيين رقم سري جديد</h3><button type="button" class="iconbtn" aria-label="إغلاق" data-v121-cancel>×</button></div><p><b>'+esc(rowName(r))+'</b> · '+esc(r.class_name)+' · اسم المستخدم <b>'+esc(r.login_name)+'</b></p><label for="v121-new-pin">الرقم السري الجديد (٤ أرقام)</label><div class="v121-pin-field"><input id="v121-new-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" required><button type="button" class="outline" data-v121-show-pin>إظهار</button></div><p>يُلغى تسجيل دخول الطالب من جلساته السابقة ويُفتح حسابه بالرقم الجديد .</p><p role="status" id="v121-reset-status"></p><button type="submit" class="primary full">حفظ الرقم الجديد</button><button type="button" class="outline full" data-v121-cancel>إلغاء</button></form>';
 document.body.append(d);d.addEventListener('close',()=>d.remove());const inp=d.querySelector('input'),submit=d.querySelector('button[type=submit]'),statusEl=d.querySelector('#v121-reset-status');let saving=false;
 d.querySelectorAll('[data-v121-cancel]').forEach(b=>b.onclick=()=>{if(!saving)d.close()});
 d.addEventListener('cancel',e=>{if(saving)e.preventDefault()});
 d.querySelector('[data-v121-show-pin]').onclick=e=>{inp.type=inp.type==='password'?'text':'password';e.currentTarget.textContent=inp.type==='password'?'إظهار':'إخفاء'};
 d.querySelector('form').onsubmit=async e=>{e.preventDefault();if(saving||!here())return;let pin=norm(inp.value);if(!/^\d{4}$/.test(pin)){statusEl.textContent='أدخل أربعة أرقام .';return;}saving=true;submit.disabled=true;statusEl.textContent='جارٍ الحفظ…';const token=auth.token;
  try{const x=await api('student_access_reset',{class_name:r.class_name,serial_no:r.serial_no,new_pin:pin});if(token!==auth.token||!eligible())return;adopt(x);msg='تم تعيين رقم سري جديد للطالب '+rowName(r)+' وفك الإيقاف عن حسابه .';error='';inp.value='';pin='';d.close();populate();}
  catch(err){statusEl.textContent=err.message||'تعذر تغيير الرقم السري';}
  finally{saving=false;submit.disabled=false;}
 };d.showModal();inp.focus();
}
function openPanel(){if(!eligible())return;auth.section=SECTION;route('dashboard');if(here())render();}
const prevPanel=staffPanel;staffPanel=function(...args){if(auth.section===SECTION)return eligible()?markup():'<p class="notice">هذه الصفحة متاحة للمشرف الرئيسي فقط .</p>';return prevPanel.apply(this,args);};
const prevRender=render;render=function(...args){
 if(owner!==auth.token||!eligible())clear();const x=prevRender.apply(this,args);
 if(eligible()&&state.page==='dashboard'){
  try{const pending=Number(window.AFAQ_STORAGE.session.getItem(PENDING)||0);if(pending&&Date.now()-pending<600000){window.AFAQ_STORAGE.session.removeItem(PENDING);if(auth.section!==SECTION){auth.section=SECTION;queueMicrotask(()=>render());}}else if(pending)window.AFAQ_STORAGE.session.removeItem(PENDING);}catch{}
 }
 if(here()){populate();if(!data&&!busy&&!error)Promise.resolve().then(load);}
 return x;
};
document.addEventListener('click',ev=>{
 const home=ev.target.closest('[data-v121-open]');if(home){if(eligible())openPanel();else{try{window.AFAQ_STORAGE.session.setItem(PENDING,String(Date.now()))}catch{}selectEntryGate('student_security');}return;}
 const from=ev.target.closest('[data-v121-from-inventory]');if(from&&eligible()){const [cls,serial]=from.dataset.v121FromInventory.split('|');selected={cls,serial:Number(serial)};if(data){const r=rows().find(same);if(r){filter.cls=cls;filter.q=r.login_name||serial;}selected=null;}openPanel();return;}
 if(!here())return;
 const cls=ev.target.closest('[data-v121-class]');if(cls){filter.cls=cls.dataset.v121Class;populate();return;}
 if(ev.target.closest('[data-v121-refresh]')){void load();return;}
 if(ev.target.closest('[data-v121-bulk]')){void unlock(null);return;}
 const un=ev.target.closest('[data-v121-unlock]');if(un){const r=rows()[Number(un.dataset.v121Unlock)];if(r)void unlock(r);return;}
 const re=ev.target.closest('[data-v121-reset]');if(re){const r=rows()[Number(re.dataset.v121Reset)];if(r)resetDialog(r);}
});
setInterval(()=>{if(here()&&data&&!busy&&!document.hidden)void load();},30000);
if(state.page==='home')render();
})();