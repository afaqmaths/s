/* The collective class sheet reads the exact same saved marks as the official register.
   Keep the previous prediction/certificate report separate; never merge or overwrite marks. */
(function(){
'use strict';
const allowed=()=>gbClassAllowed()&&!!auth.token;
const here=()=>allowed()&&state.page==='dashboard'&&auth.section==='class_results';
let view={token:'',mode:'official',cls:GB_CLASS_NAMES[0],term:1,report:null,loading:false,error:'',requested:false,seq:0},wasHere=false;
const previousPanel=gbClassPanel;
function reset(){
 if(view.token!==auth.token){view={token:auth.token,mode:'official',cls:GB_CLASS_NAMES[0],term:1,report:null,loading:false,error:'',requested:false,seq:view.seq+1};auth.gbClassReport=null;auth.gbClassError='';}
}
function invalidate(){view.seq++;view.report=null;view.error='';view.loading=false;view.requested=false;}
function scheduled(){if(view.requested||view.loading)return;view.requested=true;const token=view.token;Promise.resolve().then(()=>{if(here()&&view.token===token&&view.mode==='official')load()});}
async function load(){
 if(!here()||view.mode!=='official')return;
 const seq=++view.seq,token=auth.token,cls=view.cls,term=view.term;
 view.report=null;view.loading=true;view.error='';view.requested=true;render();
 try{const d=await ofCall('class_report',{class_name:cls,term});
  if(seq!==view.seq||token!==auth.token)return;
  if(!d.report||d.report.class_name!==cls||Number(d.report.term)!==term||!Array.isArray(d.report.students))throw Error('لم يطابق الكشف الشعبة والفصل المطلوبين.');
  view.report=d.report;
 }catch(err){if(seq===view.seq&&token===auth.token)view.error=ofError(err);}
 finally{if(seq===view.seq&&token===auth.token){view.loading=false;if(here())render()}}
}
function summary(report){
 const rows=report.students||[];
 const cells=rows.reduce((n,r)=>n+OF_FIELDS.filter(([k])=>r.marks?.[k]!=null).length,0);
 const marked=rows.filter(r=>OF_FIELDS.some(([k])=>r.marks?.[k]!=null)).length;
 return '<div class="cr74-stats"><span>عدد الطلاب <b>'+ofNumber(rows.length)+'</b></span><span>طلاب لديهم رصد <b>'+ofNumber(marked)+'</b></span><span>خانات مرصودة <b>'+ofNumber(cells)+'</b></span><span>مكتمل <b>'+ofNumber(report.complete_count||0)+'</b></span><span>معتمد <b>'+ofNumber(report.approved_count||0)+'</b></span></div>';
}
function marksTable(report){
 const columns=[...OF_FIELDS.slice(0,9),['coursework_total','مجموع الأعمال',60],['final_exam','النهائي',40],['total','الإجمالي',100]];
 return '<div class="cr74-scroll" tabindex="0" role="region" aria-label="كشف درجات الشعبة"><table class="cr74-table" dir="rtl"><thead><tr><th class="cr74-no">م</th><th class="cr74-name">اسم الطالب</th><th>التشخيصي /١٠</th>'+columns.map(([,label,max])=>'<th>'+ofSafe(label)+' /'+ofNumber(max)+'</th>').join('')+'<th>المستوى المرحلي</th><th>A+١ /٥٠</th><th>A+٢ /٥٠</th><th>A− /١٠٠</th><th>صافي A /١٠٠</th><th>الحالة</th></tr></thead><tbody>'+
 (report.students||[]).map(r=>{const m=r.marks||{},c=ofCourse(m),st=ofStage(m),category=ofCategory(r);const val=k=>k==='coursework_total'?(c.seen?ofNumber(c.sum)+(c.complete?'':'*'):'—'):k==='total'?(c.total===null?'—':ofNumber(c.total)):ofPrintMark(m[k]);const link=(text,kind,field='')=>'<button type="button" class="pr75-grade-link" data-cr75-id="'+ofSafe(r.student_id||'')+'" data-cr75-term="'+ofSafe(report.term)+'" data-cr75-kind="'+kind+'" data-cr75-field="'+ofSafe(field)+'">'+text+'</button>';return '<tr class="'+category.css+'"><td class="cr74-no">'+link(ofNumber(r.serial_no),'notes')+'</td><th scope="row" class="cr74-name">'+link(ofSafe(r.full_name||r.display_name||'—'),'profile')+'</th><td>'+link(ofPrintMark(m.diagnostic_score),'paper','diagnostic_score')+'</td>'+columns.map(([k])=>'<td'+(k==='total'||k==='coursework_total'?' class="cr74-total"':'')+'>'+(k==='total'||k==='coursework_total'?val(k):link(val(k),'paper',k))+'</td>').join('')+'<td>'+ofSafe(category.label)+(st.percent==null?'':' • '+ofNumber(st.percent)+'٪')+'</td><td>'+ofPrintMark(m.a_plus_points)+'</td><td>'+ofPrintMark(m.a_plus_second)+'</td><td>'+ofPrintMark(m.a_minus_points)+'</td><td>'+ofPrintMark(ofA100(m))+'</td><td>'+ (m.status==='approved'?'معتمد':m.status==='draft'?'مسودة':'لم يرصد')+'</td></tr>'}).join('')+'</tbody></table></div>';
}
function panel(){
 reset();if(!allowed())return '';
 const modes='<div class="cr74-modes" aria-label="نوع الكشف"><button type="button" data-cr74-mode="official" class="'+(view.mode==='official'?'primary':'outline')+'">كشف الرصد الفعلي — المصدر الموحد</button><button type="button" data-cr74-mode="legacy" class="'+(view.mode==='legacy'?'primary':'outline')+'">كشف التوقعات والمقارنة (السابق)</button></div>';
 if(view.mode==='legacy')return modes+'<p class="notice">هذا الكشف خاص بنظام التوقعات السابق، وليس سجل الرصد الفعلي للفصلين.</p>'+previousPanel();
 scheduled();const r=view.report;
 return '<section class="panel cr74-panel" dir="rtl"><h3>كشف الدرجات الجماعي لكل شعبة</h3>'+modes+
 '<p>قراءة مباشرة من سجل الرصد الفعلي للفصل الدراسي المحدد. تظهر الدرجات المحفوظة فور إعادة فتح الكشف أو تحديثه، بما فيها المسودات، دون انتظار الاعتماد.</p>'+
 '<div class="cr74-toolbar"><label>الشعبة<select id="cr74Class">'+GB_CLASS_NAMES.map(c=>'<option '+(c===view.cls?'selected':'')+'>'+ofSafe(c)+'</option>').join('')+'</select></label><label>الفصل الدراسي<select id="cr74Term"><option value="1" '+(view.term===1?'selected':'')+'>الأول</option><option value="2" '+(view.term===2?'selected':'')+'>الثاني</option></select></label><label>اتجاه الطباعة<select id="cr74Paper"><option value="a3-landscape">A3 أفقي</option><option value="a4-landscape">A4 أفقي</option><option value="a4-portrait">A4 عمودي</option></select></label><button type="button" class="outline" data-cr74-refresh '+(view.loading?'disabled':'')+'>تحديث الكشف</button><button type="button" class="primary" data-cr74-print '+(!r||view.loading?'disabled':'')+'>طباعة / حفظ PDF</button><button type="button" class="outline" data-cr74-register>فتح سجل الرصد الفعلي</button></div>'+
 (view.loading?'<p class="notice">جارٍ جلب الدرجات المحفوظة من الرصد الفعلي…</p>':'')+(view.error?'<p class="notice">'+ofSafe(view.error)+'</p>':'')+
 (r?ofColorLegend()+'<h4>'+ofSafe(r.class_name)+' — الفصل '+ofTerm(r.term)+'</h4><p class="muted">آخر حفظ: '+ofSafe(ofDate(r.updated_at))+' • وقت استخراج الكشف: '+ofSafe(ofDate(r.generated_at))+'</p>'+summary(r)+marksTable(r)+'<p>— غير مرصود؛ * مجموع جزئي. لا تدخل درجات التشخيص ونقاط A± في مجموع ١٠٠. المسودات ظاهرة للمخولين فقط ولا يعني عرضها اعتمادها للطالب.</p>':'')+'</section>';
}
gbClassPanel=panel;
const originalRender=render;
render=function(...args){const active=here();if(active&&!wasHere){reset();invalidate();view.mode='official';}else if(!active&&wasHere)invalidate();wasHere=active;return originalRender.apply(this,args)};
document.addEventListener('change',ev=>{if(!here())return;if(ev.target.id==='cr74Class'&&GB_CLASS_NAMES.includes(ev.target.value)){view.cls=ev.target.value;invalidate();void load()}if(ev.target.id==='cr74Term'&&[1,2].includes(Number(ev.target.value))){view.term=Number(ev.target.value);invalidate();void load()}});
document.addEventListener('click',ev=>{
 if(!here())return;
 const progress=ev.target.closest('[data-cr75-id]');if(progress){window.afaqOpenProgress?.(progress.dataset.cr75Id,Number(progress.dataset.cr75Term),progress.dataset.cr75Kind,progress.dataset.cr75Field);return}
 const mode=ev.target.closest('[data-cr74-mode]');if(mode){const next=mode.dataset.cr74Mode;if(!['official','legacy'].includes(next)||next===view.mode)return;invalidate();view.mode=next;if(next==='legacy'){auth.gbClassReport=null;void gbLoadClassReport(view.cls)}else render();return}
 if(ev.target.closest('[data-cr74-refresh]')){invalidate();void load();return}
 if(ev.target.closest('[data-cr74-register]')){if(ofState.className!==view.cls||ofState.term!==view.term){if(Object.keys(ofState.drafts||{}).length&&!confirm('توجد تعديلات غير محفوظة في الرصد. الانتقال إلى الشعبة والفصل المحددين؟'))return;ofState.drafts={};ofState.className=view.cls;ofState.term=view.term;ofState.report=null;ofState.reportKey='';ofState.attemptedKey='';}auth.section='official_register';route('dashboard');void ofLoad(true);return}
 if(ev.target.closest('[data-cr74-print]')&&view.report&&!view.loading){const pop=window.open('','_blank');if(!pop)return alert('اسمح بفتح نافذة الطباعة.');const paper=document.getElementById('cr74Paper')?.value||'a3-landscape';const r=view.report;pop.document.open();pop.document.write(ofPrintableDocument([r],['a3-landscape','a4-landscape','a4-portrait'].includes(paper)?paper:'a3-landscape'));pop.document.close();pop.opener=null;pop.focus();pop.print();}
});
window.afaqClassResultsMode=()=>view.mode;
window.afaqClassResultsTest={marksTable,summary};
})();