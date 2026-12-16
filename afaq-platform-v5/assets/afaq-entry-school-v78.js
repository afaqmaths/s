/* V5 school entry directory: existing authenticated gates stay authoritative. */
(function(){
'use strict';
const range=n=>Array.from({length:n},(_,i)=>i+1);
const subjects=[['IS','التربية الإسلامية'],['AR','اللغة العربية'],['EN','اللغة الإنجليزية'],['MA','الرياضيات'],['SC','العلوم'],['SS','الدراسات الاجتماعية'],['IT','تقنية المعلومات'],['LS','المهارات الحياتية'],['AT','الفنون'],['MU','المهارات الموسيقية'],['PE','الرياضة المدرسية']];
const school=n=>n===1?'المدرسة الأولى — الحسين بن علي':'المدرسة '+['','الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة','الثامنة','التاسعة','العاشرة'][n];
const code=(s,m,t)=>String(s)+m+String(t);
const option=(v,t)=>'<option value="'+v+'">'+t+'</option>';
const pending='<span class="v78-pending">قيد الإعداد — غير مفعّل</span>';
const details=(n,title,icon,desc,body)=>'<details class="v78-card"><summary><span class="v78-num">'+n+'</span><span class="v78-icon" aria-hidden="true">'+icon+'</span><strong>'+title+'</strong><small>'+desc+'</small><span class="v78-chevron" aria-hidden="true">⌄</span></summary><div class="v78-body">'+body+'</div></details>';
const action=(n,title,icon,desc,attrs)=>'<button class="v78-action hub-gate" type="button" '+attrs+'><span class="v78-num">'+n+'</span><span class="v78-icon" aria-hidden="true">'+icon+'</span><strong>'+title+'</strong><span class="v78-description">'+desc+'</span><small>فتح البوابة</small></button>';
const gate=(title,desc,attrs)=>'<button class="hub-gate v78-mini" type="button" '+attrs+'><strong>'+title+'</strong><span>'+desc+'</span></button>';
const gateGrid=s=>'<div class="hub-gate-grid v78-mini-grid">'+s+'</div>';
const admin=()=>'<p>اختر إدارة المدرسة. الحسابات القائمة تُستخدم كما هي.</p><div class="v78-school-list">'+range(10).map(n=>'<details class="v78-school"><summary>'+school(n)+'</summary>'+(n===1?gateGrid(gate('مدير المدرسة','الحساب الإداري المعتمد','data-hub-login="director"')+gate('مساعد المدير','الحساب الإداري المعتمد','data-hub-login="deputy"')):pending)+'</details>').join('')+'</div>';
const teachers=()=>'<p>حدد المدرسة والمادة ورقم المعلم. تتكون الهوية من رقم المدرسة ورمز المادة ورقم المعلم.</p><div class="v78-selects"><label>المدرسة<select data-v78-school>'+range(5).map(n=>option(n,school(n))).join('')+'</select></label><label>المادة<select data-v78-subject>'+subjects.map(([k,t])=>option(k,t+' — '+k)).join('')+'</select></label><label>ترتيب المعلم<select data-v78-teacher>'+range(10).map(n=>option(n,'المعلم '+n)).join('')+'</select></label></div><div class="v78-code"><small>اسم المستخدم المقترح</small><strong dir="ltr" data-v78-code>1IS1</strong>'+pending+'</div><div class="v78-teacher-ids" aria-label="رموز المعلمين العشرة">'+range(10).map(n=>'<button type="button" data-v78-pick="'+n+'"><b dir="ltr">'+code(1,'IS',n)+'</b><small>المعلم '+n+'</small></button>').join('')+'</div><p class="v78-note">الرموز مخصصة للتنظيم المستقبلي. لا تتيح دخولًا حتى إنشاء الحسابات واعتماد صلاحياتها. المعلم صاحب حساب إشراف قائم يستخدم بوابة الإشراف.</p>';
const grade6=(a,b)=>'<details class="v78-school"><summary>الصف السادس — الشعب '+a+' و'+(a+1)+' و'+b+'</summary><p>اختر الشعبة، ثم ادخل باسم المستخدم والرقم السري المعتمدين. يُحدّد الخادم الشعبة من حساب الطالب.</p>'+gateGrid(range(3).map(i=>gate('السادس / '+(a+i-1),'الدخول بحساب معتمد','data-hub-login="student" data-v78-class="'+(a+i-1)+'"')).join(''))+'</details>';
const students=()=>'<div class="v78-school-list"><details class="v78-school" open><summary>'+school(1)+'</summary>'+grade6(1,3)+grade6(4,6)+gateGrid([5,7,8].map(n=>gate(({5:'الصف الخامس',7:'الصف السابع',8:'الصف الثامن'})[n],'الحساب التدريبي المتاح','data-hub-login="demo" data-v78-grade="'+n+'"')).join(''))+'</details>'+[2,3].map(n=>'<details class="v78-school"><summary>'+school(n)+' — '+(n===2?'نموذج الذكور':'نموذج الإناث')+'</summary><div class="v78-grades">'+range(12).map(g=>'<span>الصف '+g+'<small>قيد الإعداد</small></span>').join('')+'</div>'+pending+'</details>').join('')+'</div>';
function markup(){
return '<div class="v78-entry" dir="rtl"><p class="v78-intro">اختر البوابة، ثم المدرسة أو الفئة المناسبة لحسابك.</p><div class="v78-grid hub-gate-grid">'+
details('01','الإدارة المدرسية','🏫','١٠ إدارات مدرسية',admin())+
details('02','المعلمون','▤','٥ مدارس • ١٠ معلمين لكل مادة',teachers())+
details('03','الطلاب','🎓','٣ نماذج مدرسية',students())+
action('04','جماعة آفاق ماثس الرياضية','👥','المجلس والأعضاء والمهام','data-afaq-club-open="1"')+
action('05','الإشراف','⚙','المشرف الرئيسي والمساعد وتقنية المعلومات','data-hub-login="supervisor"')+
action('06','التصفح كزائر','🌐','استكشف المحتوى العام','data-route="visitor"')+
'</div><div class="v78-parent hub-gate-grid">'+gate('دخول ولي الأمر','متابعة نتائج الأبناء والتواصل مع المشرف','data-route="parent"')+'</div></div>';
}
const previous=hubHome;
hubHome=function(...args){
 const html=previous.apply(this,args);
 if(typeof html!=='string')return html;
 const mount=document.createElement('div');mount.innerHTML=html;
 const access=mount.querySelector('.afaq-entry-between-flag-hero')||mount.querySelector('.afaq-home-access');
 const grid=access?.querySelector('.hub-gate-grid');
 if(!grid||access.querySelector('.v78-entry'))return html;
 grid.outerHTML=markup();
 return mount.innerHTML;
};
function refresh(root){
 const s=+root.querySelector('[data-v78-school]').value,m=root.querySelector('[data-v78-subject]').value,t=+root.querySelector('[data-v78-teacher]').value;
 root.querySelector('[data-v78-code]').textContent=code(s,m,t);
 root.querySelectorAll('[data-v78-pick]').forEach(b=>{b.querySelector('b').textContent=code(s,m,+b.dataset.v78Pick);b.setAttribute('aria-pressed',String(+b.dataset.v78Pick===t));});
}
document.addEventListener('change',ev=>{if(ev.target.matches('[data-v78-school],[data-v78-subject],[data-v78-teacher]'))refresh(ev.target.closest('.v78-card'));});
document.addEventListener('click',ev=>{
 const pick=ev.target.closest('[data-v78-pick]');if(pick){const root=pick.closest('.v78-card');root.querySelector('[data-v78-teacher]').value=pick.dataset.v78Pick;refresh(root);return}
 const grade=ev.target.closest('[data-v78-grade]');if(grade){const select=document.getElementById('loginGrade');if(select)select.value=grade.dataset.v78Grade;}
});
document.addEventListener('toggle',ev=>{const d=ev.target;if(d.matches?.('.v78-grid > details.v78-card')&&d.open){d.parentElement.querySelectorAll(':scope > details.v78-card[open]').forEach(x=>{if(x!==d)x.open=false;});}},true);
window.afaqSchoolEntryTest={code,subjects,markup};
})();