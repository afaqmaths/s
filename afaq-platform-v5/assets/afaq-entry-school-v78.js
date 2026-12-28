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
const teachers=()=>'<p>ادخل مباشرة باسم المستخدم وكلمة المرور المعتمدين.</p><a href="teacher.html" class="v78-teacher-login" style="display:block;text-align:center;background:#245a86;color:#fff;padding:15px;border-radius:10px;font-weight:800;text-decoration:none">دخول حساب المعلم</a><p class="v78-note">حساب الأستاذ سعيد 1MA4 — المدرسة الأولى، الرياضيات، المعلم الرابع. بقية الرموز تُفعّل عند اعتمادها.</p>'+((typeof auth!=='undefined'&&auth.token&&auth.user?.role==='supervisor')?'<a href="teacher.html?reset=1">إعادة تعيين كلمة مرور حساب المعلم 1MA4</a>':'');
const grade6=(a,b)=>'<details class="v78-school"><summary>الصف السادس — الشعب '+a+' و'+(a+1)+' و'+b+'</summary><p>اختر الشعبة، ثم ادخل باسم المستخدم والرقم السري المعتمدين. يُحدّد الخادم الشعبة من حساب الطالب.</p>'+gateGrid(range(3).map(i=>gate('السادس / '+(a+i-1),'الدخول بحساب معتمد','data-hub-login="student" data-v78-class="'+(a+i-1)+'"')).join(''))+'</details>';
const students=()=>'<div class="v78-school-list"><details class="v78-school" open><summary>'+school(1)+'</summary>'+grade6(1,3)+grade6(4,6)+gateGrid([5,7,8].map(n=>gate(({5:'الصف الخامس',7:'الصف السابع',8:'الصف الثامن'})[n],'الحساب التدريبي المتاح','data-hub-login="demo" data-v78-grade="'+n+'"')).join(''))+'</details>'+[2,3].map(n=>'<details class="v78-school"><summary>'+school(n)+' — '+(n===2?'نموذج الذكور':'نموذج الإناث')+'</summary><div class="v78-grades">'+range(12).map(g=>'<span>الصف '+g+'<small>قيد الإعداد</small></span>').join('')+'</div>'+pending+'</details>').join('')+'</div>';
/* V156 — one identity for the portal and its own expandable sign-in guide. */
const entryInfo=[
 {n:'01',id:'management',title:'الإدارة المدرسية',icon:'🏫',desc:'١٠ إدارات مدرسية',body:admin,help:'اختر الإدارة المدرسية، ثم المدرسة والإدارة المناسبة (مدير المدرسة أو مساعد المدير). أدخل اسم المستخدم وكلمة المرور المعتمدين لحسابك؛ تظهر لك الصلاحيات المخصصة لك.'},
 {n:'02',id:'director',title:'مدير المدرسة',icon:'🏛',desc:'الاطلاع والاعتماد',attrs:'data-hub-login="director"',help:'دخول مباشر بحساب مدير المدرسة المعتمد ، للاطلاع على الدرجات والمستويات والملفات التي أُذن بها ، واعتماد إتاحة نتائج الفصل الأول .'},
 {n:'03',id:'teachers',title:'المعلمون',icon:'▤',desc:'٥ مدارس • ١٠ معلمين لكل مادة',body:teachers,help:'افتح بوابة المعلمين، ثم دخول حساب المعلم. استخدم اسم المستخدم وكلمة المرور المعتمدين لحسابك والمدرسة والمادة. إذا لم يكن حسابك مفعّلًا، تواصل مع المشرف.'},
 {n:'04',id:'students',title:'الطلاب',icon:'🎓',desc:'٣ نماذج مدرسية',body:students,help:'اختر المدرسة والصف أو الشعبة. لطلاب الصف السادس: أدخل اسم المستخدم والرقم السري المعتمدين؛ تُحدّد الشعبة من الحساب. غيّر الرقم السري الأولي من حسابي لتفعيل دخول مسابقة نجوم آفاق. لطلاب الصفوف ٥ و٧ و٨: اختر صفك واستعمل الحساب التدريبي المخصص، ولا تُحتسب أنشطته ضمن المسابقة الرسمية للصف السادس.'},
 {n:'05',id:'club',title:'جماعة آفاق للرياضيات',icon:'👥',desc:'المجلس والأعضاء والمهام',attrs:'data-afaq-club-open="1"',help:'افتح بوابة الجماعة وسجّل الدخول بحساب الطالب المعتمد في الأكاديمية؛ لا تحتاج إلى رقم سري جديد. يجب اعتماد عضويتك من المشرف أولًا. تظهر لك المهام المخصصة لعضويتك.'},
 {n:'06',id:'supervision',title:'الإشراف',icon:'⚙',desc:'المشرف الرئيسي والمساعد وتقنية المعلومات',attrs:'data-hub-login="supervisor"',help:'اختر الإشراف، ثم نوع حسابك: المشرف الرئيسي أو المشرف المساعد أو مشرف تقنية المعلومات (عرض فقط). سجّل الدخول ببيانات حسابك المعتمدة، وستظهر الأدوات وفق صلاحياتك.'},
 {n:'07',id:'visitor',title:'التصفح كزائر',icon:'🌐',desc:'استكشف المحتوى العام',attrs:'data-route="visitor"',help:'اختر التصفح كزائر للاطلاع على المحتوى العام والمكتبة والأنشطة المتاحة دون تسجيل الدخول. تبقى الحسابات والنتائج الشخصية متاحة لأصحابها فقط.'},
 {n:'08',id:'parent',title:'دخول ولي الأمر',icon:'🤝',desc:'متابعة نتائج الأبناء',attrs:'data-route="parent"',help:'افتح دخول ولي الأمر، وحدّد شعبة ابنك في الصف السادس واكتب رقمه التسلسلي في الشعبة ورمز ولي الأمر المكوّن من 6 أرقام الذي تتسلّمه من المشرف. يمكنك متابعة البيانات المصرح بها لابنك والتواصل مع المشرف.'}
];
const passwordInfo={id:'passwords',title:'إدارة كلمات مرور الطلاب',icon:'🔐',help:'هذه الخدمة للمشرف الرئيسي فقط. سجّل الدخول بحساب الإشراف الرئيسي ثم افتح إدارة كلمات مرور الطلاب لاختيار الطالب والشعبة وإدارة كلمة مروره وفق الصلاحيات المعتمدة.'};
let openGuideId='';
function entryGuide(item){
 return '<details class="v156-entry-guide" name="afaq-entry-guide" data-entry-guide="'+item.id+'"'+(openGuideId===item.id?' open':'')+'>'+
 '<summary aria-label="تعليمات الدخول — '+item.title+'">'+
 '<span class="v156-guide-icon" aria-hidden="true">'+item.icon+'</span>'+
 '<strong>تعليمات الدخول</strong><span class="v156-guide-arrow" aria-hidden="true">⌄</span></summary>'+
 '<div class="v156-guide-body"><p>'+item.help+'</p></div></details>';
}
function markup(){
 const entries=entryInfo.map(item=>item.body?details(item.n,item.title,item.icon,item.desc,item.body()):action(item.n,item.title,item.icon,item.desc,item.attrs));
 return '<div class="v78-entry v83-entry v131-entry v156-entry" dir="rtl"><div class="v83-strip v131-strip" aria-label="خيارات الدخول وتعليماتها">'+
 '<div class="v131-heading hub-heading" title="اختر البوابة، ثم المدرسة أو الفئة المناسبة لحسابك."><h2>اختر طريقة الدخول</h2><span class="v131-arrow" aria-hidden="true">←</span></div>'+
 entries.map((entry,i)=>'<div class="v83-slot v83-slot-'+(i+1)+'">'+entry+entryGuide(entryInfo[i])+'</div>').join('')+
 '<div class="v131-password"><button class="v121-home-link" type="button" data-v121-open><span class="v131-password-icon" aria-hidden="true">'+passwordInfo.icon+'</span><strong>'+passwordInfo.title+'</strong><small>للمشرف الرئيسي</small></button>'+entryGuide(passwordInfo)+'</div></div></div>';
}
const previous=hubHome;
hubHome=function(...args){
 const html=previous.apply(this,args);
 if(typeof html!=='string')return html;
 const mount=document.createElement('div');mount.innerHTML=html;
 const access=mount.querySelector('.afaq-entry-between-flag-hero')||mount.querySelector('.afaq-home-access');
 const grid=access?.querySelector('.hub-gate-grid');
 if(!grid||access.querySelector('.v78-entry'))return html;
 const oldHeading=access.querySelector(':scope > .hub-heading')||access.querySelector('.hub-heading');
 const oldTitle=oldHeading?.querySelector('h2')?.textContent?.trim();
 grid.outerHTML=markup();
 mount.querySelectorAll('.afaq-entry-instructions--ribbon').forEach(ribbon=>ribbon.remove());
 if(oldTitle)access.querySelector('.v131-heading h2').textContent=oldTitle;
 if(oldHeading&&!oldHeading.closest('.v131-entry'))oldHeading.remove();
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
 const cls=ev.target.closest('[data-v78-class]');if(cls){const select=document.getElementById('loginClass');if(select){const options={'4':'السادس / ٤','5':'السادس / ٥','6':'السادس / ٦'};select.value=options[cls.dataset.v78Class]||'';}}
 const grade=ev.target.closest('[data-v78-grade]');if(grade){const select=document.getElementById('loginGrade');if(select)select.value=grade.dataset.v78Grade;}
});
document.addEventListener('toggle',ev=>{const d=ev.target;if(d.matches?.('.v156-entry-guide')&&d.isConnected){if(d.open){openGuideId=d.dataset.entryGuide;d.closest('.v156-entry')?.querySelectorAll('.v156-entry-guide[open]').forEach(x=>{if(x!==d)x.open=false})}else if(openGuideId===d.dataset.entryGuide)openGuideId='';return}if(d.matches?.('.v83-slot > details.v78-card')&&d.open){d.closest('.v83-strip').querySelectorAll('.v83-slot > details.v78-card[open]').forEach(x=>{if(x!==d)x.open=false;});}},true);
window.afaqSchoolEntryTest={code,subjects,markup};
})();