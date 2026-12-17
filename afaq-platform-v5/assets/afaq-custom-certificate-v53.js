/* V5 independent, editable appreciation certificate. No database writes or student data storage. */
(function(){
'use strict';
if(typeof hubPrintCenter!=='function'||typeof hubPrintableList!=='function'||typeof canEdit!=='function')return;
const KEY='custom_appreciation';
const safe=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const defaults=window.AfaqCertificate.defaults;
let draft=defaults(),owner=null;
const allowed=()=>canEdit()&&state.page==='dashboard'&&['hub_print','official_register'].includes(auth.section);
const authorized=()=>canEdit()&&!!auth.token&&owner===auth.token;
const modal=()=>document.getElementById('ac53-dialog');
function session(){const t=auth.token||auth.user;if(owner!==t){draft=defaults();owner=t}}
const {paper,logoUrl,localLogo,savedLogo,LOGO_STORAGE}=window.AfaqCertificate;
const omanStyles=window.AfaqCertificate.css,logoStyles='';
const input=(label,key,max=100,req=false)=>'<label>'+safe(label)+'<input name="'+key+'" maxlength="'+max+'" '+(req?'required ':'')+'value="'+safe(draft[key])+'"></label>';
const select=(key,options)=>'<select name="'+key+'">'+options.map(([v,t])=>'<option value="'+v+'"'+(draft[key]===v?' selected':'')+'>'+t+'</option>').join('')+'</select>';
function editor(){
 const roster=Array.isArray(auth.students)?auth.students:[], choices=roster.map((s,i)=>({i,name:s.full_name||s.display_name||'',section:s.class_name||''})).filter(s=>s.name);
 return '<style>'+omanStyles+logoStyles+'</style><section id="ac53-editor" class="hub-main ac53-editor" dir="rtl"><h2>شهادة تقدير مخصصة — القالب العُماني</h2><p>أنشئ شهادة لأي نشاط أو مشاركة أو إنجاز دون الارتباط بالدرجات. جميع البيانات قابلة للتعديل.</p><form id="ac53-form"><div class="ac53-fields">'+
 (choices.length?'<label class="ac53-wide">اختيار طالب من القائمة المحمّلة (اختياري)<select id="ac53-roster"><option value="">إدخال يدوي</option>'+choices.map(s=>'<option value="'+s.i+'">'+safe(s.name)+(s.section?' — '+safe(s.section):'')+'</option>').join('')+'</select></label>':'')+
 input('عنوان الشهادة','title',70,true)+input('اسم الطالب / الطالبة','name',100,true)+input('الصف والشعبة (اختياري)','section',60)+input('النشاط أو الإنجاز','activity',120,true)+
 '<label class="ac53-wide">عبارة التقدير (نص حر)<textarea name="reason" maxlength="450">'+safe(draft.reason)+'</textarea></label>'+
 '<fieldset class="ac53-logo-fields"><legend>شعار المدرسة / الصورة العلوية اليمنى (اختياري)</legend><label>رابط الصورة المباشر (HTTPS)<input name="schoolLogoUrl" type="url" maxlength="2048" placeholder="https://example.org/logo.png" value="'+safe(draft.schoolLogoUrl)+'"></label>'+input('الوصف أسفل الصورة (اختياري)','schoolLogoCaption',120)+'<button type="button" data-ac53="clear-logo" class="hub-secondary">إزالة الصورة والوصف</button><label>إرفاق شعار المدرسة من الجهاز (JPG أو PNG أو WebP)<input id="ac53-logo-file" type="file" accept="image/jpeg,image/png,image/webp"></label><button type="button" data-ac53="save-local-logo" class="hub-secondary">حفظ الصورة المرفقة كخيار جاهز</button><button type="button" data-ac53="use-local-logo" class="hub-secondary">استخدام شعار المدرسة المحفوظ</button><button type="button" data-ac53="forget-local-logo" class="hub-secondary">حذف الشعار المحفوظ من الجهاز</button><small>أرفق صورة من جهازك أو استخدم رابط HTTPS. يمكن حفظ صورة الشعار فقط في هذا المتصفح لاستخدامها لاحقًا. لا تُحفظ بيانات الطلاب ولا تُرفع الصورة إلى قاعدة البيانات. اترك الخيارات فارغة لطباعة الشهادة بلا شعار.</small><span class="ac53-logo-status" role="status"></span></fieldset>'+
 input('الوزارة (اختياري)','ministry',90)+input('المدرسة / الجهة','school',100)+input('اسم المنصة أو الجهة المانحة','issuer',90)+
 '<label>التاريخ<input type="date" name="date" value="'+safe(draft.date)+'"></label>'+input('العام الدراسي','year',30)+
 input('الصفة الأولى','sign1',60)+input('اسم الموقّع الأول','name1',100)+input('الصفة الثانية','sign2',60)+input('اسم الموقّع الثاني','name2',100)+
 '<label>ألوان التصميم'+select('theme',[['gold','القالب العُماني الأصلي'],['blue','أزرق'],['green','أخضر وذهبي']])+'</label><label>اتجاه الورق'+select('orientation',[['landscape','A4 أفقي'],['portrait','A4 عمودي']])+'</label></div>'+
 '<div class="ac53-actions"><button type="submit" class="hub-primary">طباعة الشهادة / حفظ PDF</button><button type="button" data-ac53="preview" class="hub-secondary">معاينة الشهادة</button><button type="button" data-ac53="word" class="hub-secondary">تصدير Word</button><button type="button" data-ac53="reset" class="hub-secondary">شهادة جديدة / مسح البيانات</button></div></form><p class="ac53-hint">هذه شهادة تحفيزية قابلة للتعبئة؛ لا تُعد شهادة درجات رسمية. لا تُحفظ بيانات الشهادة في قاعدة البيانات، وتبقى المسودة في هذه الجلسة فقط.</p><div id="ac53-preview" class="ac53-preview" aria-live="polite">'+paper(draft,true)+'</div></section>';
}
function read(){if(!authorized())return false;const f=document.getElementById('ac53-form');if(!f)return false;const d=new FormData(f);for(const k of Object.keys(draft)){if(d.has(k))draft[k]=String(d.get(k)).trim()}if(draft.schoolLogoUrl)draft.schoolLogoData='';if(!palette[draft.theme])draft.theme='gold';draft.orientation=draft.orientation==='portrait'?'portrait':'landscape';return true}
function preview(){if(!read())return;const area=document.getElementById('ac53-preview');if(area)area.innerHTML=paper(draft,true);const status=modal()?.querySelector('.ac53-logo-status');if(status)status.textContent=draft.schoolLogoUrl&&!logoUrl(draft.schoolLogoUrl)?'أدخل رابط صورة مباشرًا يبدأ بـ https:// أو اتركه فارغًا.':localLogo(draft.schoolLogoData)?'الشعار المرفق جاهز للمعاينة والطباعة.':''}
function valid(){if(!read())return false;const f=document.getElementById('ac53-form');if(!f.reportValidity())return false;if(draft.schoolLogoUrl&&!logoUrl(draft.schoolLogoUrl)){alert('رابط شعار المدرسة غير صالح. استخدم رابط HTTPS مباشرًا أو اتركه فارغًا.');return false;}if(!draft.title||!draft.name||!draft.activity){alert('أدخل عنوان الشهادة واسم الطالب والنشاط.');return false}return true}
function printCert(){if(valid())window.AfaqCertificate.print(draft);}
function word(){
 if(!valid())return;
 const blob=new Blob(['\ufeff','<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>'+omanStyles+logoStyles+'</style></head><body>'+paper(draft)+'</body></html>'],{type:'application/msword;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='شهادة-تقدير.doc';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
/* Keep the editor outside #app. It is not destroyed by background page render.
   Local listeners prevent generic navigation handlers from receiving editing events. */
async function attachLocalLogo(file,d,form){
 const status=d.querySelector('.ac53-logo-status');
 if(!file)return;
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024){status.textContent='اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز 10 ميغابايت.';return}
 const ticket=Symbol();d._logoTicket=ticket;status.textContent='جارٍ تجهيز الصورة…';
 try{
  const img=await createImageBitmap(file);let data;
  try{const ratio=Math.min(1,650/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height);data=canvas.toDataURL('image/png');if(!localLogo(data))data=canvas.toDataURL('image/jpeg',0.9)}finally{img.close()}
  if(!authorized()||modal()!==d||d._logoTicket!==ticket)return;
  if(!localLogo(data))throw Error('invalid image');
  form.elements.namedItem('schoolLogoUrl').value='';draft.schoolLogoUrl='';draft.schoolLogoData=data;preview();
 }catch{if(modal()===d&&d._logoTicket===ticket)status.textContent='تعذر قراءة الصورة؛ اختر ملف صورة صالحًا.'}
}
function closeEditor(){const d=modal();if(!d)return;if(d.open)d.close();d.remove()}
function openEditor(){
 if(!allowed())return;
 session();if(!authorized())return;
 let d=modal();if(d?.open){d.focus();return}
 if(d)d.remove();
 d=document.createElement('dialog');d.id='ac53-dialog';d.dir='rtl';d.setAttribute('aria-label','إدارة شهادة التقدير العُمانية');
 d.innerHTML='<div class="ac53-top"><strong>إدارة شهادة التقدير — القالب العُماني</strong><button type="button" data-ac53="close">العودة إلى مركز الطباعة</button></div>'+editor();
 document.body.appendChild(d);
 const form=d.querySelector('#ac53-form');
 const stop=e=>e.stopPropagation();
 for(const type of ['keydown','keyup','keypress','pointerdown','pointerup','mousedown','mouseup','focusin','focusout'])d.addEventListener(type,stop);
 d.addEventListener('input',e=>{e.stopPropagation();if(e.target.closest('#ac53-form'))preview()});
 d.addEventListener('change',e=>{e.stopPropagation();if(!authorized()){closeEditor();return}if(e.target.id==='ac53-logo-file'){void attachLocalLogo(e.target.files?.[0],d,form);return}if(e.target.name==='schoolLogoUrl')d._logoTicket=null;if(e.target.id==='ac53-roster'&&e.target.value!==''){const s=auth.students?.[Number(e.target.value)];if(s){form.elements.namedItem('name').value=s.full_name||s.display_name||'';form.elements.namedItem('section').value=s.class_name||''}}preview()});
 form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();if(authorized())printCert()});
 d.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();const fields=[...form.querySelectorAll('input,textarea,select')];fields[fields.indexOf(e.target)+1]?.focus()}});
 d.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-ac53]');if(!b)return;if(b.dataset.ac53==='close'){read();closeEditor()}else if(!authorized()){closeEditor()}else if(b.dataset.ac53==='clear-logo'){d._logoTicket=null;draft.schoolLogoData='';form.elements.namedItem('schoolLogoUrl').value='';form.elements.namedItem('schoolLogoCaption').value='';d.querySelector('#ac53-logo-file').value='';preview()}else if(b.dataset.ac53==='save-local-logo'){read();const status=d.querySelector('.ac53-logo-status');const data=localLogo(draft.schoolLogoData);if(!data){status.textContent='أرفق شعار المدرسة من جهازك أولًا.';return}try{localStorage.setItem(LOGO_STORAGE,data);status.textContent='حُفظ شعار المدرسة في هذا المتصفح كخيار جاهز.'}catch{status.textContent='تعذر حفظ الصورة في المتصفح؛ يمكنك استخدامها في هذه الجلسة.'}}else if(b.dataset.ac53==='use-local-logo'){const data=savedLogo(),status=d.querySelector('.ac53-logo-status');if(!data){status.textContent='لا يوجد شعار محفوظ؛ أرفق الصورة أولًا.';return}d._logoTicket=null;form.elements.namedItem('schoolLogoUrl').value='';draft.schoolLogoUrl='';draft.schoolLogoData=data;preview()}else if(b.dataset.ac53==='forget-local-logo'){try{localStorage.removeItem(LOGO_STORAGE);d.querySelector('.ac53-logo-status').textContent='أزيل خيار الشعار المحفوظ من هذا المتصفح؛ يمكنك إزالة الشعار الحالي أيضًا.'}catch{d.querySelector('.ac53-logo-status').textContent='تعذر حذف الشعار المحفوظ.'}}else if(b.dataset.ac53==='preview'){preview();d.querySelector('#ac53-preview')?.scrollIntoView({block:'nearest'})}else if(b.dataset.ac53==='word')word();else if(b.dataset.ac53==='reset'){if(!confirm('مسح بيانات الطالب والنشاط وبدء شهادة جديدة مع الاحتفاظ بشعار المدرسة؟'))return;draft={...defaults(),schoolLogoUrl:draft.schoolLogoUrl,schoolLogoCaption:draft.schoolLogoCaption,schoolLogoData:draft.schoolLogoData};closeEditor();openEditor()}});
 d.addEventListener('cancel',e=>{e.preventDefault();read();closeEditor()});
 d.showModal();
}
/* Launch the original Oman appreciation certificate with the saved A result and rank. */
window.afaqOpenAPointsCertificate=function(row){
 if(!allowed()||auth.section!=='official_register'||!row||!Number.isInteger(row.net)||row.net<0||row.net>100)return false;
 session();if(!authorized())return false;
 if(draft.name&&!confirm('استبدال بيانات مسودة الشهادة الحالية بنتيجة الطالب المختار؟'))return false;
 closeEditor();
 const logo={schoolLogoUrl:draft.schoolLogoUrl,schoolLogoCaption:draft.schoolLogoCaption,schoolLogoData:draft.schoolLogoData};
 draft={...defaults(),...logo,name:String(row.name||'').slice(0,100),section:String(row.section||'').slice(0,80),activity:'التميز في نقاط A — الفصل الدراسي '+(row.term===2?'الثاني':'الأول'),reason:('تقديرًا لمشاركته الفاعلة وجهوده المتميزة. صافي نقاط A: '+row.net+' من 100. الترتيب في الشعبة: '+row.classRank+' من '+row.classCount+'، والترتيب بين الشعب الثلاث: '+row.allRank+' من '+row.allCount+' (بين الطلاب ذوي الرصد المحفوظ).').slice(0,450)};
 openEditor();return !!modal()?.open;
};
const oldList=hubPrintableList;
hubPrintableList=function(){const list=oldList();return canEdit()?[[KEY,'شهادة تقدير مخصصة — القالب العُماني','تعبئة حرة لأي نشاط'],...list]:list};
const oldCenter=hubPrintCenter;
hubPrintCenter=function(){const result=oldCenter();if(!canEdit())return result;session();return result.replace('<section class="hub-main"><h2>اختيار محتوى للطباعة</h2>','<section class="hub-main"><h2>شهادة تقدير مخصصة — القالب العُماني</h2><p>افتح محررًا مستقلًا ثابتًا لتعبئة الشهادة ومعاينتها وطباعتها، دون إعادة تحميل الصفحة.</p><button type="button" class="hub-primary" data-ac53-launch>فتح محرر شهادة التقدير</button></section><section class="hub-main"><h2>اختيار محتوى للطباعة</h2>')};
const oldPaper=hubPaper;
hubPaper=function(){if(allowed()&&hub.printChosen===KEY)return '<p>افتح محرر شهادة التقدير لتعديل جميع البيانات ومعاينة التصميم العُماني.</p><button type="button" class="hub-primary" data-ac53-launch>فتح محرر شهادة التقدير</button>';return oldPaper()};
const oldPrint=hubPdfPrint;hubPdfPrint=function(){if(allowed()&&hub.printChosen===KEY)return openEditor();return oldPrint()};
const oldWord=hubExportWord;hubExportWord=function(){if(allowed()&&hub.printChosen===KEY)return openEditor();return oldWord()};
const oldRender=render;
render=function(){if(modal()&&!authorized())closeEditor();return oldRender.apply(this,arguments)};
document.addEventListener('click',e=>{if(e.target.closest('#portalLogout')){closeEditor();draft=defaults();owner=null;return}if(e.target.closest('[data-ac53-launch]')){e.preventDefault();openEditor()}});
document.addEventListener('change',e=>{if(allowed()&&e.target.id==='hubPrintSource'&&e.target.value===KEY)openEditor()});
})();