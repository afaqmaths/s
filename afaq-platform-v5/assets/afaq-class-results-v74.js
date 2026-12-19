/* The collective class sheet reads the exact same saved marks as the official register.
   Keep the previous prediction/certificate report separate; never merge or overwrite marks. */
(function(){
'use strict';
const allowed=()=>gbClassAllowed()&&!!auth.token;
const here=()=>allowed()&&state.page==='dashboard'&&auth.section==='class_results';
let view={token:'',mode:'official',cls:GB_CLASS_NAMES[0],sort:'serial',term:1,report:null,loading:false,error:'',requested:false,seq:0},wasHere=false;
const previousPanel=gbClassPanel;
function reset(){
 if(view.token!==auth.token){view={token:auth.token,mode:'official',cls:GB_CLASS_NAMES[0],sort:'serial',term:1,report:null,loading:false,error:'',requested:false,seq:view.seq+1};auth.gbClassReport=null;auth.gbClassError='';}
}
function invalidate(){view.seq++;view.report=null;view.error='';view.loading=false;view.requested=false;}
function scheduled(){if(view.requested||view.loading)return;view.requested=true;const token=view.token;Promise.resolve().then(()=>{if(here()&&view.token===token&&view.mode==='official')load()});}
async function load(){
 if(!here()||view.mode!=='official')return;
 const seq=++view.seq,token=auth.token,cls=view.cls,term=view.term;
 view.report=null;view.loading=true;view.error='';view.requested=true;render();
 try{const names=cls===OF_ALL_CLASSES?GB_CLASS_NAMES:[cls];
  const reports=await Promise.all(names.map(async name=>{const d=await ofCall('class_report',{class_name:name,term});if(!d.report||d.report.class_name!==name||Number(d.report.term)!==term||!Array.isArray(d.report.students))throw Error('لم يطابق الكشف الشعبة والفصل المطلوبين.');return d.report}));
  if(seq!==view.seq||token!==auth.token)return;
  const students=reports.flatMap((r,i)=>r.students.map(s=>({...s,class_name:names[i]})));
  if(new Set(students.map(s=>String(s.student_id||s.class_name+':'+s.serial_no))).size!==students.length)throw Error('تكرر معرّف طالب في الكشف. أعد التحميل.');
  view.report={...reports[0],class_name:cls,students,complete_count:reports.reduce((n,r)=>n+Number(r.complete_count||0),0),approved_count:reports.reduce((n,r)=>n+Number(r.approved_count||0),0),updated_at:reports.map(r=>r.updated_at).filter(Boolean).sort().at(-1)||null,generated_at:reports.map(r=>r.generated_at).filter(Boolean).sort().at(-1)||null};
 }catch(err){if(seq===view.seq&&token===auth.token)view.error=ofError(err);}
 finally{if(seq===view.seq&&token===auth.token){view.loading=false;if(here())render()}}
}
function summary(report){
 const rows=report.students||[];
 const cells=rows.reduce((n,r)=>n+OF_FIELDS.filter(([k])=>r.marks?.[k]!=null).length,0);
 const marked=rows.filter(r=>OF_FIELDS.some(([k])=>r.marks?.[k]!=null)).length;
 return '<div class="cr74-stats"><span>عدد الطلاب <b>'+ofNumber(rows.length)+'</b></span><span>طلاب لديهم رصد <b>'+ofNumber(marked)+'</b></span><span>خانات مرصودة <b>'+ofNumber(cells)+'</b></span><span>مكتمل <b>'+ofNumber(report.complete_count||0)+'</b></span><span>معتمد <b>'+ofNumber(report.approved_count||0)+'</b></span></div>';
}
function marksTable(report,mode=view.sort){
 const columns=[...OF_FIELDS.slice(0,9),['coursework_total','مجموع الأعمال',60],['final_exam','النهائي',40],['total','الإجمالي',100]];
 return '<div class="cr74-scroll" tabindex="0" role="region" aria-label="كشف درجات الشعبة"><table class="cr74-table" dir="rtl"><thead><tr><th class="cr74-no">م</th><th class="cr74-name">اسم الطالب</th><th>الشعبة</th><th>الترتيب</th><th>النسبة المرحلية</th><th>التشخيصي /١٠</th>'+columns.map(([,label,max])=>'<th>'+ofSafe(label)+' /'+ofNumber(max)+'</th>').join('')+'<th>المستوى المرحلي</th><th>A+١ /٥٠</th><th>A+٢ /٥٠</th><th>A− /١٠٠</th><th>صافي A /١٠٠</th><th>الحالة</th></tr></thead><tbody>'+
 ofRankedStudents(report.students||[],mode).map(({row:r,rank,stage:st})=>{const m=r.marks||{},c=ofCourse(m),category=ofCategory(r);const val=k=>k==='coursework_total'?(c.seen?ofNumber(c.sum)+(c.complete?'':'*'):'—'):k==='total'?(c.total===null?'—':ofNumber(c.total)):ofPrintMark(m[k]);const link=(text,kind,field='')=>'<button type="button" class="pr75-grade-link" data-cr75-id="'+ofSafe(r.student_id||'')+'" data-cr75-term="'+ofSafe(report.term)+'" data-cr75-kind="'+kind+'" data-cr75-field="'+ofSafe(field)+'">'+text+'</button>';return '<tr class="'+category.css+'"><td class="cr74-no">'+link(ofNumber(r.serial_no),'notes')+'</td><th scope="row" class="cr74-name">'+link(ofSafe(r.full_name||r.display_name||'—'),'profile')+'</th><td>'+ofSafe(r.class_name||report.class_name)+'</td><td>'+ofPrintMark(rank)+'</td><td>'+(st.percent==null?'—':ofNumber(st.percent)+'٪')+'</td><td>'+link(ofPrintMark(m.diagnostic_score),'paper','diagnostic_score')+'</td>'+columns.map(([k])=>'<td'+(k==='total'||k==='coursework_total'?' class="cr74-total"':'')+'>'+(k==='total'||k==='coursework_total'?val(k):link(val(k),'paper',k))+'</td>').join('')+'<td>'+ofSafe(category.label)+(st.percent==null?'':' • '+ofNumber(st.percent)+'٪')+'</td><td>'+ofPrintMark(m.a_plus_points)+'</td><td>'+ofPrintMark(m.a_plus_second)+'</td><td>'+ofPrintMark(m.a_minus_points)+'</td><td>'+ofPrintMark(ofA100(m))+'</td><td>'+ (m.status==='approved'?'معتمد':m.status==='draft'?'مسودة':'لم يرصد')+'</td></tr>'}).join('')+'</tbody></table></div>';
}
function panel(){
 reset();if(!allowed())return '';
 const modes='<div class="cr74-modes" aria-label="نوع الكشف"><button type="button" data-cr74-mode="official" class="'+(view.mode==='official'?'primary':'outline')+'">كشف الرصد الفعلي — المصدر الموحد</button><button type="button" data-cr74-mode="legacy" class="'+(view.mode==='legacy'?'primary':'outline')+'">كشف التوقعات والمقارنة (السابق)</button></div>';
 if(view.mode==='legacy')return modes+'<p class="notice">هذا الكشف خاص بنظام التوقعات السابق، وليس سجل الرصد الفعلي للفصلين.</p>'+previousPanel();
 scheduled();const r=view.report;
 return '<section class="panel cr74-panel" dir="rtl"><h3>كشف الدرجات الجماعي — الشعبة أو الشعب الثلاث</h3>'+modes+
 '<p>قراءة مباشرة من سجل الرصد الفعلي للفصل الدراسي المحدد. تظهر الدرجات المحفوظة فور إعادة فتح الكشف أو تحديثه، بما فيها المسودات، دون انتظار الاعتماد.</p>'+
 '<div class="cr74-toolbar"><label>الشعبة<select id="cr74Class">'+[OF_ALL_CLASSES,...GB_CLASS_NAMES].map(c=>'<option '+(c===view.cls?'selected':'')+'>'+ofSafe(c)+'</option>').join('')+'</select></label><label>ترتيب الطلاب<select id="cr74Sort"><option value="serial" '+(view.sort==='serial'?'selected':'')+'>الشعبة والرقم التسلسلي</option><option value="desc" '+(view.sort==='desc'?'selected':'')+'>الأعلى درجة إلى الأقل</option></select></label><label>الفصل الدراسي<select id="cr74Term"><option value="1" '+(view.term===1?'selected':'')+'>الأول</option><option value="2" '+(view.term===2?'selected':'')+'>الثاني</option></select></label><label>اتجاه الطباعة<select id="cr74Paper"><option value="a3-landscape">A3 أفقي</option><option value="a4-landscape">A4 أفقي</option><option value="a4-portrait">A4 عمودي</option></select></label><button type="button" class="outline" data-cr74-refresh '+(view.loading?'disabled':'')+'>تحديث الكشف</button><button type="button" class="primary" data-cr74-print '+(!r||view.loading?'disabled':'')+'>طباعة / حفظ PDF</button><button type="button" class="primary" data-of116-open="collective" data-term="'+view.term+'" data-sort="'+view.sort+'">كشف الأعمال الفصلية /٦٠ للشعب الثلاث (PDF)</button><button type="button" class="outline" data-cr74-register>فتح سجل الرصد الفعلي</button></div>'+
 (view.cls===OF_ALL_CLASSES?'<p class="notice">عرض مجمع للشعب الثلاث؛ تعديل الدرجات يتم من سجل كل شعبة. الترتيب موحد وفق النسبة المرحلية، والمتساوون لهم نفس المرتبة.</p>':'')+(view.loading?'<p class="notice">جارٍ جلب الدرجات المحفوظة من الرصد الفعلي…</p>':'')+(view.error?'<p class="notice">'+ofSafe(view.error)+'</p>':'')+
 (r?ofColorLegend()+'<h4>'+ofSafe(r.class_name)+' — الفصل '+ofTerm(r.term)+'</h4><p class="muted">آخر حفظ: '+ofSafe(ofDate(r.updated_at))+' • وقت استخراج الكشف: '+ofSafe(ofDate(r.generated_at))+'</p>'+summary(r)+ofStageStatistics(r.students)+marksTable(r)+'<p>— غير مرصود؛ * مجموع جزئي. لا تدخل درجات التشخيص ونقاط A± في مجموع ١٠٠. المسودات ظاهرة للمخولين فقط ولا يعني عرضها اعتمادها للطالب.</p>':'')+'</section>';
}
gbClassPanel=panel;
const originalRender=render;
render=function(...args){const active=here();if(active&&!wasHere){reset();invalidate();view.mode='official';}else if(!active&&wasHere)invalidate();wasHere=active;return originalRender.apply(this,args)};
document.addEventListener('change',ev=>{if(!here())return;if(ev.target.id==='cr74Class'&&[OF_ALL_CLASSES,...GB_CLASS_NAMES].includes(ev.target.value)){view.cls=ev.target.value;invalidate();void load()}if(ev.target.id==='cr74Sort'){view.sort=ev.target.value==='desc'?'desc':'serial';render()}if(ev.target.id==='cr74Term'&&[1,2].includes(Number(ev.target.value))){view.term=Number(ev.target.value);invalidate();void load()}});
document.addEventListener('click',ev=>{
 if(!here())return;
 const progress=ev.target.closest('[data-cr75-id]');if(progress){window.afaqOpenProgress?.(progress.dataset.cr75Id,Number(progress.dataset.cr75Term),progress.dataset.cr75Kind,progress.dataset.cr75Field);return}
 const mode=ev.target.closest('[data-cr74-mode]');if(mode){const next=mode.dataset.cr74Mode;if(!['official','legacy'].includes(next)||next===view.mode)return;invalidate();view.mode=next;if(next==='legacy'){auth.gbClassReport=null;void gbLoadClassReport(GB_CLASS_NAMES.includes(view.cls)?view.cls:GB_CLASS_NAMES[0])}else render();return}
 if(ev.target.closest('[data-cr74-refresh]')){invalidate();void load();return}
 if(ev.target.closest('[data-cr74-register]')){const cls=GB_CLASS_NAMES.includes(view.cls)?view.cls:ofState.className;if(ofState.className!==cls||ofState.term!==view.term){if(Object.keys(ofState.drafts||{}).length&&!confirm('توجد تعديلات غير محفوظة في الرصد. الانتقال إلى الشعبة والفصل المحددين؟'))return;ofState.drafts={};ofState.className=cls;ofState.term=view.term;ofState.report=null;ofState.reportKey='';ofState.attemptedKey='';}ofSortMode=view.sort;auth.section='official_register';route('dashboard');void ofLoad(true);return}
 if(ev.target.closest('[data-cr74-print]')&&view.report&&!view.loading){const pop=window.open('','_blank');if(!pop)return alert('اسمح بفتح نافذة الطباعة.');const paper=document.getElementById('cr74Paper')?.value||'a3-landscape';const r=view.report;pop.document.open();const template=document.createElement('template');template.innerHTML=marksTable(r);const table=template.content.querySelector('table');table.querySelectorAll('button').forEach(b=>b.replaceWith(document.createTextNode(b.textContent||'')));const size=paper==='a4-landscape'?'A4 landscape':paper==='a4-portrait'?'A4 portrait':'A3 landscape';const colors=Object.entries(OF_STAGE_COLORS).map(([k,v])=>'.of-stage-'+k+' td,.of-stage-'+k+' th,.of-stage-stat.of-stage-'+k+'{background:'+v[2]+'}').join('');pop.document.write('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>كشف الدرجات الجماعي</title><style>@page{size:'+size+';margin:8mm}body{font:11px Tahoma,Arial;color:#173e56}table{border-collapse:collapse;width:100%;font-size:9px}td,th{border:1px solid #a9bdc8;padding:4px;text-align:center}thead{display:table-header-group}tr{break-inside:avoid}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}.of-stage-stat-grid{display:flex;gap:6px}.of-stage-stat{border:1px solid #a9bdc8;padding:5px;flex:1}.of-stage-stat>*{display:block}'+colors+'</style><h2>كشف الدرجات الجماعي — '+ofSafe(r.class_name)+' — الفصل '+ofTerm(r.term)+'</h2>'+ofStageStatistics(r.students)+table.outerHTML+'<p>الترتيب وفق النسبة المرحلية. — غير مرصود. * مجموع جزئي.</p></html>');pop.document.close();pop.opener=null;pop.focus();pop.print();}
});
window.afaqOpenAllClassResults=(term,sort)=>{if(!allowed())return;reset();invalidate();view.cls=OF_ALL_CLASSES;view.term=Number(term)===2?2:1;view.sort=sort==='desc'?'desc':'serial';view.mode='official';auth.section='class_results';route('dashboard');};
window.afaqClassResultsMode=()=>view.mode;
window.afaqClassResultsTest={marksTable,summary};
})();