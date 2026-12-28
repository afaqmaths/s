/* V162: Owner teacher portfolio. Existing authorized source records remain authoritative. */
(function(){
'use strict';
if(typeof auth==='undefined'||typeof ssState==='undefined'||typeof hubHome!=='function')return;
const archive=window.AfaqNoorArchive162;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=new Intl.NumberFormat('ar-OM');
const num=v=>nf.format(Number(v)||0);
const positive=(v,empty='قيد التوثيق')=>Number.isSafeInteger(v)&&v>0?num(v):empty;
const declared=()=>window.AfaqProfessionalIndicators167?.active(ssState.year,filterTerm)===true;
const access=()=>!!auth.token&&['teacher','supervisor'].includes(auth.user?.role);
const ready=()=>access()&&ssState.loadedYear===ssState.year&&!ssState.loading;
const isOwnerArchive=()=>access()&&archive&&ssState.year===archive.year;
let selected='',filterTerm='all',query='',lastToken=null;
const tabs=[
 {id:'responsibility',icon:'📋',title:'واجباتي ومسؤولياتي المهنية',desc:'الميثاق المهني والواجبات الوظيفية والخطط والمسؤوليات.',color:'blue'},
 {id:'tasks',icon:'🗓️',title:'مهامي وخطة أعمالي',desc:'الخطط والأهداف والمهام ومتابعة حالة التنفيذ.',color:'teal'},
 {id:'teaching',icon:'📖',title:'أعمالي التعليمية والتربوية',desc:'التحاضير والدروس والتقويم والاختبارات والشواهد.',color:'indigo'},
 {id:'activities',icon:'🎯',title:'أنشطتي وبرامجي',desc:'الأنشطة الصفية والإثرائية والعلاجية والمسابقات.',color:'orange'},
 {id:'initiatives',icon:'💡',title:'مبادراتي ومشاريعي',desc:'المبادرات والابتكارات ومشروعات التعليم الذكي.',color:'gold'},
 {id:'development',icon:'🎓',title:'إنمائي المهني',desc:'المشاغل والبرامج المهنية وتبادل الخبرات.',color:'green'},
 {id:'noor',icon:'💻',title:'إنجازاتي في منصة نور',desc:'تحاضير وحصص ومهام ومصادر وإحصاءات موثّقة.',color:'navy'},
 {id:'impact',icon:'📊',title:'الأداء والأثر التعليمي',desc:'النتائج والتغذية الراجعة ومتابعة مستوى التحسن.',color:'cyan'},
 {id:'achievement',icon:'🏆',title:'إنجازاتي وشواهد التميز',desc:'الأهداف المكتملة والشواهد والتكريم والتوثيق.',color:'gold'},
 {id:'library',icon:'📚',title:'مكتبتي المهنية والرقمية',desc:'مصادر المعلم والملفات والمواد التعليمية الأصلية.',color:'purple'}
];
const types={motto:'ميثاق المعلم',annual_plan:'خطة سنوية',term_plan:'خطة فصلية',lesson_plan:'تحضير درس',egada_goal:'هدف إجادة',initiative:'مبادرة مهنية',resource:'مورد تعليمي',exam_resource:'مورد اختباري',custom_lesson:'درس مضاف'};
const clean=x=>String(x??'').trim();
function records(all=false){
 if(!ready())return [];
 const unique=new Map();
 for(const r of ssState.records||[]){
  if(!r||!r.id||!types[r.record_type]||(typeof ssIsLessonSample==='function'&&ssIsLessonSample(r)))continue;
  unique.set(String(r.id),r);
 }
 let arr=[...unique.values()];
 if(!all&&filterTerm!=='all')arr=arr.filter(r=>!r.semester||Number(r.semester)===Number(filterTerm));
 if(!all&&query){const q=query.toLowerCase();arr=arr.filter(r=>[r.title,r.unit,r.lesson,r.body?.domain,r.body?.classification,r.body?.status].map(clean).some(x=>x.toLowerCase().includes(q)))}
 return arr.sort((a,b)=>String(b.updated_at||'').localeCompare(String(a.updated_at||'')));
}
const kind=(arr,...keys)=>arr.filter(r=>keys.includes(r.record_type));
const professional=r=>r.record_type==='initiative'&&r.body?.domain==='تطوير مهني';
const completed=r=>['egada_goal','initiative'].includes(r.record_type)&&clean(r.body?.status)==='مكتمل';
const plannedActivities=r=>r.record_type==='lesson_plan'&&[r.body?.activities,r.body?.main_activity,r.body?.enrichment,r.body?.remedial,r.body?.worksheet_text].some(x=>Array.isArray(x)?x.length:!!clean(x));
const safeUrl=url=>{try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
const button=(kind,target,label)=>'<button class="pf-source-link" type="button" data-pf-action="'+esc(kind)+'" data-pf-target="'+esc(target)+'">'+esc(label)+' <span aria-hidden="true">↗</span></button>';
const anchor=(href,label)=>'<a class="pf-source-link" href="'+esc(href)+'">'+esc(label)+' <span aria-hidden="true">↗</span></a>';
const actions=items=>'<div class="pf-actions">'+items.join('')+'</div>';
const section=(title,content)=>'<section class="pf-subsection"><h4>'+esc(title)+'</h4>'+content+'</section>';
function simpleList(items,empty='لا توجد بيانات موثقة في هذا القسم بعد.'){
 return items.length?'<ul class="pf-list">'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<p class="pf-empty">'+esc(empty)+'</p>';
}
const fieldNames={statement:'الرسالة المهنية',values:'القيم',description:'الوصف والأهداف',general_goals:'الأهداف العامة',units:'الوحدات',pacing:'التوزيع الزمني',teaching_methods:'طرائق التدريس',assessment_plan:'خطة التقويم',intervention:'العلاج والإثراء',kpis:'مؤشرات الأداء',steps:'خطوات التنفيذ',evidence:'الشواهد',deadline:'موعد التنفيذ أو المراجعة',learning_objectives:'أهداف التعلم',can_do:'عبارات أستطيع',activities:'الأنشطة المخططة',main_activity:'النشاط الأساسي',assessment_types:'أنواع التقويم',classification:'التصنيف',notes:'ملاحظات الاستخدام'};
function recordList(rows,empty){
 if(!ready())return '<p class="pf-empty" role="status">'+esc(ssState.error?'تعذر جلب السجلات الأصلية. استخدم زر التحديث لإعادة المحاولة.':'جارٍ تحميل السجلات الأصلية من قاعدة البيانات…')+'</p>';
 if(!rows.length)return '<p class="pf-empty">'+esc(empty||'لا توجد سجلات مطابقة في المصدر لهذا الاختيار. أضفها أو حدّثها من الأداة الأصلية.')+'</p>';
 return '<div class="pf-records">'+rows.map(r=>{
  const b=r.body||{},status=clean(b.status);
  const fields=Object.entries(fieldNames).map(([key,label])=>({label,value:Array.isArray(b[key])?b[key].join('، '):typeof b[key]==='string'?b[key]:''})).filter(x=>clean(x.value));
  const links=[['resource_url','فتح المورد'],['presentation_url','فتح العرض'],['worksheet_url','فتح ورقة العمل'],['app_project_url','فتح التطبيق']].map(([k,label])=>({url:safeUrl(b[k]),label})).filter(x=>x.url);
  const title=clean(r.title)||types[r.record_type];
  const meta=[types[r.record_type],r.unit,r.lesson,r.semester?'الفصل '+num(r.semester):'',r.updated_at?String(r.updated_at).slice(0,10):''].filter(Boolean);
  return '<details class="pf-record"><summary><span class="pf-record-main"><strong>'+esc(title)+'</strong><span>'+esc(meta.join(' • '))+'</span></span>'+(status?'<span class="pf-status '+(status==='مكتمل'?'pf-done':'')+'">'+esc(status)+'</span>':'')+'</summary><div class="pf-record-body">'+
   (fields.length?fields.map(x=>'<div class="pf-field"><b>'+esc(x.label)+'</b><p>'+esc(x.value)+'</p></div>').join(''):'<p>افتح السجل الأصلي لمراجعة جميع عناصره وشواهده.</p>')+
   actions([button('record',String(r.id),'فتح السجل الأصلي وتحريره'),...links.map(x=>'<a class="pf-source-link" href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.label)+' ↗</a>')])+
  '</div></details>';
 }).join('')+'</div>';
}
function metric(label,value,sub=''){return '<article class="pf-metric"><strong>'+esc(value)+'</strong><span>'+esc(label)+'</span>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</article>'}
function noorList(title,items,describe){
 const filtered=query?items.filter(x=>describe(x).toLowerCase().includes(query.toLowerCase())):items;
 return '<details class="pf-noor-list"><summary><span>'+esc(title)+'</span><b>'+num(items.length)+'</b></summary>'+simpleList(filtered.map(describe),'لا توجد نتائج مطابقة للبحث.')+'</details>';
}
const connectionNote='<section class="pf163-connect"><h4>الأرشيف السابق — 26 ديسمبر 2026</h4><p>الإحصاءات التالية من الأرشيف المحفوظ ، وليست من استعلام مباشر إلى نور . إحصاءات الربط الحي (إن أتيح) تظهر في القسم أعلاه بصورة مستقلة .</p><details><summary>معاينة تحديث من ملف إحصاءات نور (محليًا)</summary><p>يُقبل ملف JSON يضم year وsemester وextracted وcounts، للمؤشرات الرقمية فقط. تعرض المقارنة مع الأرشيف دون حفظ أو إرسال أي بيانات.</p><input type="file" data-pf163-noor-file accept=".json,application/json" aria-label="ملف إحصاءات نور"><div class="pf163-preview" data-pf163-noor-preview aria-live="polite"></div></details></section>';
function noorPanel(){
 const liveMarkup=ssState.year==='2026/2027'?(window.AfaqTools164?.noorMarkup?.()||''):'';
 if(!isOwnerArchive())return liveMarkup+'<p class="pf-empty">الأرشيف المتحقق منه متاح للعام الدراسي 2026/2027، الفصل الأول. لا توجد بيانات مستوردة للعام المحدد.</p>';
 if(filterTerm==='2')return liveMarkup+'<p class="pf-empty">يتعلق هذا الأرشيف بالفصل الأول فقط؛ لا توجد بيانات موثقة للفصل الثاني بعد.</p>';
 const c=archive.counts;
 const metrics=[['التحاضير الأصلية',c.preparations,'16 وحدة • 322 صفحة PDF'],['المهام الإلكترونية',c.tasks,num(c.task_questions)+' سؤالًا'],['المرفقات المفهرسة',c.attachments,'روابط معاينة بالمصدر'],['الفيديوهات',c.videos,'دون احتساب المكتبة المكررة'],['الاختبارات',declared()?window.AfaqProfessionalIndicators167.noor.exams:c.exams,declared()?'إفادة المعلم • المفهرس في الأرشيف '+num(c.exams):'فهارس الاختبارات'],['الأنشطة الصفية',declared()?window.AfaqProfessionalIndicators167.noor.class_activities:c.class_activities,declared()?'إفادة المعلم • المفهرس في الأرشيف '+num(c.class_activities):'النشاط الموثق في الفهرس'],['مراجع الألعاب',c.game_references,'منها مرجع محلي'],['الحصص الافتراضية المجدولة',c.virtual_lessons,'Microsoft Teams'],['المدة المجدولة', '12 س و40 د','760 دقيقة بحسب الجدول'],['التسجيلات المتاحة',positive(c.virtual_lessons_recordings_available,'غير واردة'),'حسب فحص 26 ديسمبر']];
 return liveMarkup+connectionNote+'<div class="pf-source-note"><b>مصدر موثّق : أرشيف نور للرياضيات — الصف السادس — الفصل الأول 2026/2027</b><p>تاريخ الاستخراج 26 ديسمبر 2026. التحاضير ملفات PDF أصلية محفوظة في الأرشيف الشخصي؛ بقية المواد فهرس موثق، وبعضها يتطلب تسجيل الدخول. لا تعني الحصص المجدولة أنها نُفذت فعليًا.</p></div>'+
 '<div class="pf-noor-metrics">'+metrics.map(([label,v,sub])=>metric(label,typeof v==='number'?num(v):v,sub)).join('')+'</div>'+
 '<h4 class="pf-detail-title">استعراض محتويات الأرشيف</h4>'+
 '<div class="pf-noor-details">'+[
 noorList('التحاضير موزعة على الوحدات',archive.preparations,x=>x.unit+' — '+x.title+' ('+num(x.pages)+' صفحة)'),
 noorList('المهام والواجبات الإلكترونية',archive.tasks,x=>x.title+(x.questions?' — '+num(x.questions)+' سؤال':'')),
 noorList('المرفقات وأوراق العمل',archive.attachments,x=>x),
 noorList('الفيديوهات التعليمية',archive.videos,x=>x),
 noorList('الاختبارات',archive.exams,x=>x),
 noorList('الأنشطة الصفية',archive.activities,x=>x),
 noorList('الألعاب التعليمية',archive.games,x=>x),
 noorList('الحصص الافتراضية المجدولة',archive.virtual,x=>x.title+' — '+x.date+' — '+num(x.minutes)+' دقيقة')
 ].join('')+'</div>'+
 section('نجوم منصة نور','<p>لم يتضمن الأرشيف أسماء الطلبة أو سجلاتهم الفردية؛ لذلك لا تُختلق أسماء أو نسب. يمكن توثيق المتفوقين بعد التحقق من بيانات المنصة وموافقة ولي الأمر.</p>'+actions([button('home','honor','لوحة الشرف الأصلية — متفوقو نور')]))+
 section('الأرشيف والشواهد','<p>الأرشيف الكامل في ملفات المعلم: «أرشيف نور رياضيات الصف السادس الفصل الأول 2026-2027». لم تُرفع مستنداته أو روابط الحصص الخاصة إلى الموقع العام.</p>'+actions([anchor('https://lms.moe.gov.om/teacher/vcrs','فتح منصة نور — الحصص الافتراضية'),button('select','library','مكتبتي المهنية والرقمية')]));
}
function panelBody(id,arr){
 const r=keys=>kind(arr,...keys),lesson=r(['lesson_plan']),initiatives=r(['initiative']),goals=r(['egada_goal']),plans=r(['annual_plan','term_plan']);
 switch(id){
 case 'responsibility':return section('المسؤوليات والواجبات المهنية',simpleList(['الالتزام بالرسالة والميثاق المهني.','إعداد الخطط والتحاضير والتدريس وفق المنهج.','متابعة تعلم الطلاب والتقويم والتغذية الراجعة.','تنفيذ التكليفات المدرسية والمشاركة في التطوير المهني.','توثيق الشواهد ومراجعة الإنجاز.'])+'<p class="pf-note">هذه تصنيفات للواجبات وليست إقرارًا بإنجازها أو تكليفات رسمية جديدة.</p>')+section('السجلات المرتبطة',recordList(r(['motto','annual_plan','term_plan']))+actions([button('work','motto','ميثاق المعلم'),button('work','annual','الخطة السنوية'),button('work','term','الخطة الفصلية')]));
 case 'tasks':{const tracked=[...goals,...initiatives],statuses=['قيد التنفيذ','مكتمل','يحتاج متابعة'];if(tracked.some(x=>clean(x.body?.status)==='مخطط'))statuses.push('مخطط');return '<div class="pf-noor-metrics">'+metric('أهداف إجادة',ready()?positive(goals.length,'قيد التقييم'):'قيد التقييم','السجل الأصلي')+statuses.map(st=>metric(st,ready()?positive(tracked.filter(x=>clean(x.body?.status)===st).length,'قيد التقييم'):'قيد التقييم','الأهداف والمبادرات المسجلة')).join('')+'</div>'+section('الخطط والمهام الزمنية',recordList(plans)+actions([button('work','annual','إدارة الخطة السنوية'),button('work','term','إدارة الخطة الفصلية')]))+section('الأهداف والمهام المرتبطة بإجادة',recordList(goals)+actions([button('work','goals','إضافة أو تحديث هدف إجادة')]))+section('متابعة المبادرات',recordList(initiatives));}
 case 'teaching':return section('تحاضير الدروس الفعلية',recordList(lesson)+actions([button('tab','lesson_preparation','استوديو آفاق للدروس والتحضير'),button('route','work','أوراق العمل والمهام الأصلية')]))+section('الاختبارات والتقويم',recordList(r(['exam_resource']))+actions([button('work','exams','بنك الاختبارات'),button('tab','official_register','السجل الفعلي للدرجات')]))+section('تحاضير منصة نور','<p>فهرس التحاضير الأصلي منفصل عن سجلات آفاق؛ لا تُجمع الأعداد على أنها دروس فريدة.</p>'+actions([button('select','noor','عرض إنجازاتي في نور')]));
 case 'activities':return section('الأنشطة المخططة ضمن التحاضير',recordList(lesson.filter(plannedActivities))+'<p class="pf-note">وجود النشاط في التحضير لا يثبت تنفيذه؛ يُراجع شواهد التنفيذ من السجل الأصلي.</p>')+section('الأنشطة والمشروعات المسجلة',recordList(initiatives.filter(x=>x.body?.domain==='أنشطة ومشروعات'))+actions([button('route','contests','الألعاب والمسابقات'),button('route','adaptive','العلاج والإثراء'),button('route','work','الأنشطة وأوراق العمل'),anchor('competition.html?teacher=1','مسابقة نجوم آفاق'),button('select','noor','أنشطة نور والواجبات')]));
 case 'initiatives':return section('المبادرات والمشروعات المسجلة',recordList(initiatives)+actions([button('work','initiatives','إضافة أو تحديث مبادرة'),anchor('bader.html','دليل مبادراتي الأصلي')]))+section('مشروعات الأكاديمية','<p>ترتبط المبادرات العلمية والرياضية والرقمية بالدليل الأصلي ومحتويات الأكاديمية. اعتمد نتائجها من الشواهد وسجل المبادرة.</p>'+actions([button('route','academy_math','بوابة الرياضيات'),button('home','community','المبادرات المجتمعية'),button('home','other','المبادرات الأخرى')]));
 case 'development':return section('الإنماء المهني الموثق',recordList(initiatives.filter(professional),'لا توجد مبادرات مصنفة في مجال التطوير المهني لهذا الاختيار. أضف المشغل أو الدورة في سجل المبادرات واختر «تطوير مهني».')+actions([button('work','initiatives','إضافة مشغل أو برنامج مهني'),button('work','resources','مصادر التدريب والتطوير')]))+section('مجالات التوثيق',simpleList(['المشاغل التدريبية وتبادل الخبرات.','توظيف الذكاء الاصطناعي والتقنيات الرقمية في التعليم.','التدريب الذاتي والدورات والتطبيقات.','شواهد المشاركة ونقل الأثر إلى الصف.']));
 case 'noor':return noorPanel();
 case 'impact':return section('قياس الأثر التعليمي من السجلات الأصلية','<p>اتبع نتائج الشعب ومؤشرات التقدم والتغذية الراجعة من سجلاتها الفعلية، مع بقاء بيانات الطالب محمية. لا تُستنتج نسب تحسن من عدد الدروس أو المهام.</p>'+actions([button('tab','class_results','نتائج الشعب والتحليل'),button('tab','study_reports','التغذية الراجعة والعلاج والإثراء'),button('tab','students','تقويم الطالب الفردي'),button('tab','official_register','الدرجات الأصلية'),button('tab','companion_register','السجل المصاحب')]))+section('أهداف قياس الأثر',recordList(goals))+section('إحصاءات نور',actions([button('select','noor','عرض المؤشرات الموثقة لمنصة نور')]));
 case 'achievement':return section('الإنجازات المسجلة بحالة مكتمل',recordList([...goals,...initiatives].filter(completed),'لا توجد أهداف أو مبادرات مسجلة بحالة مكتمل في هذا الاختيار. لا يُحتسب العمل منجزًا دون تحقق من حالته.')+actions([button('work','goals','تحديث حالة أهداف إجادة'),button('work','initiatives','تحديث المبادرات')]))+section('الشواهد والتكريم',recordList([...goals,...initiatives].filter(x=>clean(x.body?.evidence)))+actions([button('home','honor','لوحة الشرف'),button('tab','hub_print','الشهادات والتقارير'),button('select','library','مكتبة الشواهد')]));
 case 'library':return section('مكتبة مصادر التعلم',recordList(r(['resource']))+actions([button('work','resources','إضافة مصدر أو شاهد'),button('route','library','المكتبة العامة'),button('route','audio','مكتبة الوسائط')]))+section('بنك الاختبارات والملفات المرتبطة',recordList(r(['exam_resource']))+actions([button('work','exams','إدارة الاختبارات'),button('route','work','أوراق العمل والمرفقات')]))+section('أرشيف التحضير والشواهد',recordList(lesson)+actions([button('tab','lesson_preparation','الدروس المحفوظة'),button('select','noor','فهرس أرشيف نور'),button('tab','content','سجل الموارد التعليمية')]))+section('أهداف إجادة وشواهد المبادرات',recordList([...goals,...initiatives].filter(x=>clean(x.body?.evidence))));
 default:return '';
 }
}
function countsFor(id,arr){
 if(id==='noor')return isOwnerArchive()&&filterTerm!=='2'?num(archive.counts.preparations)+' تحضيرًا • '+num(archive.counts.virtual_lessons)+' حصة مجدولة':'أرشيف الفصل الأول';
 if(!ready())return 'يُحمّل من المصدر';
 const n=keys=>kind(arr,...keys).length;
 const counts={responsibility:n(['motto','annual_plan','term_plan']),tasks:n(['annual_plan','term_plan','egada_goal']),teaching:n(['lesson_plan','exam_resource']),activities:arr.filter(plannedActivities).length,initiatives:n(['initiative']),development:arr.filter(professional).length,impact:n(['egada_goal']),achievement:arr.filter(completed).length,library:n(['resource','exam_resource'])};
 if(declared()&&id==='initiatives')return num(window.AfaqProfessionalIndicators167.counts.initiative)+' مبادرات · إفادة المعلم';
 if(declared()&&id==='activities')return num(window.AfaqProfessionalIndicators167.noor.class_activities)+' أنشطة · إفادة المعلم';
 return counts[id]>0?num(counts[id])+(id==='achievement'?' مكتمل':id==='activities'?' تحضيرًا يتضمن نشاطًا':' سجلًا مرتبطًا'):(['tasks','impact','achievement','initiatives'].includes(id)?'قيد التقييم':'قيد التوثيق');
}
function panelMarkup(){
 if(!selected)return '';
 const d=tabs.find(t=>t.id===selected);if(!d)return '';
 return '<div class="pf-expanded" id="pf-detail-'+d.id+'" data-pf-panel="'+d.id+'"><header class="pf-expanded-head"><div><h3>'+esc(d.icon+' '+d.title)+'</h3><p>'+esc(d.desc)+'</p></div><button type="button" class="pf-close" data-pf-close>طي التفاصيل ×</button></header>'+panelBody(d.id,records())+'</div>';
}
function resetContext(){if(lastToken!==auth.token){lastToken=auth.token;selected='';filterTerm='all';query=''}}
function renderPortfolio(){
 if(!access())return '';
 resetContext();const arr=records(true),loaded=ready(),period=arr.filter(r=>filterTerm==='all'||!r.semester||String(r.semester)===filterTerm);
 const general=[['سجلات مهنية موحدة',period.length],['التحاضير المحفوظة في آفاق',kind(period,'lesson_plan').length]];
 const d=declared()?window.AfaqProfessionalIndicators167:null;
 const declaredMarkup=d?'<div class="pf-noor-metrics">'+[['الخطة السنوية',d.counts.annual_plan],['الخطة الفصلية',d.counts.term_plan],['المبادرات',d.counts.initiative],['حصص استخدام مصادر التعلم',d.counts.resource],['مصادر الاختبارات',d.counts.exam_resource],['الدروس بحسب تحاضير نور',d.counts.custom_lesson],['الحصص الافتراضية المجدولة',archive.counts.virtual_lessons]].map(([label,value],i)=>metric(label,num(value),i===5||i===6?'أرشيف نور':'إفادة المعلم')).join('')+'</div><p class="pf-note">'+esc(d.note)+'</p>':'';
 return '<section class="pf-portfolio" dir="rtl" aria-labelledby="pf-title"><header class="pf-banner"><img src="assets/afaq-math-mark.svg?v=153" alt="شعار أكاديمية آفاق" width="88" height="88"><div><h2 id="pf-title">ملف الأداء والإنجاز المهني الذكي</h2><p lang="en" dir="ltr">Smart Teacher Professional Performance &amp; Achievement Portfolio</p><span>الأستاذ سعيد بن جمعة البريكي • 1MA4 • مدرسة الحسين بن علي للتعليم الأساسي</span></div><strong class="pf-brand" dir="ltr">ACEA-DESE</strong></header>'+
 '<div class="pf-topbar"><div class="pf-years"><label>العام الدراسي <select data-pf-year'+(ssState.loading?' disabled':'')+'>'+['2025/2026','2026/2027','2027/2028','2028/2029'].map(y=>'<option value="'+y+'"'+(ssState.year===y?' selected':'')+'>'+y+'</option>').join('')+'</select></label><label>الفصل <select data-pf-term><option value="all"'+(filterTerm==='all'?' selected':'')+'>العام كاملًا</option><option value="1"'+(filterTerm==='1'?' selected':'')+'>الأول</option><option value="2"'+(filterTerm==='2'?' selected':'')+'>الثاني</option></select></label><label>بحث في تفاصيل السجلات <input type="search" data-pf-query value="'+esc(query)+'" placeholder="ابحث بعنوان العمل"></label></div><div class="pf-toolbar"><button type="button" data-pf-refresh>تحديث السجلات</button><button type="button" data-pf-print>معاينة التقرير المهني / PDF</button></div></div>'+
 '<div class="pf-summary">'+general.map(([label,value])=>metric(label,loaded?positive(value):'—','من سجل آفاق الأصلي')).join('')+(isOwnerArchive()&&filterTerm!=='2'?metric('تحاضير نور الموثقة',num(archive.counts.preparations),'أرشيف 26 ديسمبر 2026'):'')+'</div>'+declaredMarkup+
 (window.AfaqLessonMedia183?.card?.()||'')+
 (window.AfaqEvidence165?.markup?.(arr,loaded,filterTerm)||'')+
 '<div class="pf-heading"><h3>بوابات الملف المهني</h3><p>اختر الأيقونة لعرض التفاصيل والسجلات والشواهد؛ ترتبط جميع الأدوات بمصادرها الأصلية.</p></div>'+
 '<div class="pf-grid">'+tabs.map(d=>'<button type="button" class="pf-tile pf-'+d.color+'" data-pf-category="'+d.id+'" aria-expanded="'+String(selected===d.id)+'" aria-controls="pf-detail-'+d.id+'"><span class="pf-icon" aria-hidden="true">'+d.icon+'</span><span class="pf-tile-copy"><strong>'+esc(d.title)+'</strong><span>'+esc(d.desc)+'</span><small>'+esc(countsFor(d.id,records()))+'</small></span><span class="pf-chevron" aria-hidden="true">⌄</span></button>').join('')+'</div>'+
 '<div class="pf-detail-host">'+panelMarkup()+'</div>'+
 '<div class="pf-egada"><div><h3>أهداف الأداء الفردي — إجادة والمبادرات</h3><p>مراجعة الأهداف والمؤشرات والشواهد وحالة التنفيذ في السجل الأصلي، دون احتساب العمل مرتين.</p><p>إجادة : '+esc(loaded?positive(kind(period,'egada_goal').length,'قيد التقييم'):'قيد التقييم')+' | '+['قيد التنفيذ','مكتمل','يحتاج متابعة'].map(st=>esc(st+' : '+positive(period.filter(x=>['egada_goal','initiative'].includes(x.record_type)&&clean(x.body?.status)===st).length,'قيد التقييم'))).join(' • ')+'</p></div>'+button('work','goals','فتح أهداف إجادة')+'</div>'+
 '<p class="pf-privacy">السجلات المهنية مرتبطة بصلاحيات الحساب الأصلية. يمكن مراجعة تقرير مهني موجز قبل إرساله للمشرف أو مدير المدرسة؛ لا تُعرض بيانات الطلبة الفردية في التقرير.</p></section>';
}
function updatePanel(scroll=false){
 const root=document.querySelector('.pf-portfolio');if(!root||!access())return;
 root.querySelectorAll('[data-pf-category]').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.pfCategory===selected)));
 const host=root.querySelector('.pf-detail-host');host.innerHTML=panelMarkup();
 if(scroll&&selected)host.scrollIntoView({block:'nearest',behavior:'smooth'});
}
function action(kind,target){
 if(!access())return;
 if(kind==='select'){selected=tabs.some(t=>t.id===target)?target:'';query='';const input=document.querySelector('[data-pf-query]');if(input)input.value='';updatePanel(true);return}
 if(kind==='record'){
  const row=records(true).find(r=>String(r.id)===target);if(!row)return;
  auth.section='staff_hub';if(Number(row.semester)===1||Number(row.semester)===2)ssState.term=Number(row.semester);ssChooseTeacherRecord(target);return;
 }
 if(kind==='work'&&['motto','goals','initiatives','annual','term','lessons','resources','exams'].includes(target)){
  auth.section='staff_hub';ssState.tab=target;ssState.editing=null;ssState.lessonDraft=null;route('dashboard',false);if(!ready()&&!ssState.loading)void ssLoadRecords();return;
 }
 if(kind==='tab'&&['lesson_preparation','official_register','students','class_results','study_reports','companion_register','hub_print','content'].includes(target)){
  auth.section=target;route('dashboard',false);hubLoadForTab(target);return;
 }
 if(kind==='route'&&['library','audio','work','academy_math','contests','adaptive'].includes(target)){route(target);return}
 if(kind==='home'){const map={honor:'.afaq-honor-board',community:'#afaq-community',other:'#afaq-other-initiatives'};if(!map[target])return;route('home',false);document.querySelector(map[target])?.scrollIntoView({block:'start',behavior:'smooth'});}
}
function printReport(){
 if(!access())return;
 if(!window.AfaqReport163){alert('لم تُحمّل وحدة معاينة التقرير. أعد تحميل الصفحة.');return}
 const loaded=ready(),arr=records(true).filter(r=>filterTerm==='all'||!r.semester||Number(r.semester)===Number(filterTerm));
 const counts=Object.fromEntries(Object.keys(types).map(t=>[t,loaded?arr.filter(r=>r.record_type===t).length:null]));
 const status_counts=Object.fromEntries(['مخطط','قيد التنفيذ','مكتمل','يحتاج متابعة'].map(st=>[st,loaded?arr.filter(r=>['egada_goal','initiative'].includes(r.record_type)&&clean(r.body?.status)===st).length:null]));
 window.AfaqReport163.preview({academic_year:ssState.year,term:filterTerm,as_of:new Date().toISOString(),total:loaded?arr.length:null,counts,status_counts});
}

document.addEventListener('click',ev=>{
 const e=ev.target.closest?.('[data-pf-category],[data-pf-close],[data-pf-action],[data-pf-refresh],[data-pf-print],[data-pf-enter]');
 if(!e)return;
 if(e.hasAttribute('data-pf-enter')){if(access()){window.afaqEnterTeacherWorkspace?.('overview');setTimeout(()=>document.querySelector('.pf-portfolio')?.scrollIntoView({block:'start',behavior:'smooth'}),0)}else location.href='teacher.html';return}
 if(!access()||!e.closest('.pf-portfolio'))return;
 if(e.hasAttribute('data-pf-category')){selected=selected===e.dataset.pfCategory?'':e.dataset.pfCategory;updatePanel(true)}
 else if(e.hasAttribute('data-pf-close')){const prev=selected;selected='';updatePanel();document.querySelector('[data-pf-category="'+prev+'"]')?.focus()}
 else if(e.hasAttribute('data-pf-action'))action(e.dataset.pfAction,e.dataset.pfTarget);
 else if(e.hasAttribute('data-pf-refresh')&&!ssState.loading){void ssLoadRecords(ssState.year)}
 else if(e.hasAttribute('data-pf-print'))printReport();
});
document.addEventListener('change',ev=>{
 const t=ev.target;if(!access()||!t.closest?.('.pf-portfolio'))return;
 if(t.matches('[data-pf163-noor-file]')){
 const file=t.files?.[0],host=t.closest('.pf163-connect')?.querySelector('[data-pf163-noor-preview]');
 if(!file||!host)return;
 if(file.size>100000){host.textContent='الملف أكبر من الحد المسموح (100 كيلوبايت).';return;}
 const token=auth.token;
 void file.text().then(raw=>{
  if(!access()||auth.token!==token||!host.isConnected)return;
  const v=JSON.parse(raw),keys=Object.keys(archive.counts);
  if(!v||v.year!==archive.year||v.semester!==archive.semester||!/^\d{4}-\d{2}-\d{2}$/.test(v.extracted)||!v.counts||typeof v.counts!=='object')throw Error();
  if(Object.keys(v.counts).some(k=>!keys.includes(k))||Object.keys(v).some(k=>!['year','semester','extracted','counts'].includes(k)))throw Error();
  const names={preparations:'التحاضير',units:'الوحدات',pdf_pages:'صفحات PDF',tasks:'المهام',task_questions:'أسئلة المهام',attachments:'المرفقات',videos:'الفيديوهات',exams:'الاختبارات',class_activities:'الأنشطة الصفية',game_references:'مراجع الألعاب',embedded_image_references:'مراجع الصور',lesson_link_references:'مراجع الروابط',virtual_lessons:'الحصص الافتراضية المجدولة',virtual_lessons_scheduled_minutes:'الزمن المجدول بالدقائق',virtual_lessons_recordings_available:'التسجيلات المتاحة'};
  const changes=Object.entries(v.counts).map(([k,val])=>{if(!Number.isSafeInteger(val)||val<0||val>10000000)throw Error();return names[k]+': '+num(archive.counts[k])+' ← '+num(val)+(val===archive.counts[k]?' (دون تغيير)':' (فرق '+(val-archive.counts[k])+')')});
  if(!changes.length)throw Error();
  host.textContent='معاينة فقط — تاريخ الملف '+v.extracted+'\n'+changes.join('\n')+'\nلم تُحفظ أو تُرسل البيانات إلى أي جهة.';
 }).catch(()=>{if(host.isConnected)host.textContent='ملف غير صالح. يجب أن يحتوي على مؤشرات رقمية معتمدة فقط، للفصل الأول 2026/2027.'});
 return;
 }
 if(t.matches('[data-pf-year]')&&['2025/2026','2026/2027','2027/2028','2028/2029'].includes(t.value)){ssState.year=t.value;ssState.loadedYear='';ssState.editing=null;ssState.lessonDraft=null;void ssLoadRecords()}
 else if(t.matches('[data-pf-term]')){filterTerm=['1','2'].includes(t.value)?t.value:'all';render()}
 else if(t.matches('[data-pf-query]')){query=clean(t.value).slice(0,180);updatePanel()}
});
document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target?.matches?.('[data-pf-query]')&&access()){ev.preventDefault();query=clean(ev.target.value).slice(0,180);updatePanel()}});
window.AfaqPortfolio162={render:renderPortfolio};
const home=hubHome;
hubHome=function(...args){
 const html=home.apply(this,args);if(typeof html!=='string'||html.includes('pf-public-entry'))return html;
 const t=document.createElement('template');t.innerHTML=html;const anchor=t.content.querySelector('.afaq-honor-board')||t.content.querySelector('.afaq-promo-area')||t.content.querySelector('.afaq-final-introduction');
 if(!anchor)return html;
 anchor.insertAdjacentHTML('afterend','<section class="pf-public-entry" dir="rtl"><div><h2>ملف الأداء والإنجاز المهني للمعلم</h2><p>الأعمال والمهام والمبادرات ومنصة نور والمكتبة المهنية في منظومة واحدة.</p></div>'+(access()?'<button type="button" data-pf-enter>فتح ملف المعلم 1MA4 ↗</button>':'<a href="teacher.html">دخول المعلم إلى ملفه المهني ↗</a>')+'</section>');return t.innerHTML;
};
if(state.page==='home'||(state.page==='dashboard'&&access()&&auth.section==='overview'))render();
})();
