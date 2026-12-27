/* Managed six-category honor board. Public student details require guardian consent. */
(function(){
'use strict';
if(typeof hubHome!=='function'||typeof staffPanel!=='function'||typeof hubCall!=='function')return;
const C=['academic','a_plus','rising','afaq','noor','math_club'];
const icons=['🏅','🌟','🚀','🏆','💻','🔢'];
const labels=['المتفوقون دراسيًا','المتفوقون في A+','النجوم الصاعدون','المتفوقون في منصة آفاق','المتفوقون في منصة نور','النجوم البارزون في جماعة الرياضيات'];
const descriptions=['تفوق دراسي وتحصيل متميز','المشاركة والتفاعل الإيجابي','الإصرار والتقدم المستمر','إنجازات وتحديات أكاديمية آفاق التعليمية الشاملة','الواجبات والتعلم في منصة نور','المبادرات والابتكار الرياضي'];
const HONOR_TITLE='لوحة الشرف — نجوم أكاديمية آفاق التعليمية الشاملة',HONOR_SUBTITLE='نحتفي بالتميز العلمي والسلوكي والمبادرة والابتكار';
const stateHonor={settings:{title:HONOR_TITLE,subtitle:HONOR_SUBTITLE,image_url:''},categories:[],entries:[],admin:[],loaded:false,loading:false,working:false,error:'',message:'',selected:'academic',editing:null,automatic:{academic:[],a_plus:[]},automaticCounts:{},visibility:{mode:'hidden',allowed:false},serverOffset:0,publicLoaded:false};
const openCategories=new Set();
const PREVIEW_LIMIT=6,EMPTY_SLOTS=5;
/* Migrate the old stock wording without overriding supervisor-authored titles or descriptions. */
const honorTitle=()=>!stateHonor.settings.title||stateHonor.settings.title==='لوحة الشرف — نجوم آفاق الرياضيات'?HONOR_TITLE:stateHonor.settings.title;
const honorSubtitle=()=>{const s=String(stateHonor.settings.subtitle||'');return !s||['نحتفي بالتميز والعطاء','نحتفي بالتميز العلمي والسلوكي والمبادرة والإبداع','نحتفي بالتميز العلمي والسلوكي والمبادرة والابتكار'].includes(s.replace(/[\u064B-\u065F\u0670]/g,''))?HONOR_SUBTITLE:s;};
/* Preserve supervisor-authored custom descriptions; expand the original stock descriptions. */
const honorBriefs=[
 'نكرّم الطلاب المتميزين في التحصيل الدراسي والفهم والتطبيق وحل المسائل الرياضية.',
 'نحتفي بالمشاركة الصفية والمبادرات والسلوك الإيجابي وفق نقاط A+ المرصودة.',
 'نبرز الطلاب الذين يحققون تقدمًا ملموسًا وتحسنًا مستمرًا ويتجاوزون التحديات بالمثابرة.',
 'نكرّم المتميزين في التعلم والتدريبات والأنشطة والتحديات عبر أكاديمية آفاق.',
 'نبرز المتفوقين في أداء الأنشطة والتكليفات والمشاركة في منصة نور.',
 'نكرّم الأعضاء البارزين في تنفيذ المهام والقيادة والمبادرات والابتكار الرياضي.'
];
const legacyBriefs=[
 'تفوق في التحصيل والدراسة وحل المسائل الرياضية',
 'تميّز في المشاركة والمبادرات والنقاط الإيجابية',
 'طلاب يتقدمون باستمرار ويتجاوزون التحديات',
 'إنجاز في التعلم والتدريب والتحديات عبر أكاديمية آفاق التعليمية الشاملة',
 'مشاركة وتميّز في أنشطة وتكليفات منصة نور',
 'مبادرات وقيادة وابتكار في جماعة الرياضيات'
];
function honorBrief(c,i){
 const normal=s=>String(s||'').trim().replace(/[\u064B-\u065F\u0670]/g,'').replace(/[.،؛]+$/,'').trim();
 const description=normal(c.description);
 return !description||[descriptions[i],legacyBriefs[i]].some(x=>normal(x)===description)?honorBriefs[i]:c.description;
}
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const supervisor=()=>auth.user?.role==='supervisor'&&Boolean(auth.token);
const https=u=>{try{const v=new URL(String(u||''));return v.protocol==='https:'&&v.hostname.length>2&&!v.username&&!v.password}catch{return false}};
const category=code=>stateHonor.categories.find(x=>x.category_code===code)||{category_code:code,title:labels[C.indexOf(code)],description:descriptions[C.indexOf(code)]};
const students=(code,admin=false)=>(admin?stateHonor.admin:stateHonor.entries).filter(x=>x.category_code===code).sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity)||a.sort_order-b.sort_order||a.id-b.id);
const gradeAccess=()=>!!auth.token&&['supervisor','supervisor_assistant','teacher'].includes(auth.user?.role);
const portrait=(url,name)=>https(url)?'<img loading="lazy" decoding="async" src="'+e(url)+'" alt="'+e(name)+'">':'<span aria-hidden="true">🎓</span>';
/* V86: illustrated, non-identifying student avatars. Never imply a real likeness. */
function honorAvatar(student){
 const palette=[['#e0edf9','#255d88','#bca15e'],['#e5f2e6','#356b61','#b79b53'],['#ede5f8','#63518d','#c39a55'],['#f9e9da','#9b633f','#b78c46'],['#e1f2f2','#286c78','#b89a57'],['#f7e8ef','#8b526e','#bb9b58']];
 let hash=0;for(const ch of String(student.student_name||student.id||''))hash=(Math.imul(hash,31)+ch.codePointAt(0))>>>0;
 const [bg,ink,gold]=palette[hash%palette.length];
 return '<svg class="honor-avatar-art" viewBox="0 0 160 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="صورة رمزية توضيحية، ليست صورة الطالب الحقيقية"><rect width="160" height="180" rx="14" fill="'+bg+'"/><circle cx="80" cy="75" r="52" fill="#fff" opacity=".55"/><path d="M16 176c3-40 26-59 64-59s61 19 64 59" fill="'+ink+'"/><circle cx="80" cy="79" r="30" fill="'+ink+'"/><path d="M39 63 80 44l41 19-41 19z" fill="'+gold+'" stroke="#fff" stroke-width="2"/><path d="M57 73v10c13 10 33 10 46 0V73" fill="'+gold+'"/><path d="M120 64v23" stroke="'+gold+'" stroke-width="3" stroke-linecap="round"/><circle cx="120" cy="90" r="4" fill="'+gold+'"/><path d="m70 118 10 12 10-12" fill="none" stroke="#fff" stroke-width="3"/><circle cx="80" cy="145" r="12" fill="'+gold+'" stroke="#fff" stroke-width="2"/><path d="m80 138 2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="#fff"/></svg>';
}
function studentCard(s,index=0){
 if(!s)return '<article class="honor-person honor-empty"><div class="honor-portrait">'+portrait('','')+'</div>'+
 '<strong>اسم الطالب</strong><p>مساحة للنبذة عن تفوق الطالب وإنجازه</p>'+
 '<div class="honor-quote"><b>رؤيتي وكلمتي</b><span>مساحة لكلمة الطالب</span></div>'+
 '<div class="honor-quote"><b>نصيحتي لزملائي</b><span>مساحة لنصيحته</span></div></article>';
 const rank=Number.isInteger(s.rank)&&s.rank>0?s.rank:null;const order=rank??index+1;const badge='<span class="honor-rank honor-rank-'+Math.min(order,4)+'" title="'+(rank?'المركز الفعلي':'ترتيب العرض')+'"><b>'+e(order)+'</b><small>'+(rank?'المركز':'العرض')+'</small></span>';
 return '<article class="honor-person"><div class="honor-portrait">'+badge+(https(s.image_url)?portrait(s.image_url,'صورة '+s.student_name):honorAvatar(s))+'</div>'+(!https(s.image_url)?'<small class="honor-avatar-caption">صورة رمزية توضيحية</small>':'')+
 '<strong>'+e(s.student_name)+'</strong>'+(s.achievement?'<p>'+e(s.achievement)+'</p>':'')+
 (s.student_message?'<div class="honor-quote"><b>رؤيتي وكلمتي</b><span>'+e(s.student_message)+'</span></div>':'')+
 (s.advice?'<div class="honor-quote"><b>نصيحتي لزملائي</b><span>'+e(s.advice)+'</span></div>':'')+'<div class="honor-card-actions"><button type="button" data-honor-cert="'+Number(s.id)+'">طباعة شهادة التقدير</button>'+(rank&&gradeAccess()?'<button type="button" data-honor-basis="'+Number(s.id)+'">متابعة الدرجات الفعلية</button>':'')+'</div></article>';
}
const openNow=()=>{const v=stateHonor.visibility,t=Date.now()+stateHonor.serverOffset;return stateHonor.publicLoaded&&v.allowed&&(v.mode==='public'||(v.mode==='scheduled'&&t>=Date.parse(v.public_from)&&t<Date.parse(v.public_until)))};
const omanDate=val=>val?new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',dateStyle:'medium',timeStyle:'short'}).format(new Date(val)):'';
const omanInput=val=>val?new Date(Date.parse(val)+4*3600000).toISOString().slice(0,16):'';
/* Only entries returned by the authorized public endpoint are used here. */
function publicHonorStudents(code,allowed){
 return allowed?students(code).filter(s=>s.student_name&&s.published!==false&&s.guardian_consent!==false):[];
}
function honorList(arr){
 return '<ol class="honor-preview-names" aria-label="أسماء الطلاب المكرمين">'+arr.slice(0,PREVIEW_LIMIT).map((s,index)=>{
  const rank=Number.isInteger(s.rank)&&s.rank>0?s.rank:index+1;
  return '<li><span class="honor-preview-rank" title="'+(Number.isInteger(s.rank)&&s.rank>0?'المركز الفعلي':'ترتيب العرض')+'">'+e(rank)+'</span><strong>'+e(s.student_name)+'</strong></li>';
 }).join('')+'</ol>';
}
function honorVacancy(index){
 return '<article class="honor-person honor-vacancy" aria-label="بطاقة شاغرة '+(index+1)+'"><div class="honor-vacancy-symbol" aria-hidden="true">☆</div><strong>مكان شاغر</strong><p>بانتظار اعتماد طالب للتكريم</p></article>';
}
function board(){
 const allowed=openNow(),v=stateHonor.visibility;
 const sets=C.map((code,i)=>({code,i,c:category(code),arr:publicHonorStudents(code,allowed)}));
 const title=honorTitle(),stockTitle=title===HONOR_TITLE;
 const academyEmblem=(side,alt)=>'<div class="honor-head-image honor-academy-emblem honor-emblem-'+side+'"><img src="assets/afaq-math-mark.svg?v=153" alt="'+alt+'" width="158" height="158"></div>';
 return '<section class="afaq-honor-board honor-layout-v158 honor-layout-v159 honor-layout-v160 honor-layout-v161" dir="rtl" aria-label="لوحة الشرف لطلاب أكاديمية آفاق التعليمية الشاملة">'+
 '<header class="honor-head">'+
 '<div class="honor-brand-row">'+
 academyEmblem('right','شعار أكاديمية آفاق التعليمية الشاملة')+
 '<div class="honor-language honor-language-ar" dir="rtl" lang="ar">'+
 '<h2 class="honor-main-title">'+e(stockTitle?'لوحة الشرف':title)+'</h2>'+
 (stockTitle?'<div class="honor-academy-name">أكاديمية آفاق التعليمية الشاملة</div><div class="honor-academy-specialty">للتميز الرقمي والتعليم الذكي</div>':'')+
 '</div>'+
 '<div class="honor-star-center"><div class="honor-gold-star"><span>نجوم</span></div><strong lang="en" dir="ltr" class="honor-brand-acronym">ACEA-DESE</strong></div>'+
 '<div class="honor-language honor-language-en" dir="ltr" lang="en">'+
 '<div class="honor-main-title">Honor Roll</div>'+
 '<div class="honor-academy-name">Afaq Comprehensive Educational Academy</div><div class="honor-academy-specialty">for Digital Excellence and Smart Education</div></div>'+
 academyEmblem('left','')+'</div>'+
 '<div class="honor-heading-message"><span class="honor-academy-motto">تعليم شامل، ابتكار مستدام، مستقبل ذكي</span><strong class="honor-pride-line">طلاب نفخر بهم</strong><p>'+e(honorSubtitle())+'</p></div>'+
 (https(stateHonor.settings.image_url)||supervisor()?'<div class="honor-heading-tools">'+
 (https(stateHonor.settings.image_url)?'<div class="honor-head-image honor-custom-emblem">'+portrait(stateHonor.settings.image_url,'صورة لوحة الشرف المعتمدة')+'</div>':'')+
 (supervisor()?'<button type="button" data-honor-admin>⚙️ إدارة لوحة الشرف والأذونات</button>':'')+'</div>':'')+'</header>'+
 (allowed?'<div class="honor-controls"><button type="button" data-honor-toggle-all="open">فتح جميع الخانات</button><button type="button" data-honor-toggle-all="close">طي جميع الخانات</button>'+
 '<small>'+(v.mode==='scheduled'?'متاحة حتى '+e(omanDate(v.public_until))+' بتوقيت السلطنة':'العرض متاح')+'</small></div>':
 '<p class="honor-closed honor-board-status" role="status">'+(!stateHonor.publicLoaded?'جارٍ التحقق من إذن العرض…':'عرض أسماء الطلاب غير متاح حاليًا؛ يحدد المشرف فترة الإتاحة.')+'</p>')+
 '<div class="honor-six">'+sets.map(({code,i,c,arr})=>{
  const expanded=openCategories.has(code)&&allowed;
  const openLabel='عرض بطاقات المتفوقين ('+arr.length+')';
  return '<article class="honor-category honor-preview-tile honor-theme-'+(i+1)+'" data-honor-tile="'+code+'">'+
   '<header class="honor-tile-head"><span class="honor-fold-icon" aria-hidden="true">'+icons[i]+'</span><div><h3>'+e(c.title)+'</h3><p>'+e(honorBrief(c,i))+'</p></div></header>'+
   (allowed?(arr.length?honorList(arr):'<p class="honor-category-empty">لا توجد أسماء معتمدة للنشر حاليًا.</p>')+
    '<button type="button" class="honor-preview-toggle" data-honor-fold="'+code+'" aria-expanded="'+String(expanded)+'" aria-controls="honor-panel-'+code+'" data-honor-open-label="'+e(openLabel)+'"><span class="honor-toggle-label">'+
    e(expanded?'طي بطاقات المتفوقين':openLabel)+
    '</span><span class="honor-fold-arrow" aria-hidden="true">⌄</span></button>':'')+
   '</article>';
 }).join('')+'</div>'+
 (allowed?'<div class="honor-expanded-list">'+sets.map(({code,i,c,arr})=>{
  const expanded=openCategories.has(code),vacancies=Math.max(0,EMPTY_SLOTS-arr.length);
  return '<section class="honor-expanded-panel honor-theme-'+(i+1)+'" id="honor-panel-'+code+'" data-honor-panel="'+code+'" aria-label="'+e(c.title)+'"'+(expanded?'':' hidden')+'>'+
   '<header class="honor-expanded-head"><h3>'+icons[i]+' '+e(c.title)+' <span>('+arr.length+')</span></h3><button type="button" data-honor-close="'+code+'">طي بطاقات المتفوقين ×</button></header>'+
   '<div class="honor-people">'+arr.map(studentCard).join('')+Array.from({length:vacancies},(_,index)=>honorVacancy(index)).join('')+'</div></section>';
 }).join('')+'</div>':'')+
 '<p class="honor-consent-public">تُنشر بيانات الطلاب وصورهم وكلماتهم بعد اعتماد المشرف وتوثيق موافقة ولي الأمر، خلال فترة الإتاحة.</p></section>';
}

