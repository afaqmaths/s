/* V163 — independent director report, offline report preview and Noor synchronization status. */
(function(){
'use strict';
const archive=window.AfaqNoorArchive162;
const es=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=new Intl.NumberFormat('ar-OM');
const n=x=>Number.isSafeInteger(Number(x))&&Number(x)>=0?nf.format(Number(x)):'غير متاح';
const labels={motto:'ميثاق المعلم',annual_plan:'الخطط السنوية',term_plan:'الخطط الفصلية',lesson_plan:'تحاضير آفاق',egada_goal:'أهداف إجادة',initiative:'المبادرات المسجلة',resource:'مصادر التعلم',exam_resource:'مصادر الاختبارات',custom_lesson:'الدروس المضافة'};
const states=['قيد التنفيذ','مكتمل','يحتاج متابعة'];
const declared=d=>window.AfaqProfessionalIndicators167?.active(d.academic_year,d.term)===true;
const formatCount=(v,empty='قيد التوثيق')=>Number.isSafeInteger(v)&&v>0?n(v):empty;
const termLabel=t=>t==='1'?'الفصل الأول':t==='2'?'الفصل الثاني':'العام الدراسي كاملًا';
const dt=t=>{try{return new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',dateStyle:'long',timeStyle:'short'}).format(new Date(t))}catch{return 'غير متاح'}};
const noorAvailable=d=>archive&&d.academic_year===archive.year&&d.term!=='2';
const noorRows=d=>{const c=archive.counts,extra=declared(d)&&window.AfaqProfessionalIndicators167.noor;return [
 ['التحاضير الأصلية',c.preparations],['الوحدات الدراسية',c.units],['صفحات التحضير (PDF)',c.pdf_pages],['المهام والواجبات الإلكترونية',c.tasks],['الأسئلة في المهام',c.task_questions],['المرفقات المفهرسة',c.attachments],['الفيديوهات المفهرسة',c.videos],['الاختبارات'+(extra?' — إفادة المعلم':''),extra?extra.exams:c.exams],['الأنشطة الصفية'+(extra?' — إفادة المعلم':' المفهرسة'),extra?extra.class_activities:c.class_activities],['مراجع الألعاب',c.game_references],['الحصص الافتراضية المجدولة',c.virtual_lessons],['إجمالي الزمن المجدول',n(c.virtual_lessons_scheduled_minutes)+' دقيقة'],['التسجيلات المتاحة عند الاستخراج',formatCount(c.virtual_lessons_recordings_available,'لم يتضمن الأرشيف تسجيلات')]
 ]};
const rows=d=>{
 const rows=[['إجمالي السجلات المهنية الموثقة في آفاق',d.total]];
 const m=declared(d)?window.AfaqProfessionalIndicators167.counts:null;
 for(const [k,label] of Object.entries(labels)){
  if(k==='egada_goal')continue;
  if(m&&Object.hasOwn(m,k)){
   const title=k==='resource'?'الحصص التي استُخدمت فيها مصادر التعلم — إفادة المعلم':k==='custom_lesson'?'الدروس — بحسب تحاضير نور':label+' — إفادة المعلم';
   rows.push([title,m[k]]);
  }else rows.push([label,d.counts?.[k]]);
 }
 if(noorAvailable(d))rows.push(['الحصص الافتراضية المجدولة — أرشيف نور',archive.counts.virtual_lessons]);
 return rows;
};
const statusRows=d=>[
 ['أهداف إجادة',formatCount(d.counts?.egada_goal,'قيد التقييم')],
 ...states.map(s=>[s,formatCount(d.status_counts?.[s],'قيد التقييم')]),
 ...(d.status_counts?.['مخطط']>0?[['مخطط',d.status_counts['مخطط']]]:[])
];
const declaredNote=d=>declared(d)?'<p class="note">'+es(window.AfaqProfessionalIndicators167.note)+' العدد الخاص بالدروس مستند إلى تحاضير نور الأصلية ، ولا يُضاف إليها مرة أخرى .</p>':'';
const noorNote=d=>declared(d)?'<p class="note">الأعداد المحدثة للاختبارات والأنشطة بإفادة المعلم ؛ يظل أرشيف ٢٦ ديسمبر مستقلاً (المفهرس عند الاستخراج: '+n(archive.counts.exams)+' اختبارات و'+n(archive.counts.class_activities)+' نشاط) .</p>':'';
const table=(items)=>'<table><tbody>'+items.map(([k,v])=>'<tr><th scope="row">'+es(k)+'</th><td>'+es(v==null?'قيد التوثيق':typeof v==='number'?formatCount(v):v)+'</td></tr>').join('')+'</tbody></table>';
function liveNoorSection(d){
 const s=window.AfaqTools164?.getNoorSnapshot?.(d.academic_year,d.term);
 if(!s)return '';
 const labels={preparations:'التحاضير',units:'الوحدات',pdf_pages:'صفحات التحضير',tasks:'المهام',task_questions:'أسئلة المهام',attachments:'المرفقات',videos:'الفيديوهات',exams:'الاختبارات',class_activities:'الأنشطة',game_references:'مراجع الألعاب',embedded_image_references:'مراجع الصور',lesson_link_references:'مراجع الروابط',virtual_lessons:'الحصص الافتراضية المجدولة',virtual_lessons_scheduled_minutes:'المدة المجدولة بالدقائق',virtual_lessons_recordings_available:'التسجيلات المتاحة'};
 return '<section><h2>مؤشرات نور من الاستعلام المباشر — الفصل '+es(s.semester)+'</h2><p>تاريخ إصدار المصدر: '+es(dt(s.extracted))+' . بيانات مجمعة من الربط المعتمد، مستقلة عن الأرشيف السابق ولا تُجمع معه.</p>'+table(Object.entries(s.counts).filter(([k])=>labels[k]).map(([k,v])=>[labels[k],v]))+'</section>';
}
function reportBody(d){
 const ev=window.AfaqEvidence165?.reportCounts?.(d.academic_year,d.term);
 const evSection=ev?'<h3>الشواهد المرفقة حسب صلاحية الحساب</h3>'+table(Object.entries(labels).map(([k,v])=>[v,ev[k]]))+'<p class="note">أعداد الشواهد مستقلة عن عدد السجلات؛ يرجع المدير للشواهد المصرح بمشاركتها من حسابه في آفاق.</p>':'<p class="note">يمكن تحديث الشواهد في مركز استكمال المؤشرات قبل إعداد التقرير. يفتح المدير الشواهد المشتركة من حسابه المستقل في آفاق.</p>';
 return '<header class="report-head"><div class="brand">أكاديمية آفاق التعليمية الشاملة للتميز الرقمي والتعليم الذكي<br><span lang="en" dir="ltr">Afaq Comprehensive Educational Academy for Digital Excellence and Smart Education — ACEA-DESE</span></div><h1>التقرير المهني للأداء والإنجاز</h1><p>مقدم إلى الفاضل مدير مدرسة الحسين بن علي للتعليم الأساسي</p><strong>الأستاذ سعيد بن جمعة بن عبدالله البريكي — معلم الرياضيات</strong><p>الصف السادس — الشعب ٤ ، ٥ ، ٦ | العام '+es(d.academic_year)+' | '+es(termLabel(d.term))+'</p><small>تاريخ مراجعة المصدر: '+es(dt(d.as_of))+'</small></header>'+
 '<section><h2>الملخص التنفيذي</h2><p>يوثق هذا التقرير الأعمال المهنية والتعليمية للمعلم، ويجمع مؤشرات التخطيط والتحضير والتقويم والمبادرات من سجلات أكاديمية آفاق، مع عرض مستقل للأعمال المفهرسة في منصة نور. ويُقصد به دعم المتابعة الإدارية وتيسير مراجعة الشواهد دون الحاجة إلى استخدام حساب المعلم أو كشف بيانات الطلاب الفردية.</p>'+
 (d.total==null?'<p class="note">لم تُحمّل سجلات آفاق عند إعداد التقرير؛ لم تُحوّل القيم غير المتاحة إلى أصفار.</p>':'<div class="summary"><div><strong>'+formatCount(d.total)+'</strong> سجل مهني موثق في آفاق</div><div><strong>'+formatCount(d.counts?.lesson_plan)+'</strong> تحضير في آفاق</div>'+(noorAvailable(d)?'<div><strong>'+n(archive.counts.preparations)+'</strong> تحضير في أرشيف نور</div><div><strong>'+n(archive.counts.tasks)+'</strong> مهمة إلكترونية في نور</div>':'')+'</div>')+'</section>'+
 '<section><h2>١ . مؤشرات الأداء المهني في آفاق</h2>'+table(rows(d))+declaredNote(d)+'<p class="note">تُستبعد النماذج الاسترشادية والسجلات المؤرشفة؛ يمثّل إجمالي السجلات حجم التوثيق فقط ، ولا تُجمع المؤشرات المختلفة لإنتاج إجمالي جديد .</p>'+evSection+'</section>'+
 '<section><h2>٢ . متابعة أهداف إجادة والمبادرات حسب الحالة</h2>'+table(statusRows(d))+'<p class="note">تظل الحالة «قيد التقييم» إلى حين توثيقها . لا يُحتسب الهدف أو المبادرة منجزًا إلا عند تسجيل حالته «مكتمل» ، ولا تعني حالة التقييم ضعف الأداء .</p></section>'+
 (noorAvailable(d)?'<section><h2>٣ . الإنجازات في منصة نور — الفصل الأول</h2><p>المصدر الأساسي: أرشيف المعلم المستخرج بتاريخ ٢٦ ديسمبر ٢٠٢٦ ، مع مؤشرات محدثة مميزة بإفادة المعلم .</p>'+table(noorRows(d))+noorNote(d)+'<p class="note">هذه المؤشرات من الأرشيف السابق وليست استعلامًا حيًا؛ لا تعني الحصص المجدولة تنفيذها فعليًا، ولا تُجمع تحاضير آفاق ونور على أنها دروس فريدة. لم يتضمن المصدر أسماء المتفوقين أو درجاتهم، ولم تُرفق روابط أو تسجيلات خاصة.</p></section>':'<section><h2>٣ . منصة نور</h2><p>لا يوجد أرشيف موثق للفترة المختارة ؛ المؤشرات قيد التوثيق .</p></section>')+
 liveNoorSection(d)+'<section><h2>٤ . محاور المتابعة والتقويم المهني</h2><ul><li>التخطيط والتحضير: مراجعة تحاضير الدروس وأهداف التعلم وملاءمتها للمنهج.</li><li>التنفيذ التعليمي: النشاط الصفي والتعلم النشط وإدماج الأدوات الرقمية.</li><li>التقويم: الاختبارات والواجبات والتغذية الراجعة والعلاج والإثراء.</li><li>التطوير والابتكار: توثيق المبادرات والإنماء المهني وشواهد أهداف إجادة.</li><li>الأثر: يستكمل من نتائج التقويم والشواهد المعتمدة، لا من عدد الموارد وحده.</li></ul></section>'+
 '<section><h2>٥ . توصيات لاستكمال التوثيق</h2><ul><li>إرفاق شواهد تنفيذ الحصص الافتراضية والأنشطة والتحقق من حالتها.</li><li>تحديث سجلات المبادرات وأهداف إجادة والمكتبة المهنية.</li><li>اعتماد ربط مؤسسي آمن بمنصة نور وتحديد نطاق المزامنة والبيانات المسموح بها.</li></ul></section>'+
 '<footer class="report-footer"><div><b>الإعداد والإشراف</b><br>الأستاذ سعيد بن جمعة بن عبدالله البريكي</div><div><b>للمراجعة الإدارية</b><br>مدير المدرسة</div></footer><p class="note">تقرير توثيقي للمراجعة المهنية ، وليس اعتمادًا إداريًا أو بديلًا للسجلات الرسمية .</p>';
}
const reportStyle='*{box-sizing:border-box}body{background:#edf3f8;color:#193951;font:16px/1.7 Tahoma,Arial,sans-serif;margin:0;padding:24px}.report-page{width:min(100%,210mm);margin:auto;background:#fff;padding:24px;border:1px solid #c8d9e5}.report-head{text-align:center;border-bottom:3px solid #c9a25c;padding-bottom:13px}.brand{color:#20547c;font-weight:800;font-size:17px}.brand span{font-size:12px}.report-head h1{font-size:29px;color:#143752;margin:12px 0 5px}.report-head p{margin:5px 0}.report-head strong{display:block;color:#143752;font-size:20px}section{margin:18px 0}h2{font-size:20px;color:#174d71;border-bottom:1px solid #c6dce6;padding-bottom:5px;margin:10px 0}table{border-collapse:collapse;width:100%;margin:8px 0;break-inside:auto}tr{break-inside:avoid}th,td{border:1px solid #cadbe6;padding:5px 9px;text-align:right}th{width:76%;background:#f0f6fa;color:#234c68}td{font-weight:800;color:#153e61}.summary{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:12px 0}.summary div{background:#eef5fa;border:1px solid #c7dbe8;border-radius:8px;padding:9px}.summary strong{display:block;font-size:25px;color:#1b537a}.note{font-size:14px;color:#466477;border-inline-start:3px solid #c6a05b;padding-inline-start:9px}.report-footer{display:flex;justify-content:space-between;gap:20px;border-top:2px solid #c9a25c;padding-top:12px;margin-top:24px;color:#214f6f}.report-toolbar{display:flex;justify-content:center;gap:12px;margin-bottom:15px}.report-toolbar button{font:800 16px Tahoma,Arial,sans-serif;background:#24567b;color:white;border:0;border-radius:8px;padding:10px 18px;cursor:pointer}@media print{@page{size:A4;margin:13mm}body{background:white;padding:0;font-size:13px}.report-page{padding:0;border:0;width:auto}.report-toolbar{display:none}.report-head h1{font-size:23px}.summary strong{font-size:21px}.note{font-size:12px}h2{font-size:17px;break-after:avoid}th,td{padding:4px 8px}.report-footer{break-inside:avoid;display:flex!important}}';
function html(d,toolbar=false){return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>التقرير المهني — 1MA4</title><style>'+reportStyle+'</style></head><body>'+(toolbar?'<div class="report-toolbar"><button id="report-print">طباعة / حفظ PDF</button><button id="report-download">حفظ نسخة HTML مستقلة</button></div>':'')+'<main class="report-page">'+reportBody(d)+'</main></body></html>'}
function download(d){
 const blob=new Blob([html(d)],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='Afaq-Professional-Report-1MA4.html';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function preview(d){
 const w=window.open('','_blank');if(!w){alert('اسمح بفتح نافذة معاينة التقرير، ثم أعد المحاولة.');return}w.opener=null;w.document.open();w.document.write(html(d,true));w.document.close();
 w.document.getElementById('report-print').addEventListener('click',()=>w.print());w.document.getElementById('report-download').addEventListener('click',()=>download(d));
}
window.AfaqReport163=Object.freeze({preview,download,buildHTML:html});
const isDirector=()=>typeof auth!=='undefined'&&!!auth.token&&auth.user?.role==='director'&&auth.user?.username==='director';
let directorData=null,directorTerm='all',directorToken='',busy=false,generation=0;
function clearDirector(){directorData=null;directorToken='';directorTerm='all';busy=false;generation++;}
function directorMarkup(){
 if(directorToken!==auth.token){clearDirector();directorToken=auth.token}
 return '<section class="pf163-director" dir="rtl"><div class="pf163-title-row"><div><h2>ملف الأداء المهني للمعلم — 1MA4</h2><p>الأستاذ سعيد بن جمعة بن عبدالله البريكي | الرياضيات</p></div><span class="pf163-badge">اطلاع إداري مستقل · قراءة فقط</span></div><p>مؤشرات محدثة من سجلات آفاق الأصلية وأرشيف نور وإفادة المعلم المميزة ، من حساب مدير المدرسة نفسه. لا تتضمن درجات الطلاب أو أسمائهم أو روابطهم الخاصة.</p><div class="pf163-ctl"><label>الفترة (2026/2027)<select data-pf163-term><option value="all"'+(directorTerm==='all'?' selected':'')+'>العام الدراسي كاملًا</option><option value="1"'+(directorTerm==='1'?' selected':'')+'>الفصل الأول</option><option value="2"'+(directorTerm==='2'?' selected':'')+'>الفصل الثاني</option></select></label><button type="button" data-pf163-load'+(busy?' disabled':'')+'>تحديث المؤشرات</button><button type="button" data-pf163-report'+(directorData?'':' disabled')+'>معاينة التقرير المهني / PDF</button><button type="button" data-pf163-download'+(directorData?'':' disabled')+'>نسخة مستقلة HTML</button></div><div data-pf163-output aria-live="polite">'+(directorData?directorResult(directorData):'<p class="pf163-state">'+(busy?'جارٍ التحقق من الصلاحية وجلب المؤشرات…':'اضغط تحديث المؤشرات لجلب البيانات من الخادم.')+'</p>')+'</div>'+(window.AfaqEvidence165?.directorMarkup?.(directorTerm)||'')+'</section>';
}
function directorResult(d){return '<div class="pf163-notice">آخر تحديث من آفاق: '+es(dt(d.as_of))+' . مصدر نور: أرشيف ٢٦ ديسمبر ٢٠٢٦ (ليس ربطًا حيًا).</div><div class="pf163-report-grid"><section><h3>إحصاءات آفاق — '+es(termLabel(d.term))+'</h3>'+table(rows(d))+declaredNote(d)+'</section><section><h3>إجادة والمبادرات</h3>'+table(statusRows(d))+'</section></div>'+(noorAvailable(d)?'<details open><summary>تفاصيل إحصاءات نور</summary>'+table(noorRows(d))+noorNote(d)+'<p>الحصص افتراضية مجدولة، وليست دليلًا على التنفيذ.</p></details>':'<p>لا يوجد أرشيف نور لهذه الفترة.</p>')}
function showDirector(message){
 const panel=document.querySelector('.pf163-director');if(!panel||!isDirector())return;
 const out=panel.querySelector('[data-pf163-output]');
 if(message)out.textContent=message;else out.innerHTML=directorData?directorResult(directorData):'<p>اضغط تحديث المؤشرات لجلب البيانات من الخادم.</p>';
 panel.querySelector('[data-pf163-load]').disabled=busy;
 panel.querySelector('[data-pf163-report]').disabled=!directorData;
 panel.querySelector('[data-pf163-download]').disabled=!directorData;
}
async function loadDirector(){
 if(!isDirector()||busy)return;
 const token=auth.token,my=++generation,term=directorTerm;directorData=null;busy=true;showDirector('جارٍ التحقق من الصلاحية وجلب المؤشرات…');
 try{
  const r=await fetch('https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-professional-report',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({academic_year:'2026/2027',term}),cache:'no-store'});
  const x=await r.json();
  if(!isDirector()||auth.token!==token||generation!==my)return;
  if(!r.ok||!x.ok)throw Error(r.status===403?'انتهت صلاحية الجلسة أو لا يملك الحساب حق الاطلاع.':'تعذّر جلب المؤشرات؛ أعد المحاولة لاحقًا.');
  if(x.academic_year!=='2026/2027'||x.term!==term)throw Error('تعذّر التحقق من فترة التقرير.');
  directorData=x;busy=false;showDirector();
 }catch(err){if(isDirector()&&auth.token===token&&generation===my){busy=false;showDirector(err.message||'تعذّر الاتصال بالخادم.')}}
}
if(typeof staffPanel==='function'){
 const previous=staffPanel;
 staffPanel=function(...args){if(!isDirector()&&directorToken)clearDirector();const base=previous.apply(this,args);return isDirector()&&auth.section==='overview'?directorMarkup()+base:base};
}
document.addEventListener('change',ev=>{const e=ev.target;if(e.matches?.('[data-pf163-term]')&&isDirector()){directorTerm=['1','2'].includes(e.value)?e.value:'all';generation++;directorData=null;busy=false;showDirector();const ev=document.querySelector('.pf163-director [data-ev-director]');if(ev&&window.AfaqEvidence165)ev.outerHTML=window.AfaqEvidence165.directorMarkup(directorTerm);}});
document.addEventListener('click',ev=>{const e=ev.target.closest?.('[data-pf163-load],[data-pf163-report],[data-pf163-download]');if(!e||!e.closest('.pf163-director')||!isDirector()||directorToken!==auth.token)return;
 if(e.hasAttribute('data-pf163-load'))void loadDirector();else if(directorData){if(e.hasAttribute('data-pf163-report'))preview(directorData);else download(directorData);}
});
if(typeof state!=='undefined'&&state.page==='dashboard'&&isDirector()&&auth.section==='overview')render();
})();
