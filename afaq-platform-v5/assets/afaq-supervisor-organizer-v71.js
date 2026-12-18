/* V5: one role-specific directory for the main supervisor; existing handlers and permissions stay intact. */
(function(){
'use strict';
const supervisor=()=>auth.user?.role==='supervisor'&&!!auth.token&&!(typeof window.afaqTeacherNavigationView==='function'&&window.afaqTeacherNavigationView());
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Each existing destination appears in exactly one administrative group.
const groups=[
 {id:'teacher',title:'إدارة اختصاصات المعلم',icon:'▤',color:'#216b64',desc:'التحضير والتخطيط والتطوير المهني وتنظيم التدريس.',items:[
 ['tab','lesson_preparation','منظومة آفاق للدروس — التحضير اليومي','السجل الموحد وعناصر الدرس وLovable والباركود'],
 ['work','annual','الخطة السنوية','توزيع المنهج على العام الدراسي'],
 ['work','term','الخطة الفصلية','التوزيع الزمني للوحدات والدروس'],
 ['work','motto','ميثاق المعلم','الرسالة والرؤية والالتزامات المهنية'],
 ['work','goals','أهداف إجادة','الأهداف ومؤشرات الأداء'],
 ['work','initiatives','مبادرات المعلم المهنية','توثيق المبادرات ضمن سجلات المعلم'],
 ['tab','school_live_schedule','الفصول المباشرة والمواعيد','تنظيم الحصص المجانية والمواعيد والشعب'],
 ['teacher','enter','الدخول إلى صفحة المعلم','واجهة التدريس الخاصة بالحساب المخوّل']
 ]},
 {id:'homepage',title:'إدارة الصفحة الرئيسية والبوابات',icon:'⌂',color:'#245e96',desc:'الهوية البصرية، ظهور الأقسام، الثيمات والإعلانات.',items:[
 ['tab','platform_title','عنوان الأكاديمية وهويتها','العنوان الذهبي بالعربية والإنجليزية'],
 ['manage','home','ثيمات الرئيسية وبوابات المناهج','الصور المتغيرة وتخصيص كل مادة'],
 ['route','afaq_portals_control_center','التحكم في ظهور البوابات','العناوين والأوصاف وإظهار الأقسام أو إخفاؤها'],
 ['tab','home_promos','الإعلانات والروابط','صور الإعلانات وروابط المواقع'],
 ['tab','honor_board','لوحة الشرف','فئات التكريم والصور والكلمات']
 ]},
 {id:'content',title:'إدارة المحتوى والمصادر التعليمية',icon:'▧',color:'#7653a0',desc:'المناهج والكتب ومصادر التعلم والاختبارات والتطبيقات.',items:[
 ['tab','hub_catalog','المكتبة العامة وفهرس الموارد','الكتب والفيديوهات والألعاب والنشر'],
 ['tab','content','المواد التعليمية وسجل المحتوى','إضافة الدروس والموارد والأنشطة ونشرها'],
 ['work','resources','مصادر تعلم المعلم','توثيق المصادر المرتبطة بالدروس'],
 ['work','exams','بنك الاختبارات ونماذجها','الموارد الاختبارية وأوراق التدريب'],
 ['tab','hub_catalog_scholars','موسوعة علماء الرياضيات','تراجم العلماء وإنجازاتهم'],
 ['tab','hub_apps','التطبيقات والبرامج','برامج التدريس والتطبيقات الرقمية']
 ]},
 {id:'assessment',title:'إدارة تقويم أعمال الطلبة',icon:'✓',color:'#247347',desc:'درجات الطلبة، الرصد الفعلي، التغذية الراجعة والمتابعة.',items:[
 ['tab','official_register','سجل الرصد الفعلي','الدرجات الرسمية للفصلين وA±'],
 ['tab','students','متابعة الطالب وتقويمه','إدخال النقاط والأنشطة والملاحظات الفردية'],
 ['tab','study_reports','التغذية الراجعة وقياس الأثر','العلاج والإثراء ومتابعة الطالب والشعبة'],
 ['tab','companion_register','السجل المصاحب للمعلم','الانضباط والأسئلة الفردية والدعم والمتابعة'],
 ['tab','class_results','كشوف الشعب والنتائج','النتائج والشهادات والمقارنات'],
 ['tab','approvals','اعتماد النتائج','مراجعة النتائج وفق صلاحيات الاعتماد']
 ]},
 {id:'activities',title:'إدارة المبادرات والمسابقات',icon:'★',color:'#a2762c',desc:'نجوم آفاق والمبادرات العلمية والمجتمعية والجماعة الطلابية.',items:[
 ['tab','afaq_stars_center','مركز إدارة نجوم آفاق الرياضيات','المحاولات والمراحل والنتائج والتأهل'],
 ['tab','professional_awards','الجوائز والمسابقات والتميز التربوي','ملف الإنجاز والمواعيد وقياس الأثر والاستعداد للترشح'],
 ['href','competition.html','نماذج المسابقة والتذكيرات','المراجعة والاعتماد وتنبيهات المشرف'],
 ['tab','hub_catalog_contests','إدارة الألعاب والمسابقات','إضافة ونشر وإخفاء المسابقات'],
 ['tab','teacher_initiatives_admin','مبادرات الأستاذ سعيد العلمية والمجتمعية','إدارة البطاقات والصور والقناة وصلاحيات الظهور'],
 ['tab','afaq_student_club','جماعة آفاق والمعلم الصغير','الأعضاء والمهام والأنشطة']
 ]},
 {id:'accounts',title:'إدارة الحسابات والتواصل والدعم',icon:'◎',color:'#a15d72',desc:'الحسابات والصلاحيات والأسرة والجهات المؤسسية والمراسلات.',items:[
 ['tab','account_inventory','إدارة الحسابات والأرقام السرية','كشف آني لجميع الحسابات وحالتها والإحصاءات وإجراءات إدارة الرموز'],
 ['tab','security','الحسابات والصلاحيات','إدارة رموز الدخول وفق الضوابط الحالية'],
 ['tab','hub_parent_codes','حسابات أولياء الأمور','إصدار وإدارة رموز الأسرة'],
 ['tab','staff_contacts','التواصل المؤسسي ودليل الجهات','المدرسة والمديرية والوزارة ودليل الهاتف'],
 ['tab','hub_inbox','الرسائل والدعم والردود','تذاكر الدعم والرد على المرسلين'],
 ['tab','messages','الاقتراحات والشكاوى الخاصة','المراسلات الأصلية المحفوظة']
 ]},
 {id:'reports',title:'إدارة التقارير والطباعة',icon:'▣',color:'#45677f',desc:'إحصاءات المنصة والتقارير العامة والطباعة والتصدير.',items:[
 ['tab','hub_print','مركز الطباعة والتصدير','طباعة السجلات والمستندات والتقارير'],
 ['overview','statistics','إحصاءات البوابة','الزيارات والتجارب والمسابقات والرسائل'],
 ['overview','summary','المؤشرات العامة وكشوف المسجلين','ملخص النتائج والمواد المنشورة والسجل العام']
 ]}
];
const itemKey=i=>i[0]+':'+i[1];
function currentGroup(){
 if(auth.section==='staff_hub')return groups.find(g=>g.items.some(i=>i[0]==='work'&&i[1]===ssState.tab))||groups[0];
 if(auth.section==='academy_portals')return groups[1];
 return groups.find(g=>g.items.some(i=>i[0]==='tab'&&i[1]===auth.section));
}
function attrs(i){
 const [kind,key]=i;
 if(kind==='tab')return 'data-tab="'+esc(key)+'"';
 if(kind==='work')return 'data-hub-staff="'+esc(key)+'"';
 if(kind==='manage')return 'data-academy-manage="'+esc(key)+'"';
 if(kind==='route')return 'data-route="'+esc(key)+'"';
 if(kind==='teacher')return 'data-as71-teacher';
 if(kind==='overview')return 'data-as71-overview="'+esc(key)+'"';
 return '';
}
function entry(i,compact=false){
 const active=(i[0]==='tab'&&auth.section===i[1])||(i[0]==='work'&&auth.section==='staff_hub'&&ssState.tab===i[1])||(i[0]==='manage'&&auth.section==='academy_portals');
 const inside='<strong>'+esc(i[2])+'</strong>'+(compact?'':'<small>'+esc(i[3])+'</small>')+'<span class="as71-arrow" aria-hidden="true">‹</span>';
 const cls='as71-entry'+(active?' as71-current':'');
 return i[0]==='href'?'<a class="'+cls+'" href="'+esc(i[1])+'">'+inside+'</a>':'<button type="button" class="'+cls+'" '+attrs(i)+(active?' aria-current="page"':'')+'>'+inside+'</button>';
}
let opened='',lastToken='';
function rememberToken(){if(lastToken!==auth.token){lastToken=auth.token;opened=''}}
function dashboard(){
 rememberToken();
 const stats=hub.stats;
 const statsHtml=stats?'<div class="hub-stats-grid">'+[['الزيارات التراكمية',stats.visitors],['تجارب الزوار المكتملة',stats.trial_finished],['حسابات تحدي جنى',stats.jana_accounts],['نتائج تحدي جنى',stats.jana_scores],['رسائل بانتظار الرد',stats.unanswered]].map(([k,v])=>'<article><b>'+hn(v)+'</b><small>'+esc(k)+'</small></article>').join('')+'</div>':'<p>تُحمّل الإحصاءات عند فتح اللوحة.</p>';
 return '<div class="container as71-dashboard hub-staff-home" dir="rtl">'+ssBanner('لوحة المشرف الرئيسي','إدارة أكاديمية آفاق التعليمية وآفاق ماثس الرياضية — سبعة أقسام مترابطة، دون تكرار في المداخل.')+
 '<section class="as71-directory" aria-label="الأقسام الرئيسية"><div class="as71-directory-heading"><h2>مراكز الإدارة</h2><p>افتح القسم المناسب لتظهر اختصاصاته الفرعية.</p></div>'+
 '<div class="as71-grid">'+groups.map((g,n)=>'<details class="as71-group" name="as71-groups" data-as71-group="'+g.id+'" style="--as71-accent:'+g.color+'"'+(opened===g.id?' open':'')+'><summary><span class="as71-symbol" aria-hidden="true">'+g.icon+'</span><span class="as71-summary-text"><strong>'+esc(g.title)+'</strong><small>'+esc(g.desc)+'</small><span class="as71-count">'+g.items.length+' اختصاصات</span></span><span class="as71-chevron" aria-hidden="true">⌄</span></summary><div class="as71-items">'+g.items.map(i=>entry(i)).join('')+'</div></details>').join('')+'</div></section>'+
 '<details class="as71-report" id="as71-statistics"><summary>إحصاءات البوابة</summary><section class="hub-main hub-staff-stats">'+statsHtml+'<button class="hub-secondary" id="hubStatsReload">تحديث الإحصاءات</button></section></details>'+
 '<details class="as71-report" id="as71-summary"><summary>المؤشرات العامة وكشوف المسجلين والتقارير الأصلية</summary>'+staffOverview()+'</details></div>';
}
function subnav(){
 const g=currentGroup();
 return '<nav class="as71-subnav" aria-label="التنقل الإداري"><button type="button" class="outline" data-tab="overview">⌂ لوحة المشرف الرئيسية</button>'+
 (g?'<details class="as71-local"><summary>'+esc(g.title)+' — الاختصاصات الفرعية</summary><div class="as71-local-items">'+g.items.map(i=>entry(i,true)).join('')+'</div></details>':'')+'</nav>';
}
const oldDashboard=hubStaffDashboard,oldNav=hubStaffNav,oldMenu=ssMenu,oldTabs=ssTabs,oldPanel=staffPanel;
hubStaffDashboard=function(...args){return supervisor()?dashboard():oldDashboard.apply(this,args)};
hubStaffNav=function(...args){return supervisor()?'':oldNav.apply(this,args)};
ssMenu=function(...args){return supervisor()?'':oldMenu.apply(this,args)};
ssTabs=function(...args){return supervisor()&&auth.section==='staff_hub'?'':oldTabs.apply(this,args)};
staffPanel=function(...args){
 const h=oldPanel.apply(this,args);if(!supervisor()||auth.section==='overview'||typeof h!=='string')return h;
 const t=document.createElement('template');t.innerHTML=h;
 // Only remove known duplicate navigation lists, not filters, forms or controls.
 t.content.querySelectorAll('.hub-staff-nav,.ss-main-menu').forEach(n=>n.remove());
 t.content.querySelectorAll('.chips').forEach(n=>{const kids=[...n.children];if(kids.length&&kids.every(k=>k.matches('button[data-tab]')))n.remove()});
 if(auth.section==='staff_hub'){
  const label=currentGroup()?.items.find(i=>i[0]==='work'&&i[1]===ssState.tab)?.[2];
  const title=t.content.querySelector('.dashboard-banner h2');if(title&&label)title.textContent=label;
  const desc=t.content.querySelector('.dashboard-banner p');if(desc)desc.textContent='سجلات المعلم المحفوظة — '+(label||'اختصاصات المعلم');
 }
 return '<div class="as71-page">'+subnav()+t.innerHTML+'</div>';
};
document.addEventListener('toggle',ev=>{if(!supervisor()||state.page!=='dashboard'||auth.section!=='overview')return;const el=ev.target;if(!el.matches?.('[data-as71-group]'))return;if(el.open)opened=el.dataset.as71Group;else if(opened===el.dataset.as71Group)opened=''},true);
document.addEventListener('click',ev=>{
 if(!supervisor()||state.page!=='dashboard')return;
 if(ev.target.closest('[data-as71-teacher]')){if(typeof window.afaqEnterTeacherWorkspace==='function')window.afaqEnterTeacherWorkspace();return}
 const jump=ev.target.closest('[data-as71-overview]');if(jump){const key=jump.dataset.as71Overview;if(!['statistics','summary'].includes(key))return;if(auth.section!=='overview'){auth.section='overview';route('dashboard',false)}const el=document.getElementById('as71-'+key);if(el){el.open=true;el.scrollIntoView({block:'start',behavior:'smooth'})}}
});
window.afaqSupervisorDirectoryTest={groups,attrs,itemKey};
})();