const oldHome=hubHome;
hubHome=function(...args){
 const html=oldHome.apply(this,args);if(!html||html.includes('afaq-honor-board'))return html;
 const doc=document.createElement('div');doc.innerHTML=html;
 const anchor=doc.querySelector('.afaq-promo-area')||doc.querySelector('.afaq-final-introduction')||doc.querySelector('.hub-banner');
 if(!anchor)return html;anchor.insertAdjacentHTML('afterend',board());return doc.innerHTML;
};
function imageFields(data){
 return '<div class="honor-image-fields">'+(https(data.image_url)?'<img class="honor-preview" src="'+e(data.image_url)+'" alt="معاينة الصورة">':'')+
 '<label>رفع صورة من الجهاز JPG أو PNG أو WebP — أقصى حجم 3 ميجابايت<input type="file" name="upload" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"></label>'+
 '<label>أو رابط الصورة المباشر (https://)<input type="url" name="external" maxlength="900" value="'+e(data.external_image_url||data.emblem_url||'')+'" placeholder="https://example.com/image.jpg"></label>'+
 '<label class="honor-check"><input type="checkbox" name="remove">حذف الصورة الحالية</label>'+
 '<input type="hidden" name="image_path" value="'+e(data.image_path||data.emblem_path||'')+'"></div>';
}
function adminForm(){
 const s=stateHonor.settings,code=stateHonor.selected,current=stateHonor.editing!==null?stateHonor.admin.find(x=>x.id===stateHonor.editing):null;
 const optionList=C.map(v=>'<option value="'+v+'"'+((current?.category_code||code)===v?' selected':'')+'>'+e(category(v).title)+'</option>').join('');
 return '<div class="honor-admin-forms">'+
 '<form class="honor-form" id="honorSettings"><h3>عنوان لوحة الشرف والصورة المجاورة له</h3>'+
 '<label>عنوان اللوحة<input name="title" type="text" required maxlength="140" value="'+e(honorTitle())+'"></label>'+
 '<label>وصف اللوحة<textarea name="subtitle" maxlength="300">'+e(honorSubtitle())+'</textarea></label>'+
 imageFields({...s,image_url:s.image_url})+
 '<button type="submit" class="honor-save">حفظ عنوان وصورة لوحة الشرف</button></form>'+
 '<form class="honor-form" id="honorStudent"><h3>'+(current?'تعديل بيانات الطالب':'إضافة طالب مكرم')+'</h3>'+
 '<label>القسم<select name="category_code">'+optionList+'</select></label>'+
 '<label>اسم الطالب<input type="text" name="student_name" maxlength="150" required value="'+e(current?.student_name||'')+'"></label>'+
 '<label>نبذة عن تفوقه<textarea name="achievement" maxlength="800" placeholder="تصف إنجازه علميًا أو سلوكيًا">'+e(current?.achievement||'')+'</textarea></label>'+
 '<label>رؤيته وكلمته<textarea name="student_message" maxlength="750" placeholder="كلمة الطالب بنفسه">'+e(current?.student_message||'')+'</textarea></label>'+
 '<label>نصيحته لزملائه<textarea name="advice" maxlength="750" placeholder="نصيحتي لزملائي...">'+e(current?.advice||'')+'</textarea></label>'+
 imageFields(current||{})+
 '<label>ترتيبه في لوحته<input type="number" name="sort_order" min="0" max="100000" value="'+Number(current?.sort_order??(students(code,true).length+1)*10)+'"></label>'+
 '<div class="honor-consent"><label class="honor-check"><input type="checkbox" name="guardian_consent"'+(current?.guardian_consent?' checked':'')+'>'+
 ' أؤكد الحصول على موافقة ولي الأمر على نشر اسم الطالب وصورته وكلماته في صفحة عامة.</label>'+
 '<label class="honor-check"><input type="checkbox" name="published"'+(current?.published?' checked':'')+'>نشر البطاقة للزوار</label>'+
 '<small>دون موافقة ولي الأمر، يمكنك حفظ البطاقة مسودةً ولا تظهر للزوار.</small></div>'+
 '<div class="honor-form-buttons"><button type="submit" class="honor-save">حفظ بطاقة الطالب</button>'+
 '<button type="button" data-honor-cancel>بطاقة طالب جديد</button></div></form></div>';
}
function automaticList(code){
 if(!['academic','a_plus'].includes(code))return '';
 const rows=stateHonor.automatic[code]||[];
 return '<section class="honor-auto-list"><h4>المرشحون تلقائيًا — الفصل الأول</h4><p>'+(code==='academic'?'أعلى أربع مراتب بحسب نسبة الدرجات المرصودة، مع المتعادلين. النتيجة مرحلية حتى اكتمال ١٠٠ درجة.':'أعلى أربعة طلاب بحسب مجموع A+ الأول والثاني، مع المتعادلين.')+'</p>'+ (rows.length?rows.map((x,i)=>'<div><b>'+e(x.rank)+' — '+e(x.student_name)+'</b> <small>'+e(x.class_name)+' | '+(code==='academic'?Number(x.score).toFixed(1)+'٪ ('+e(x.raw)+' / '+e(x.max)+')'+(x.complete?' — مكتمل':' — مرحلي'):e(x.score)+' / 100')+'</small><button type="button" data-honor-auto="'+code+'" data-honor-index="'+i+'">تجهيز بطاقة وموافقة</button></div>').join(''):'<p>لا توجد درجات كافية للترشيح.</p>')+'</section>';
}
function visibilityForm(){
 const v=stateHonor.visibility;
 const modes=[['scheduled','إظهار خلال فترة محددة'],['public','إظهار مستمر'],['hidden','إخفاء']];
 return '<form id="honorVisibility" class="honor-form honor-period"><h3>أذونات ظهور لوحة الشرف</h3><p>التحكم في فترة ظهور جميع الفئات للزوار. لا يغيّر هذا موافقات نشر بيانات الطلاب.</p><label>حالة الإتاحة<select name="mode">'+modes.map(([k,t])=>'<option value="'+k+'"'+(v.mode===k?' selected':'')+'>'+t+'</option>').join('')+'</select></label><div class="honor-period-dates"><label>بداية الإذن (بتوقيت السلطنة)<input type="datetime-local" name="public_from" value="'+e(omanInput(v.public_from))+'"></label><label>نهاية الإذن (بتوقيت السلطنة)<input type="datetime-local" name="public_until" value="'+e(omanInput(v.public_until))+'"></label></div><div class="honor-period-presets"><button type="button" data-honor-days="1">يوم واحد</button><button type="button" data-honor-days="2">يومان</button><button type="button" data-honor-days="3">٣ أيام</button><button type="button" data-honor-days="7">أسبوع</button></div><p>الحالة الحالية: '+(v.allowed?'مسموح':'غير متاح')+'</p><button type="submit" class="honor-save">حفظ فترة الإذن</button></form>';
}
function adminPage(){
 if(!supervisor())return '<p class="notice">إدارة لوحة الشرف متاحة للمشرف الرئيسي فقط.</p>';
 return '<div class="container honor-admin" dir="rtl">'+(typeof hubStaffNav==='function'?hubStaffNav():'')+
 '<div class="honor-admin-intro"><h2>🏆 إدارة لوحة الشرف</h2><p>ست فئات، تعرض كل فئة أول ستة أسماء معتمدة عند سريان الإذن، ويمكن فتح جميع البطاقات عند الحاجة. يمكنك تعديل الصور والأسماء والنبذات وكلمات الطلاب، أو إزالة البطاقات.</p>'+
 '<button type="button" data-honor-reload>تحديث السجلات</button>'+
 (stateHonor.message?'<p class="honor-feedback" role="status">'+e(stateHonor.message)+'</p>':'')+
 (stateHonor.error?'<p class="honor-error" role="alert">'+e(stateHonor.error)+'</p>':'')+'</div>'+
 (!stateHonor.loaded?'<p>جارٍ تحميل بيانات لوحة الشرف...</p>':
 visibilityForm()+adminForm()+'<div class="honor-admin-categories">'+C.map((code,i)=>{
  const cat=category(code),arr=students(code,true);
  return '<section class="honor-admin-category"><h3>'+icons[i]+' '+e(cat.title)+'</h3>'+
  '<form data-honor-cat="'+code+'" class="honor-cat-form">'+
  '<label>عنوان هذه اللوحة<input name="title" required maxlength="130" value="'+e(cat.title)+'"></label>'+
  '<label>وصفها<input name="description" maxlength="260" value="'+e(cat.description)+'"></label>'+
  '<button type="submit">حفظ عنوان اللوحة</button></form>'+
  automaticList(code)+'<button type="button" data-honor-add="'+code+'">＋ إضافة طالب لهذه اللوحة</button>'+
  '<div class="honor-admin-students">'+(arr.length?arr.map(x=>
   '<div><span>'+e(x.student_name)+' <small>'+(x.published&&x.guardian_consent?'منشور':'مسودة')+'</small></span>'+
   '<button type="button" data-honor-edit="'+Number(x.id)+'">تعديل</button>'+
   '<button type="button" data-honor-delete="'+Number(x.id)+'">حذف</button></div>').join(''):
   '<p>لا توجد بطاقات محفوظة بعد.</p>')+'</div></section>';
 }).join('')+'</div>')+'</div>';
}
const oldStaff=staffPanel;
staffPanel=function(...args){return auth.section==='honor_board'?adminPage():oldStaff.apply(this,args)};
async function loadPublic(){
 try{
  const d=await hubCall('honor_board_public');
  stateHonor.settings={...stateHonor.settings,...(d.settings||{})};
  stateHonor.categories=d.categories||[];stateHonor.entries=d.entries||[];stateHonor.automaticCounts=d.automatic_counts||{};stateHonor.visibility=d.visibility||{mode:'hidden',allowed:false};stateHonor.serverOffset=Date.parse(stateHonor.visibility.server_now||new Date().toISOString())-Date.now();stateHonor.publicLoaded=true;
  if(state.page==='home')render();
 }catch(err){stateHonor.publicLoaded=false;stateHonor.entries=[];stateHonor.error='تعذر تحميل بيانات لوحة الشرف.';if(state.page==='home')render();}
}
async function loadAdmin(){
 if(!supervisor()||stateHonor.loading)return;
 stateHonor.loading=true;
 try{
  const d=await hubCall('honor_board_admin',{},auth.token);
  stateHonor.settings={...stateHonor.settings,...(d.settings||{})};
  stateHonor.categories=d.categories||[];stateHonor.admin=d.entries||[];stateHonor.automatic=d.automatic||{academic:[],a_plus:[]};stateHonor.automaticCounts=d.automatic_counts||{};
  stateHonor.visibility=d.visibility||{mode:'hidden',allowed:false};stateHonor.loaded=true;stateHonor.error='';
 }catch(err){stateHonor.error='تعذر تحميل لوحة الشرف: '+err.message}
 finally{stateHonor.loading=false;if(state.page==='dashboard'&&auth.section==='honor_board')render()}
}
function openBoardAdmin(){
 if(!supervisor())return;
 auth.section='honor_board';route('dashboard');
 if(!stateHonor.loaded)loadAdmin();
}
async function encodeImage(file){return new Promise((resolve,reject)=>{
 const reader=new FileReader();reader.onerror=()=>reject(Error('تعذر قراءة الصورة'));
 reader.onload=()=>resolve(String(reader.result||'').split(',')[1]||'');
 reader.readAsDataURL(file);
})}
async function uploadedImage(form,kind){
 let path=String(form.elements.image_path?.value||''),external=String(form.elements.external?.value||'').trim();
 if(form.elements.remove?.checked){path='';external=''}
 if(external&&!https(external))throw Error('اكتب رابط صورة صحيحًا يبدأ بـ https://');
 const file=form.elements.upload?.files?.[0];
 if(file){
  if(file.size>3145728||file.size<100||!['image/jpeg','image/png','image/webp'].includes(file.type))
   throw Error('الصورة المقبولة JPG أو PNG أو WebP بحجم لا يزيد على 3 ميجابايت.');
  const res=await hubCall('honor_board_image_upload',{
   filename:file.name,mime:file.type,kind,base64:await encodeImage(file)},auth.token);
  path=res.image_path;external='';
 }else if(external)path='';
 return {path,external};
}
async function save(form,action,payload){
 if(!supervisor()||stateHonor.working)return;
 stateHonor.working=true;stateHonor.error='';stateHonor.message='';
 form.querySelectorAll('button').forEach(b=>b.disabled=true);
 try{
  await hubCall(action,payload,auth.token);
  stateHonor.message='✓ تم الحفظ بنجاح.';
  stateHonor.editing=null;
  await Promise.all([loadAdmin(),loadPublic()]);
 }catch(err){stateHonor.error='تعذر الحفظ: '+err.message}
 finally{stateHonor.working=false;if(state.page==='dashboard'&&auth.section==='honor_board')render()}
}
async function saveSettings(form){
 const f=new FormData(form),title=String(f.get('title')||'').trim();
 if(title.length<2)return window.alert('عنوان لوحة الشرف مطلوب.');
 try{
  const img=await uploadedImage(form,'emblems');
  await save(form,'honor_board_settings_save',{title,subtitle:String(f.get('subtitle')||''),emblem_path:img.path,emblem_url:img.external});
 }catch(err){stateHonor.error=err.message;render()}
}
async function saveStudent(form){
 const f=new FormData(form),published=f.has('published'),guardian_consent=f.has('guardian_consent');
 if(published&&!guardian_consent)return window.alert('لا يمكن نشر الطالب إلا بعد التحقق من موافقة ولي الأمر.');
 const data={category_code:String(f.get('category_code')),student_name:String(f.get('student_name')||'').trim(),
 achievement:String(f.get('achievement')||''),student_message:String(f.get('student_message')||''),
 advice:String(f.get('advice')||''),sort_order:Number(f.get('sort_order')||100),
 guardian_consent,published};
 if(data.student_name.length<2)return window.alert('أدخل اسم الطالب.');
 if(stateHonor.editing!==null)data.id=stateHonor.editing;
 try{
  const img=await uploadedImage(form,'students');
  data.image_path=img.path;data.external_image_url=img.external;
  await save(form,'honor_board_entry_save',data);
 }catch(err){stateHonor.error=err.message;render()}
}
async function remove(id){
 if(!supervisor()||stateHonor.working||!window.confirm('حذف بطاقة الطالب من لوحة الشرف؟ لن تُمسّ درجاته أو سجلاته المدرسية.'))return;
 stateHonor.working=true;stateHonor.error='';
 try{
  await hubCall('honor_board_entry_delete',{id},auth.token);
  stateHonor.editing=null;stateHonor.message='✓ حُذفت بطاقة الطالب من لوحة الشرف.';
  await Promise.all([loadAdmin(),loadPublic()]);
 }catch(err){stateHonor.error='تعذر الحذف: '+err.message}
 finally{stateHonor.working=false;render()}
}
function printHonor(s){
 if(!s||!openNow())return alert('انتهت فترة إتاحة لوحة الشرف.');
 const rank=Number.isInteger(s.rank)&&s.rank>0?'المركز '+s.rank:'';
 window.AfaqCertificate.print({...window.AfaqCertificate.defaults(),name:s.student_name,section:s.class_name||'',activity:category(s.category_code).title,reason:[rank,s.achievement||'تقديرًا لتميزه وإنجازه','شهادة تقدير صفية من لوحة الشرف، وليست شهادة نتائج رسمية.'].filter(Boolean).join('\n')});
}
async function showHonorBasis(id){
 if(!gradeAccess())return alert('تفاصيل الدرجات متاحة للمعلم والمشرف فقط.');
 const token=auth.token;let d;
 try{d=await hubCall('honor_board_basis',{id},token)}catch(err){return alert('تعذر فتح تفاصيل الاحتساب: '+err.message)}
 if(token!==auth.token||!gradeAccess())return;
 const b=d.basis,g=b.grades||{};
 const fields=[['oral_1','شفوي ١',5],['oral_2','شفوي ٢',5],['homework_1','واجب ١',5],['homework_2','واجب ٢',5],['question_1','سؤال ١',5],['question_2','سؤال ٢',5],['exam_1','اختبار ١',10],['exam_2','اختبار ٢',10],['project','مشروع',10],['final_exam','اختبار نهائي',40]];
 const dlg=document.createElement('dialog');dlg.className='honor-basis-dialog';dlg.dir='rtl';
 dlg.innerHTML='<header><h2>تفاصيل الاحتساب — '+e(b.student_name)+'</h2><button type="button" data-honor-basis-close>إغلاق</button></header><p>'+e(b.class_name)+' • الفصل '+e(b.term)+' • '+e(b.year)+'</p><p><b>المركز '+e(b.rank)+'</b> — '+e(category(b.category_code).title)+'</p>'+
 (b.category_code==='academic'?'<p>التحصيل: '+e(b.raw)+' / '+e(b.max)+' — '+Number(b.score).toFixed(2)+'٪ '+(b.complete?'(مكتمل من ١٠٠)':'(مرحلي، وفق المرصود فقط)')+'</p>':'<p>مجموع A+ : '+e(b.score)+' / ١٠٠</p>')+
 '<table><thead><tr><th>عنصر التقويم</th><th>الدرجة المرصودة</th><th>الحد الأعلى</th></tr></thead><tbody>'+fields.map(([k,n,m])=>'<tr><td>'+e(n)+'</td><td>'+e(g[k]??'غير مرصود')+'</td><td>'+m+'</td></tr>').join('')+'<tr><td>A+ الأول</td><td>'+e(g.a_plus_points??'غير مرصود')+'</td><td>50</td></tr><tr><td>A+ الثاني</td><td>'+e(g.a_plus_second??'غير مرصود')+'</td><td>50</td></tr></tbody></table><p>حالة السجل: '+(g.status==='approved'?'معتمد':'غير معتمد / مرحلي')+'</p><p>المصدر: سجل درجات الرياضيات الأصلي. نقاط A+ لا تدخل في التحصيل الدراسي.</p><button type="button" data-honor-progress>فتح ملف تقدم الطالب والمرفقات</button>';
 document.body.append(dlg);dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.querySelector('[data-honor-basis-close]').onclick=()=>dlg.close();dlg.querySelector('[data-honor-progress]').onclick=()=>{if(auth.token!==token||!gradeAccess())return;dlg.close();if(typeof window.afaqOpenProgress==='function')window.afaqOpenProgress(b.student_id,b.term,'profile');else alert('ملف التقدم غير متاح في هذه الواجهة.');};dlg.showModal();
}
function bind(){
 document.querySelectorAll('[data-honor-cert]').forEach(b=>b.addEventListener('click',()=>printHonor(stateHonor.entries.find(x=>x.id===Number(b.dataset.honorCert)))));
 document.querySelectorAll('[data-honor-basis]').forEach(b=>b.addEventListener('click',()=>void showHonorBasis(Number(b.dataset.honorBasis))));
 const setFold=(code,on)=>{
  if(!C.includes(code)||!openNow())return;
  const button=document.querySelector('[data-honor-fold="'+code+'"]'),panel=document.getElementById('honor-panel-'+code);
  if(!button||!panel)return;
  if(on)openCategories.add(code);else openCategories.delete(code);
  button.setAttribute('aria-expanded',String(on));button.querySelector('.honor-toggle-label').textContent=on?'طي بطاقات المتفوقين':button.dataset.honorOpenLabel;
  panel.hidden=!on;
 };
 document.querySelectorAll('[data-honor-fold]').forEach(b=>b.addEventListener('click',()=>{const code=b.dataset.honorFold,on=b.getAttribute('aria-expanded')!=='true';setFold(code,on);if(on)document.getElementById('honor-panel-'+code)?.scrollIntoView({block:'nearest',behavior:'instant'});}));
 document.querySelectorAll('[data-honor-close]').forEach(b=>b.addEventListener('click',()=>{const code=b.dataset.honorClose;setFold(code,false);document.querySelector('[data-honor-fold="'+code+'"]')?.focus({preventScroll:true});}));
 document.querySelectorAll('[data-honor-toggle-all]').forEach(b=>b.addEventListener('click',()=>{if(!openNow())return;const open=b.dataset.honorToggleAll==='open';if(!open)openCategories.clear();C.forEach(code=>setFold(code,open));}));
 const vf=document.getElementById('honorVisibility');
 if(vf){
  const sync=()=>{const on=vf.elements.mode.value==='scheduled';vf.elements.public_from.required=on;vf.elements.public_until.required=on;vf.querySelector('.honor-period-dates').hidden=!on;};vf.elements.mode.onchange=sync;sync();
  vf.querySelectorAll('[data-honor-days]').forEach(b=>b.addEventListener('click',()=>{const today=new Date(Date.now()+stateHonor.serverOffset+4*3600000).toISOString().slice(0,10);vf.elements.mode.value='scheduled';vf.elements.public_from.value=today+'T00:00';vf.elements.public_until.value=new Date(Date.parse(today+'T00:00Z')+Number(b.dataset.honorDays)*86400000).toISOString().slice(0,16);sync();}));
  vf.addEventListener('submit',ev=>{ev.preventDefault();const f=new FormData(vf);void save(vf,'honor_board_visibility_save',{mode:f.get('mode'),public_from:f.get('public_from'),public_until:f.get('public_until')});});
 }

 document.querySelectorAll('[data-honor-admin]').forEach(x=>x.addEventListener('click',openBoardAdmin));
 document.querySelectorAll('[data-honor-reload]').forEach(x=>x.addEventListener('click',loadAdmin));
 document.getElementById('honorSettings')?.addEventListener('submit',ev=>{ev.preventDefault();saveSettings(ev.currentTarget)});
 document.getElementById('honorStudent')?.addEventListener('submit',ev=>{ev.preventDefault();saveStudent(ev.currentTarget)});
 document.querySelectorAll('[data-honor-cat]').forEach(x=>x.addEventListener('submit',ev=>{
  ev.preventDefault();const f=new FormData(ev.currentTarget);save(ev.currentTarget,'honor_board_category_save',
   {category_code:ev.currentTarget.dataset.honorCat,title:String(f.get('title')||''),description:String(f.get('description')||'')});
 }));
 document.querySelectorAll('[data-honor-auto]').forEach(b=>b.addEventListener('click',()=>{
  const code=b.dataset.honorAuto,x=(stateHonor.automatic[code]||[])[Number(b.dataset.honorIndex)];if(!x||!supervisor())return;
  stateHonor.selected=code;const prior=stateHonor.admin.find(r=>r.category_code===code&&r.student_name===x.student_name);stateHonor.editing=prior?.id??null;render();
  const f=document.getElementById('honorStudent');if(f){f.elements.student_name.value=x.student_name;if(!prior)f.elements.achievement.value=code==='academic'?'تميز في التحصيل الدراسي':'تميز في المشاركة الصفية A+';f.scrollIntoView({behavior:'smooth'});}
 }));
 document.querySelectorAll('[data-honor-add]').forEach(x=>x.addEventListener('click',()=>{
  stateHonor.selected=x.dataset.honorAdd;stateHonor.editing=null;render();
  document.getElementById('honorStudent')?.scrollIntoView({behavior:'smooth'});
 }));
 document.querySelectorAll('[data-honor-edit]').forEach(x=>x.addEventListener('click',()=>{
  const s=stateHonor.admin.find(v=>v.id===Number(x.dataset.honorEdit));if(!s)return;
  stateHonor.editing=s.id;stateHonor.selected=s.category_code;render();
  document.getElementById('honorStudent')?.scrollIntoView({behavior:'smooth'});
 }));
 document.querySelectorAll('[data-honor-delete]').forEach(x=>x.addEventListener('click',()=>remove(Number(x.dataset.honorDelete))));
 document.querySelectorAll('[data-honor-cancel]').forEach(x=>x.addEventListener('click',()=>{stateHonor.editing=null;render()}));
}
const oldAttach=attach;
attach=function(...args){oldAttach.apply(this,args);bind()};
let lastHomeRefresh=Date.now(),lastHonorPage=state.page;
const honorRender=render;render=function(...args){const before=lastHonorPage;lastHonorPage=state.page;const result=honorRender.apply(this,args);if(state.page==='home'&&before!=='home'&&Date.now()-lastHomeRefresh>10000){lastHomeRefresh=Date.now();void loadPublic();}return result;};
const oldTab=hubLoadForTab;
hubLoadForTab=function(id,...args){
 if(id==='honor_board'){if(supervisor()&&!stateHonor.loaded)loadAdmin();return}
 return oldTab.call(this,id,...args);
};
setInterval(()=>{if(state.page==='home'&&stateHonor.publicLoaded&&stateHonor.visibility.allowed&&!openNow()){stateHonor.entries=[];stateHonor.visibility.allowed=false;openCategories.clear();render();}if(state.page==='home'&&Date.now()-lastHomeRefresh>=60000){lastHomeRefresh=Date.now();void loadPublic();}},5000);
loadPublic();
})();