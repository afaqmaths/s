/* V171 — independent, direct entry gates. Existing account authentication and permissions remain authoritative. */
(function(){
'use strict';
const range=n=>Array.from({length:n},(_,i)=>i+1);
const schoolNames=['','الحسين بن علي','المدرسة الثانية','المدرسة الثالثة','المدرسة الرابعة','المدرسة الخامسة','المدرسة السادسة','المدرسة السابعة','المدرسة الثامنة','المدرسة التاسعة','المدرسة العاشرة'];
const icons={student:'🎓',school:'🏫',supervisor:'⚙',teacher:'📚',parent:'🤝',other:'▦',demo:'📘',club:'👥',visitor:'🌐',lock:'🔐'};
const tile=(id,title,desc,icon,attrs)=>'<button type="button" class="hub-gate v171-tile v171-'+id+'" '+attrs+'><span class="v171-icon" aria-hidden="true">'+icon+'</span><strong>'+title+'</strong><span class="v171-detail">'+desc+'</span></button>';
const primary=[
 ['student','طلاب الصف السادس','دخول باسم المستخدم والرقم السري',icons.student,'data-hub-login="student"'],
 ['hussein','إدارة مدرسة الحسين','مدير المدرسة ومساعده',icons.school,'data-hub-login="director"'],
 ['supervisor','الإشراف','المشرف الرئيسي والمساعد وتقنية المعلومات',icons.supervisor,'data-hub-login="supervisor"'],
 ['teacher','المعلمون','حساب المعلم',icons.teacher,'data-hub-login="teacher"'],
 ['parent','ولي الأمر','متابعة الأبناء',icons.parent,'data-route="parent"'],
 ['other-school','إدارة المدارس الأخرى','المدارس الثانية إلى العاشرة',icons.other,'data-v171-other-schools']
];
const secondary=[
 ['demo','طلاب الصفوف الأخرى','الصفوف الخامس والسابع والثامن',icons.demo,'data-hub-login="demo"'],
 ['club','جماعة آفاق للرياضيات','الأعضاء والمهام',icons.club,'data-afaq-club-open="1"'],
 ['visitor','التصفح كزائر','دون تسجيل دخول',icons.visitor,'data-route="visitor"'],
 ['passwords','إدارة كلمات مرور الطلاب','للمشرف الرئيسي فقط',icons.lock,'data-v121-open']
];
function markup(){return '<section id="afaq171-entry" class="v78-entry v171-entry" dir="rtl" aria-labelledby="afaq171-title"><header class="v171-entry-header hub-heading"><h2 id="afaq171-title">بوابات الدخول</h2></header><div class="hub-gate-grid v171-grid v171-primary">'+primary.map(x=>tile(...x)).join('')+'</div><div class="hub-gate-grid v171-grid v171-secondary">'+secondary.map(x=>tile(...x)).join('')+'</div></section>'}
const previous=hubHome;
hubHome=function(...args){
 const html=previous.apply(this,args);
 if(typeof html!=='string')return html;
 const mount=document.createElement('div');mount.innerHTML=html;
 const access=mount.querySelector('.afaq-entry-between-flag-hero')||mount.querySelector('.afaq-home-access');
 const grid=access?.querySelector('.hub-gate-grid');
 if(!grid||access.querySelector('.v78-entry'))return html;
 const oldHeading=access.querySelector(':scope > .hub-heading')||access.querySelector('.hub-heading');
 grid.outerHTML=markup();mount.querySelectorAll('.afaq-entry-instructions--ribbon').forEach(r=>r.remove());
 if(oldHeading&&!oldHeading.closest('.v171-entry'))oldHeading.remove();
 return mount.innerHTML;
};
function otherSchools(){
 let dialog=document.getElementById('afaq171-schools');
 if(!dialog){
  dialog=document.createElement('dialog');dialog.id='afaq171-schools';dialog.dir='rtl';dialog.setAttribute('aria-labelledby','afaq171-schools-title');
  dialog.innerHTML='<div class="v171-dialog-inner"><header><h2 id="afaq171-schools-title">إدارة المدارس الأخرى</h2><button type="button" data-v171-close-schools aria-label="إغلاق">×</button></header><p>حسابات إدارة هذه المدارس غير مفعّلة حاليًا . تظهر كل مدرسة ببوابتها المستقلة ، ويُتاح الدخول إليها عند تفعيل حساباتها .</p><div class="v171-school-grid">'+range(10).slice(1).map(n=>'<article class="v171-school"><span aria-hidden="true">🏫</span><strong>'+schoolNames[n]+'</strong><small>غير مفعّلة</small></article>').join('')+'</div><button type="button" class="v171-dialog-close" data-v171-close-schools>العودة إلى بوابات الدخول</button></div>';
  document.body.appendChild(dialog);
 }
 if(!dialog.open)dialog.showModal();
}
document.addEventListener('click',ev=>{
 const other=ev.target.closest?.('[data-v171-other-schools]');if(other){ev.preventDefault();otherSchools();return}
 const close=ev.target.closest?.('[data-v171-close-schools]');if(close)document.getElementById('afaq171-schools')?.close();
});
window.afaqSchoolEntryTest={markup,primary,secondary};
})();