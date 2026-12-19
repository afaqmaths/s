'use strict';
/* كشف الرصد الفعلي 2026/2027 — مستقل عن سجل التوقعات وشهادة المسابقة. */
const OF_FIELDS=[
 ['oral_1','شفوي ١',5],['oral_2','شفوي ٢',5],
 ['homework_1','واجب ١',5],['homework_2','واجب ٢',5],
 ['question_1','سؤال ١',5],['question_2','سؤال ٢',5],
 ['exam_1','اختبار ١',10],['exam_2','اختبار ٢',10],
 ['project','المشروع',10],['final_exam','النهائي',40]
];
const OF_CLASSES=['السادس / ٤','السادس / ٥','السادس / ٦'];
const ofState={
 term:1,className:'السادس / ٤',report:null,reportKey:'',
 loading:false,attemptedKey:'',error:'',message:'',
 drafts:{},busy:{},savingAll:false,paper:'a3-landscape',totalUpdating:false,certificateSerial:''
};
const ofRead=()=>['supervisor','supervisor_assistant','director','deputy','teacher'].includes(auth.user?.role);
const ofEdit=()=>['supervisor','supervisor_assistant','teacher'].includes(auth.user?.role);
const ofAdmin=()=>auth.user?.role==='supervisor';
const ofSafe=v=>e(String(v??''));
const ofNumber=v=>new Intl.NumberFormat('ar-OM',{maximumFractionDigits:2}).format(Number(v)||0);
const ofDate=v=>v?new Intl.DateTimeFormat('ar-OM',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Muscat'}).format(new Date(v)):'لم تُحفظ درجات بعد';
const ofTerm=t=>Number(t)===1?'الأول':'الثاني';
const ofLevel=n=>n>=90?'A (أ)':n>=80?'B (ب)':n>=65?'C (ج)':n>=50?'D (د)':'E (هـ)';
const ofFieldError=k=>k==='diagnostic_score'?'تحقق من درجة الاختبار التشخيصي وحدّها الأعلى':k==='diagnostic_max'?'حد الاختبار التشخيصي من ١ إلى ١٠٠':'تأكد من درجات الطالب';
function ofError(err){
 const text=String(err?.message||err||'');
 const map={
 unauthorized:'انتهت جلسة تسجيل الدخول. أعد تسجيل الدخول.',
 forbidden:'الحساب غير مخوّل لهذا الإجراء.',
 grade_changed_reload:'تغيرت بيانات الطالب من جلسة أخرى. احتفظ بتعديلك وراجع الكشف قبل إعادة الحفظ.',
 approved_reopen_first:'الدرجات معتمدة. يلزم إعادة فتح السجل من المشرف الرئيسي قبل التعديل.',
 incomplete_official_grade:'لا يمكن اعتماد المجموع حتى تدخل درجات المكونات التسعة والنهائي.',
 invalid_diagnostic_score:'درجة التشخيص خارج مجالها.',
 invalid_diagnostic_max:'الحد الأعلى للتشخيص غير صحيح.',
 supervisor_only:'الاعتماد وإعادة الفتح من صلاحيات المشرف الرئيسي.'
 };
 return map[text]||text.replace(/^invalid_mark:/,'درجة غير صحيحة في ');
}
async function ofCall(action,params={}){
 if(!auth.token)throw Error('unauthorized');
 const response=await fetch('https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-official-math-2026',{
  method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+auth.token},
  body:JSON.stringify({action,...params})
 });
 let data;try{data=await response.json()}catch{throw Error('تعذّر قراءة رد الخدمة. تحقق من الاتصال.')}
 if(!response.ok||!data?.ok)throw Error(data?.error||'تعذّر الاتصال بخدمة الرصد');
 return data;
}
const ofKey=()=>ofState.className+'|'+ofState.term;
const ofRowKey=n=>ofKey()+'|'+n;
function ofCourse(values){
 const subjects=OF_FIELDS.slice(0,9);
 let sum=0,seen=0,valid=true;
 for(const [key,,max] of subjects){
  const v=values[key];
  if(v===null||v===undefined||v==='')continue;
  const n=Number(v);
  if(!Number.isInteger(n)||n<0||n>max){valid=false;continue;}
  sum+=n;seen++;
 }
 const final=values.final_exam;
 const finalValid=final!==null&&final!==undefined&&final!==''&&
  Number.isInteger(Number(final))&&Number(final)>=0&&Number(final)<=40;
 const complete=valid&&seen===9;
 const total=complete&&finalValid?sum+Number(final):null;
 return {sum,seen,complete,total,level:total===null?null:ofLevel(total)};
}
function ofNameCell(s){
 return '<div class="of-person"><button type="button" class="of-progress-button of107-student-name" data-of-progress="profile" data-of-progress-serial="'+s.serial_no+'" title="'+ofSafe(s.full_name||'—')+' — فتح تقدم الطالب والتغذية الراجعة">'+ofSafe(s.full_name||'—')+'</button></div>';
}
function ofAssessmentInput(field,max,row,serial){
 const current=row[field]??'';
 return '<input class="of-number-input" aria-label="'+ofSafe(field)+' للطالب '+ofSafe(serial)+
 '" data-of-field="'+field+'" type="number" min="0" max="'+max+'" step="1" inputmode="numeric" '+
 'value="'+(current===''?'':ofSafe(current))+'" '+(!ofEdit()||row.status==='approved'||ofState.savingAll||ofState.loading?'disabled':'')+' placeholder="—">';
}

/* Stage level is weighted by the maxima of the assessments actually recorded. */
function ofStage(m={}){
 let earned=0,max=0;
 for(const [key,,limit] of OF_FIELDS){const v=m[key];if(v===null||v===undefined||v==='')continue;const n=Number(v);if(!Number.isFinite(n)||n<0||n>limit)continue;earned+=n;max+=limit;}
 const diagnostic=max===0&&m.diagnostic_score!==null&&m.diagnostic_score!==undefined&&m.diagnostic_score!==''&&Number(m.diagnostic_score)>=0&&Number(m.diagnostic_score)<=Number(m.diagnostic_max||10);
 if(diagnostic){earned=Number(m.diagnostic_score);max=Number(m.diagnostic_max||10)}
 const p=max?earned/max*100:null,level=p===null?'none':p>=90?'a':p>=80?'b':p>=65?'c':p>=50?'d':'e';
 return {earned,max,percent:p,level,diagnostic,track:level==='a'||level==='b'?'enrichment':level==='d'||level==='e'?'remedial':'standard'};
}
const OF_STAGE_COLORS={a:['أ','لؤلؤي','#f9f8f3'],b:['ب','ذهبي','#f6dfa0'],c:['ج','أخضر','#d4efd6'],d:['د','أزرق','#cde8fa'],e:['هـ','وردي','#f6cddd'],none:['—','غير مرصود','#f0f2f4']};
function ofCategory(s){
 const p=ofStage(s?.marks||{}),l=OF_STAGE_COLORS[p.level];
 return {css:'of-stage-'+p.level,label:'المستوى '+l[0],detail:p.percent===null?'لا توجد درجات مرصودة':ofNumber(p.percent)+'٪ ('+ofNumber(p.earned)+' / '+ofNumber(p.max)+')'+(p.diagnostic?' • تشخيصي فقط':'')+' • '+(p.track==='enrichment'?'إثرائي':p.track==='remedial'?'علاجي':'متابعة عادية')};
}
function ofColorLegend(){
 return '<div class="of-color-legend" aria-label="مفتاح المستويات المرحلية"><b>مفتاح الألوان:</b>'+[['a','٩٠٪ فأعلى'],['b','٨٠–أقل من ٩٠٪'],['c','٦٥–أقل من ٨٠٪'],['d','٥٠–أقل من ٦٥٪'],['e','أقل من ٥٠٪']].map(([k,t])=>'<span class="of-stage-'+k+'">المستوى '+OF_STAGE_COLORS[k][0]+' — '+OF_STAGE_COLORS[k][1]+' • '+t+'</span>').join('')+'<small>النسبة = الدرجات المرصودة ÷ مجموع حدودها العليا × ١٠٠. لا تُحسب الخانات الفارغة أو نقاط A±. التشخيص نقطة مستقلة عند عدم وجود رصد تحصيلي. العلاج للمستويين د، هـ والإثراء للمستويين أ، ب.</small></div>';
}
/* The protected student-records service is the sole source of behavioral notes.
   No copies, hidden grade fields, or newly invented grades are stored here. */
ofState.behavior={token:'',loaded:false,loading:false,error:'',roster:[],notes:[],hidden:{}};
function ofBehaviorNorm(value){
 return String(value??'').replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  .replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
  .replace(/\s+/g,'').trim();
}
function ofBehaviorStudent(s){
 const roster=ofState.behavior.roster||[];
 if(s?.student_id){
  const matched=roster.find(x=>String(x.student_id)===String(s.student_id));
  if(matched)return matched;
 }
 const cls=ofBehaviorNorm(s?.class_name||ofState.className),serial=Number(ofBehaviorNorm(s?.serial_no));
 return roster.find(x=>ofBehaviorNorm(x.class_name)===cls&&Number(ofBehaviorNorm(x.serial_no))===serial)||null;
}
function ofBehaviorNotes(s){
 const student=ofBehaviorStudent(s);
 if(!student)return [];
 return (ofState.behavior.notes||[]).filter(n=>String(n.student_id)===String(student.student_id)&&['behavior','daily'].includes(n.category))
  .sort((a,b)=>String(b.note_date||'').localeCompare(String(a.note_date||''))||
   String(b.created_at||'').localeCompare(String(a.created_at||'')));
}
function ofBehaviorContent(s){
 const b=ofState.behavior,serial=Number(s.serial_no),key=ofState.className+'|'+serial;
 if(!ofEdit())return '<small class="of-behavior-private">البيانات السلوكية خاصة بالمشرف والمساعد</small>';
 if(b.token!==auth.token||!b.loaded){
  return '<div class="of-behavior-pending">'+ofSafe(b.error||'جارٍ جلب الملاحظات السابقة من سجل الطالب…')+'</div>';
 }
 const student=ofBehaviorStudent(s);
 if(!student)return '<small class="of-behavior-pending">تعذرت مطابقة الطالب مع سجل الملاحظات. لا يمكن عرض عدد مؤكد.</small>';
 const notes=ofBehaviorNotes(s),hidden=!!b.hidden[key];
 const hasRemarks=!!String(s.marks?.remarks||'').trim();
 const count='<div class="of-behavior-summary"><strong>عدد الملاحظات: '+ofNumber(notes.length)+'</strong>'+
  '<div class="of-behavior-summary-actions">'+
  '<button type="button" data-of-behavior-hide="'+serial+'" aria-label="'+(hidden?'إظهار':'إخفاء')+' ملاحظات الطالب" '+
  (notes.length||hasRemarks?'':'disabled')+'>'+(hidden?'◉ إظهار':'◉ إخفاء')+'</button>'+
  '<button type="button" data-of-behavior-print="'+serial+'" aria-label="طباعة ملاحظات الطالب" title="طباعة جميع الملاحظات السلوكية واليومية لهذا الطالب مباشرة" '+
  (notes.length?'':'disabled')+'>🖨 طباعة</button></div></div>';
 const list=hidden?'<p class="of-behavior-muted">الملاحظات السلوكية واليومية مخفية في هذه الخانة، ولن تظهر الملاحظات في شهادة الطالب. لم تُحذف البيانات.</p>':
  (notes.length?'<ol class="of-behavior-history">'+notes.map(n=>
   '<li><time><span class="of-behavior-type">'+(n.category==='daily'?'يومية':'سلوكية')+'</span> • '+ofSafe(n.note_date||'بدون تاريخ')+'</time><span>'+ofSafe(n.description||'ملاحظة محفوظة')+'</span>'+
   (n.action_taken?'<small>الإجراء: '+ofSafe(n.action_taken)+'</small>':'')+'</li>').join('')+'</ol>':
   '<p class="of-behavior-muted">لا توجد ملاحظات سلوكية محفوظة في السجل النشط.</p>');
 const controls='<div class="of-behavior-controls">'+
  '<button type="button" data-of-behavior-open="add" data-of-behavior-serial="'+serial+'" title="إضافة ملاحظة في سجل الطالب الأصلي" aria-label="إضافة ملاحظة سلوكية">＋</button>'+
  '<button type="button" data-of-behavior-open="remove" data-of-behavior-serial="'+serial+'" title="فتح ملاحظات الطالب لحذف ملاحظة بعد تأكيد" aria-label="فتح سجل حذف الملاحظات" '+(notes.length?'':'disabled')+'>−</button>'+
  '</div>';
 return count+list+controls;
}
function ofPrintBehavior(serial){
 if(!ofEdit()||ofState.behavior.token!==auth.token||!ofState.behavior.loaded)return;
 const row=ofFindStudent(serial);
 const student=row&&ofBehaviorStudent(row);
 if(!student?.student_id){window.alert('تعذر مطابقة الطالب مع سجل الملاحظات. حدّث الملاحظات وحاول مجددًا.');return}
 const notes=ofBehaviorNotes(row);
 if(!notes.length)return;
 if(typeof as22ReferralPrint!=='function'){
  window.alert('نموذج طباعة الملاحظات غير متاح حاليًا.');return;
 }
 // All records are drawn from the authenticated staff notes list for this one student;
 // hiding the on-screen text does not alter the archived record or printing.
 as22ReferralPrint(notes,student,true);
}
async function ofLoadBehavior(force=false){
 if(!ofEdit()||typeof arCall!=='function')return;
 const b=ofState.behavior,token=auth.token;
 if(b.loading||(!force&&b.loaded&&b.token===token))return;
 b.loading=true;b.loaded=false;b.error='';b.token=token;
 try{
  const [roster,notes]=await Promise.all([arCall('staff_roster'),arCall('notes_list')]);
  if(token!==auth.token)return;
  b.roster=roster.students||[];b.notes=notes.notes||[];b.loaded=true;
 }catch(err){
  if(token===auth.token)b.error='تعذر تحميل الملاحظات السلوكية: '+String(err?.message||err);
 }finally{
  b.loading=false;
  if(token===auth.token&&state.page==='dashboard'&&auth.section==='official_register'){
   const cells=document.querySelectorAll('[data-of-behavior-cell]');
   if(cells.length)cells.forEach(cell=>{const student=ofFindStudent(cell.dataset.ofBehaviorCell);if(student)cell.innerHTML=ofBehaviorContent(student)});
   else render();
  }
 }
}
async function ofOpenBehavior(serial,mode){
 if(!ofEdit())return;
 if(ofState.savingAll||ofChangedStudents().length){
  window.alert('احفظ جميع تعديلات الدرجات أولًا قبل الانتقال إلى سجل الملاحظات.');return;
 }
 const student=ofBehaviorStudent(ofFindStudent(serial));
 if(!student?.student_id){
  window.alert('تعذرت مطابقة الطالب مع سجل الطلاب المحمي. حدث الكشف والملاحظات ثم أعد المحاولة.');return;
 }
 if(typeof arReset!=='function'||typeof arLoadAdmin!=='function'){
  window.alert('قسم سجل الطلاب غير متاح حاليًا.');return;
 }
 arReset();
 AR.selected=student.student_id;AR.current=null;AR.editing=null;
 AR.behaviorOnly=true;AR.noteDefaultCategory='behavior';
 AR.message=mode==='remove'?'اختر الملاحظة المطلوبة من سجل الطالب ثم اضغط «حذف من السجل النشط» بعد مراجعتها.':'أضف الملاحظة السلوكية في السجل الأصلي للطالب.';
 ofState.behavior.loaded=false;
 auth.section='afaq_student_records';
 render();
 try{
  if(!AR.loaded&&!AR.loading)await arLoadAdmin();
  else if(AR.loaded)await arPreview(student.student_id);
  const target=document.getElementById(mode==='remove'?'arNotesList':'arNoteForm');
  target?.scrollIntoView({behavior:'smooth',block:'start'});
  if(mode==='add')document.querySelector('#arNoteForm textarea[name="description"]')?.focus({preventScroll:true});
 }catch(err){
  AR.message=String(err?.message||err);render();
 }
}

// A points are a separate term score: green 50 + yellow 50 − red 100.
function ofA100(m){
 const fields=[m.a_plus_points,m.a_plus_second,m.a_minus_points];
 return fields.every(v=>v===null||v===undefined||v==='')?null:Math.max(0,Math.min(100,Number(fields[0]||0)+Number(fields[1]||0)-Number(fields[2]||0)));
}
function ofAOverflow(row){
 const a=row.querySelector('[data-of-field="a_plus_points"]'),b=row.querySelector('[data-of-field="a_plus_second"]');
 if(!a||!b||a.disabled||b.disabled||a.value==='')return;
 const n=Number(a.value);
 if(Number.isInteger(n)&&n>50&&n<=100){a.value='50';b.value=String(n-50)}
}
function ofRow(s){
 const marks={...s.marks,...(ofState.drafts[ofRowKey(s.serial_no)]||{})};
 const result=ofCourse(marks),locked=marks.status==='approved',category=ofCategory({...s,marks});
 const mark=(key,max)=>'<td'+(key==='final_exam'?' class="of107-final"':'')+'>'+ofAssessmentInput(key,max,marks,s.serial_no)+'<button type="button" class="of-progress-button of-attachment" data-of-progress="paper" data-of-progress-serial="'+s.serial_no+'" data-of-progress-field="'+key+'" title="مستند التقييم">مرفق</button></td>';
 const base=OF_FIELDS.slice(0,9).map(([key,,max])=>mark(key,max));
 const diag='<td><div class="of-diag-cell">'+
 '<input class="of-number-input" type="number" data-of-field="diagnostic_score" min="0" max="10" step="0.5" '+
 'value="'+(marks.diagnostic_score??'')+'" placeholder="—" '+(!ofEdit()||locked||ofState.savingAll||ofState.loading?'disabled':'')+' aria-label="الاختبار التشخيصي من ١٠"><button type="button" class="of-progress-button of-attachment" data-of-progress="paper" data-of-progress-serial="'+s.serial_no+'" data-of-progress-field="diagnostic_score">مرفق</button></div></td>';
 const indicator=ofA100(marks);
 const aInput=(key,label,max,cls)=>'<td class="'+cls+'"><input class="of-number-input" type="number" data-of-field="'+key+'" aria-label="'+label+'" min="0" max="'+max+'" step="1" inputmode="numeric" value="'+ofSafe(marks[key]??'')+'" placeholder="—" '+(!ofEdit()||locked||ofState.savingAll||ofState.loading?'disabled':'')+'></td>';
 const status=locked?'معتمد':marks.status==='draft'?'مسودة':'لم يُرصد';
 const controls=!ofEdit()?'للاطلاع':locked?
 (ofAdmin()?'<button type="button" data-of-reopen="'+s.serial_no+'" class="of-soft">إعادة فتح</button>':'معتمد'):
 (ofAdmin()&&s.marks?.status==='draft'&&ofCourse(s.marks).total!==null?
  '<button type="button" data-of-approve="'+s.serial_no+'" class="of-soft">اعتماد</button>':'');
 return '<tr data-of-serial="'+s.serial_no+'" class="'+(locked?'of-locked ':'')+category.css+'" title="'+ofSafe(category.detail)+'">'+
 '<th class="of-serial"><button type="button" class="of-progress-button" data-of-progress="notes" data-of-progress-serial="'+s.serial_no+'">'+ofNumber(s.serial_no)+'</button></th>'+
 '<th class="of-name">'+ofNameCell(s)+'<span class="of-band-label">'+ofSafe(category.label)+' • '+ofSafe(category.detail)+'</span></th>'+
 diag+base.join('')+
 '<td class="of-subtotal" data-of-subtotal="'+s.serial_no+'">'+
 (result.seen===0?'—':result.seen===9?ofNumber(result.sum):ofNumber(result.sum)+'*')+'</td>'+
 mark('final_exam',40)+
 '<td class="of-total" data-of-total="'+s.serial_no+'">'+(result.total===null?'—':ofNumber(result.total))+'</td>'+
 '<td data-of-level="'+s.serial_no+'" class="of-level">'+ofSafe(category.label)+'<small>'+ofSafe(ofStage(marks).percent==null?'—':ofNumber(ofStage(marks).percent)+'٪')+'</small></td>'+
 aInput('a_plus_points','A+ الأول من 50 (أدخل إجماليًا حتى 100 لتوزيعه)','100','of-a-green')+
 aInput('a_plus_second','A+ الثاني من 50','50','of-a-yellow')+
 aInput('a_minus_points','A− خصم من 100','100','of-a-red')+
 '<td class="of-a-indicator of-a-white"><b data-of-indicator="'+s.serial_no+'">'+(indicator===null?'—':ofNumber(indicator))+'</b></td>'+
 '<td class="of-behavior" data-of-behavior-cell="'+s.serial_no+'">'+ofBehaviorContent(s)+'</td>'+ 
 '<td class="of-remarks"><textarea data-of-field="remarks" rows="1" maxlength="500" aria-label="ملاحظات الطالب" '+
 (!ofEdit()||locked||ofState.savingAll||ofState.loading?'disabled':'')+'>'+ofSafe(marks.remarks||'')+'</textarea></td>'+
 '<td class="of-actions"><small data-of-status="'+s.serial_no+'">'+status+'</small>'+controls+'</td></tr>';
}
/* Rank by exact weighted stage percentage, with ungraded students last. */
const OF_ALL_CLASSES='جميع الشعب الثلاث';
let ofSortMode='serial';
function ofRankedStudents(rows,mode='serial'){
 const staged=(rows||[]).map(r=>({row:r,stage:ofStage(r.marks||{})}));
 const bySerial=(a,b)=>OF_CLASSES.indexOf(a.row.class_name)-OF_CLASSES.indexOf(b.row.class_name)||Number(a.row.serial_no)-Number(b.row.serial_no)||String(a.row.student_id||'').localeCompare(String(b.row.student_id||''));
 const byScore=(a,b)=>a.stage.percent===null?(b.stage.percent===null?bySerial(a,b):1):b.stage.percent===null?-1:(b.stage.earned*a.stage.max-a.stage.earned*b.stage.max)||bySerial(a,b);
 staged.sort(byScore);let rank=0,previous=null;
 staged.forEach((x,i)=>{if(x.stage.percent===null)x.rank=null;else{if(!previous||x.stage.earned*previous.max!==previous.earned*x.stage.max)rank=i+1;x.rank=rank;previous=x.stage;}});
 if(mode!=='desc')staged.sort(bySerial);
 return staged;
}
function ofStageCounts(rows){
 const counts={a:0,b:0,c:0,d:0,e:0,none:0};
 for(const r of rows||[])counts[ofStage(r.marks||{}).level]++;
 return counts;
}
function ofStageStatistics(rows){
 const n=(rows||[]).length,counts=ofStageCounts(rows);
 return '<section class="of-stage-statistics" aria-label="إحصاء المستويات التحصيلية"><h3>توزيع الطلاب حسب المستوى المرحلي</h3><div class="of-stage-stat-grid">'+Object.entries(OF_STAGE_COLORS).map(([k,v])=>'<article class="of-stage-stat of-stage-'+k+'"><strong>'+ (k==='none'?'غير مرصود':'المستوى '+ofSafe(v[0]))+'</strong><b>'+ofNumber(counts[k])+'</b><small>'+ofNumber(n?counts[k]/n*100:0)+'٪ من '+ofNumber(n)+' طالبًا</small></article>').join('')+'</div></section>';
}
function ofSortReport(report,mode=ofSortMode){return {...report,students:ofRankedStudents(report?.students||[],mode).map(x=>x.row)}}
function ofTable(report){
 const students=ofSortReport(report).students;
 const cols=['serial','name','diagnostic',...Array(9).fill('mark'),'subtotal','final','total','level','a-green','a-yellow','a-red','indicator','behavior','remarks','actions'];
 return '<div class="of-table-scroll"><table class="of-table" dir="rtl">'+
 '<colgroup>'+cols.map(c=>'<col class="of-col-'+c+'">').join('')+'</colgroup>'+
 '<thead><tr class="of-group-row">'+
 '<th rowspan="2">م</th><th rowspan="2">اسم الطالب</th><th rowspan="2" class="of-diagnostic-head">الاختبار التشخيصي<br>١٠ درجات<br><small>خارج المجموع</small></th>'+
 '<th colspan="2">الأعمال الشفوية</th><th colspan="2">الواجبات المنزلية</th>'+
 '<th colspan="2">الأسئلة القصيرة</th><th colspan="2">الاختبارات القصيرة</th>'+
 '<th rowspan="2">المشروع<br>١٠</th><th rowspan="2" class="of-summary-head">مجموع<br>٦٠</th>'+
 '<th rowspan="2" class="of-summary-head of107-final-head">النهائي<br>٤٠</th><th rowspan="2" class="of-summary-head">المجموع<br>١٠٠</th>'+
 '<th rowspan="2">المستوى المرحلي</th><th colspan="4" class="of-indicator-head">نقاط A — مستقلة عن الدرجات</th>'+
 '<th rowspan="2" class="of-behavior-head">ملاحظات سلوكية ويومية<br><small>العدد والسجل السابق</small></th><th rowspan="2">الملاحظات</th><th rowspan="2">إجراء</th></tr>'+
 '<tr class="of-subhead">'+
 '<th>١ /٥</th><th>٢ /٥</th><th>١ /٥</th><th>٢ /٥</th>'+
 '<th>١ /٥</th><th>٢ /٥</th><th>١ /١٠</th><th>٢ /١٠</th><th class="of-a-green">A+١ /٥٠</th><th class="of-a-yellow">A+٢ /٥٠</th><th class="of-a-red">A− /١٠٠</th><th class="of-a-white">الصافي /١٠٠</th></tr></thead>'+
 '<tbody>'+students.map(ofRow).join('')+'</tbody></table></div>';
}
function ofStats(report){
 const rows=report?.students||[],fully=rows.filter(x=>x.marks?.complete).length;
 return '<div class="of-stats">'+[
 ['عدد الطلاب',rows.length],['المكتمل /١٠٠',fully],['المعتمد',report?.approved_count||0],
 ['المجموع الفصلي',60],['النهائي',40]
 ].map(([label,num])=>'<article><b>'+ofNumber(num)+'</b><span>'+label+'</span></article>').join('')+'</div>';
}
function ofPage(){
 const r=ofState.report;
 if(r&&ofEdit()&&!ofState.behavior.loading&&
  (ofState.behavior.token!==auth.token||(!ofState.behavior.loaded&&!ofState.behavior.error)))
  Promise.resolve().then(()=>ofLoadBehavior());
 const certStudents=r?.students||[];
 const certValid=certStudents.some(s=>String(s.serial_no)===String(ofState.certificateSerial));
 const certOptions='<option value="">— اختر الطالب —</option>'+certStudents.map(s=>
  '<option value="'+ofSafe(s.serial_no)+'"'+(String(s.serial_no)===String(ofState.certificateSerial)?' selected':'')+'>'+
  ofNumber(s.serial_no)+' — '+ofSafe(s.full_name||'الطالب')+'</option>').join('');
 const classes=OF_CLASSES.map(c=>'<option'+(ofState.className===c?' selected':'')+'>'+c+'</option>').join('');
 return '<div class="container of-page" dir="rtl">'+
 '<header class="of-hero"><span>وزارة التربية والتعليم • المدرسة: الحسين بن علي للتعليم الأساسي</span>'+
 '<h1>📋 استمارة رصد درجات الرياضيات</h1>'+
 '<p>العام الدراسي ٢٠٢٦ / ٢٠٢٧ م — رصد فعلي مستقل عن الدرجات التقديرية السابقة</p></header>'+
 '<div class="of-term-switch">'+
 '<button type="button" data-of-term="1" class="'+(ofState.term===1?'active':'')+'">الفصل الدراسي الأول</button>'+
 '<button type="button" data-of-term="2" class="'+(ofState.term===2?'active':'')+'">الفصل الدراسي الثاني</button></div>'+
 '<section class="of-panel of-tools"><label>الشعبة<select id="ofClassSelect">'+classes+'</select></label>'+
 '<label>ترتيب الطلاب<select id="ofSortMode"><option value="serial" '+(ofSortMode==='serial'?'selected':'')+'>الرقم التسلسلي</option><option value="desc" '+(ofSortMode==='desc'?'selected':'')+'>الأعلى درجة إلى الأقل (النسبة المرحلية)</option></select></label>'+
 '<button type="button" class="of-soft" id="ofShowAllClasses">عرض درجات الشعب الثلاث وترتيبها</button>'+
 '<label>حجم واتجاه الورق<select id="ofPrintSize">'+
 [['a3-landscape','A3 أفقي (الأوضح للكشف الكبير)'],['a4-landscape','A4 أفقي'],['a4-portrait','A4 عمودي (بطاقة لكل طالب)']].map(x=>
 '<option value="'+x[0]+'"'+(ofState.paper===x[0]?' selected':'')+'>'+x[1]+'</option>').join('')+
 '</select></label>'+
 '<div class="of-certificate-tools" role="group" aria-label="شهادة درجات الطالب">'+
 '<label class="of-certificate-picker">شهادة درجات طالب محدد'+
 '<select id="ofCertificateStudent" aria-label="اختر الطالب لإصدار شهادة درجاته" '+(!r?'disabled':'')+'>'+certOptions+'</select></label>'+
 '<div class="of-certificate-actions">'+
 '<button type="button" data-of-certificate="print" class="of-primary" '+(!certValid?'disabled':'')+'>🖨️ طباعة شهادة الطالب / PDF</button>'+
 '<button type="button" data-of-certificate="download" class="of-soft" '+(!certValid?'disabled':'')+'>⬇️ تنزيل نسخة الشهادة</button></div>'+
 '<small>متاحة في جميع مراحل الرصد، ولو لم تكتمل الدرجات. تظهر الملاحظات بعد الدرجات إذا كانت ظاهرة في سجل الطالب، وتُستبعد عند إخفائها. زر التنزيل يحفظ ملف HTML قابلًا للطباعة؛ ولحفظ PDF اختر ذلك من نافذة الطباعة.</small></div>'+
 '<div class="of-toolbar">'+
 '<button id="ofRefresh" type="button" class="of-soft">تحديث الكشف</button>'+ (ofEdit()?'<button id="ofBehaviorRefresh" type="button" class="of-soft">↻ تحديث الملاحظات السلوكية</button>':'')+
 '<button type="button" data-of-print="class" class="of-primary" '+(!r?'disabled':'')+'>🖨️ طباعة الشعبة الحالية / PDF</button>'+
 '<button type="button" data-of-print="all" class="of-soft">طباعة الشعب الثلاث</button>'+
  '<button type="button" data-of116-open="register" class="of-primary">كشف الأعمال الفصلية /٦٠ — الشعب الثلاث (PDF)</button>'+
 '<button type="button" data-of-print="both" class="of-soft">طباعة الفصلين للشعبة</button><button type="button" data-a100-results class="of-primary">نتائج وترتيب نقاط A والشهادات</button></div>'+
 '<div class="of-info"><b>تنبيه:</b> التشخيص مستقل عن المجموع، ومؤشر A+ وA− بعد المجموع من ١٠٠، ولا يحتسب ضمن الدرجة.<br>'+
 'نقاط A = الموجب الأول (٥٠) + الموجب الثاني (٥٠) − السالب (١٠٠)، بحد أدنى صفر وأقصى ١٠٠. إذا أدخلت رصيدًا إجماليًا أكبر من ٥٠ في الأول، يُوزع تلقائيًا بين الموجبين؛ ويمكن تعديل كل عمود مستقلًا.<br>'+
 'يظهر المستوى المرحلي (أ، ب، ج، د، هـ) فور إدخال أي درجة، ويتغير حسب نسبة مجموع الدرجات المرصودة حتى قبل الحفظ. يبقى الإجمالي النهائي غير مكتمل حتى رصد جميع العناصر. وتُحفظ درجات جميع الطلاب التي تغيّرت بضغطة واحدة على زر «حفظ جميع التعديلات» أسفل الكشف.<br>'+
  'المستوى المرحلي يُحسب من مجموع البنود المرصودة، والعلاج لد/هـ والإثراء لأ/ب. (*) يعني مجموعًا جزئيًا غير مكتمل.<br>'+
  'الملاحظات السلوكية واليومية تُقرأ مباشرة من سجل «ملفات الطلاب والسلوك» بحسب تصنيفها المحفوظ؛ عددها لا يتأثر بإخفاء النص، وزر (+) للإضافة و(−) لفتح السجل وحذف ملاحظة بعد التأكيد.</div></section>'+
 (ofState.error?'<p class="of-error">'+ofSafe(ofState.error)+'</p>':'')+
 (ofState.message?'<p class="of-message">'+ofSafe(ofState.message)+'</p>':'')+
 (ofState.loading?'<p class="of-loading">جارٍ جلب أسماء الطلبة ودرجاتهم المسجلة…</p>':'')+
 (r?'<section class="of-panel"><div class="of-sheet-title"><h2>الصف السادس — '+ofSafe(ofState.className)+
 ' — الفصل الدراسي '+ofTerm(ofState.term)+'</h2>'+
 '<p>آخر تحديث للبيانات: '+ofSafe(ofDate(r.updated_at))+
 ' • تاريخ استخراج الكشف: '+ofSafe(ofDate(r.generated_at))+'</p></div>'+
 ofStats(r)+ofStageStatistics(r.students)+ofTable(r)+ofColorLegend()+
 '<div class="of-save-bar" role="group" aria-label="الحفظ الجماعي لدرجات الشعبة">'+
 '<button id="ofSaveAll" type="button" class="of-save-all" '+
 (!ofEdit()||!ofChangedStudents().length?'disabled':'')+'>💾 حفظ جميع التعديلات للشعبة</button>'+
 '<span id="ofPendingCount" role="status" aria-live="polite">تعديلات غير محفوظة لدى '+
 ofNumber(ofChangedStudents().length)+' طالب</span>'+
 '<small>زر واحد يحفظ كل درجة جرى إدخالها أو تعديلها في الشعبة دون الحاجة للحفظ أمام كل اسم.</small></div>'+
 '<div class="of-legend"><b>رموز المستويات:</b> A (أ) من ٩٠ إلى ١٠٠؛ B (ب) من ٨٠ إلى ٨٩؛ C (ج) من ٦٥ إلى ٧٩؛ D (د) من ٥٠ إلى ٦٤؛ E (هـ) من صفر إلى ٤٩.'+
 '<p>يظهر المستوى المرحلي حتى قبل اكتمال الرصد، ولا يعرض الإجمالي النهائي قبل اكتمال عناصره. ويمكن طباعة المسودات في أي وقت.</p></div></section>':
 '<section class="of-panel"><p>اختر الشعبة والفصل لعرض كشف الطلاب المسجلين.</p></section>')+
 '<div class="of-signatures-screen">'+ofSignatureTable()+'</div>'+
  '<footer class="of-footer"><span>الإعداد والإشراف: الأستاذ سعيد بن جمعة بن عبدالله البريكي</span>'+
 '<span>مدير المدرسة: الأستاذ عبد الله بن علي العيسائي</span></footer></div>';
}
async function ofLoad(force=false){
 if(!ofRead()||ofState.loading)return;
 const key=ofKey(),loadToken=auth.token;
 if(!force&&(ofState.reportKey===key||ofState.attemptedKey===key))return;
 ofState.loading=true;ofState.attemptedKey=key;ofState.error='';ofState.message='';
 if(ofState.reportKey!==key)ofState.report=null;
 render();
 try{
  const d=await ofCall('class_report',{class_name:ofState.className,term:ofState.term});
  if(key!==ofKey()||auth.token!==loadToken)return;
  ofState.report=d.report;ofState.reportKey=key;
 }catch(err){if(key===ofKey()&&auth.token===loadToken)ofState.error=ofError(err)}
 finally{ofState.loading=false;if(state.page==='dashboard'&&auth.section==='official_register')render()}
}
function ofFindStudent(serial){return ofState.report?.students?.find(x=>Number(x.serial_no)===Number(serial))}
function ofDraft(row){
 const serial=Number(row.dataset.ofSerial);
 const values={};
 row.querySelectorAll('[data-of-field]').forEach(input=>{values[input.dataset.ofField]=input.value});
 return {serial,values};
}
function ofUpdateTotals(row){
 ofAOverflow(row);
 const s=ofFindStudent(row.dataset.ofSerial);if(!s)return;
 const {serial,values}=ofDraft(row);
 ofState.drafts[ofRowKey(serial)]=values;
 const marks={...s.marks,...values};
 const totals=ofCourse(marks);
 const subtotal=row.querySelector('[data-of-subtotal]');
 const total=row.querySelector('[data-of-total]');
 const level=row.querySelector('[data-of-level]');
 if(subtotal)subtotal.textContent=totals.seen===0?'—':ofNumber(totals.sum)+(totals.seen===9?'':'*');
 if(total)total.textContent=totals.total===null?'—':ofNumber(totals.total);
 if(level){const st=ofStage(marks);level.textContent=ofCategory({...s,marks}).label+(st.percent==null?'':' • '+ofNumber(st.percent)+'٪');delete level.dataset.ofBand;}
 const stage=ofCategory({...s,marks});row.classList.remove(...Object.keys(OF_STAGE_COLORS).map(k=>'of-stage-'+k));row.classList.add(stage.css);const label=row.querySelector('.of-band-label');if(label)label.textContent=stage.label+' • '+stage.detail;
 const indicator=row.querySelector('[data-of-indicator]');
 if(indicator){
  const net=ofA100(values);indicator.textContent=net===null?'—':ofNumber(net);
 }
 ofUpdateSaveIndicator();
}
const OF_SAVE_FIELDS=['diagnostic_score','a_plus_points','a_plus_second','a_minus_points','remarks',...OF_FIELDS.map(([k])=>k)];
function ofCompareValue(field,value){
 if(field==='remarks')return String(value??'').trim();
 if(value===null||value===undefined||value==='')return null;
 const n=Number(value);
 return Number.isFinite(n)?n:String(value);
}
function ofIsChanged(s){
 if(s.marks?.status==='approved')return false;
 const values=ofState.drafts[ofRowKey(s.serial_no)];
 if(!values)return false;
 return OF_SAVE_FIELDS.some(f=>ofCompareValue(f,values[f])!==ofCompareValue(f,s.marks?.[f]));
}
function ofChangedStudents(){return (ofState.report?.students||[]).filter(ofIsChanged)}
function ofUpdateSaveIndicator(){
 const changed=ofChangedStudents(),label=document.getElementById('ofPendingCount');
 const button=document.getElementById('ofSaveAll');
 if(button)button.disabled=!ofEdit()||ofState.savingAll||changed.length===0;
 if(label)label.textContent=ofState.savingAll?'جارٍ حفظ تعديلات الشعبة…':
  changed.length?'تعديلات غير محفوظة لدى '+ofNumber(changed.length)+' طالب':'جميع التعديلات محفوظة';
 document.querySelectorAll('[data-of-serial]').forEach(tr=>{
  const s=ofFindStudent(tr.dataset.ofSerial),status=tr.querySelector('[data-of-status]');
  if(!s)return;
  const dirty=ofIsChanged(s);
  tr.classList.toggle('of-dirty',dirty);
  if(status&&s.marks?.status!=='approved')
   status.textContent=dirty?'غير محفوظ':s.marks?.status==='draft'?'مسودة محفوظة':'لم يُرصد';
 });
}
function ofValidatedPayload(s,values){
 const student='الطالب رقم '+ofNumber(s.serial_no)+': ';
 const diag=values.diagnostic_score;
 if(diag!==''&&diag!=null&&(!Number.isFinite(Number(diag))||Number(diag)<0||Number(diag)>10))
  throw Error(student+'درجة التشخيص من صفر إلى ١٠ فقط.');
 const fields={serial_no:Number(s.serial_no),expected_revision:s.marks?.revision||0,
  diagnostic_max:10,diagnostic_score:diag===''||diag==null?null:Number(diag),
  remarks:String(values.remarks||'').trim()};
 for(const key of ['a_plus_points','a_plus_second','a_minus_points']){
  const v=values[key];
  if(v!==''&&v!=null&&(!Number.isInteger(Number(v))||Number(v)<0||Number(v)>(key==='a_minus_points'?100:50)))
   throw Error(student+'حد الموجب ٥٠ لكل عمود، وحد السالب ١٠٠.');
  fields[key]=v===''||v==null?null:Number(v);
 }
 for(const [key,label,max] of OF_FIELDS){
  const v=values[key];
  if(v!==''&&v!=null&&(!Number.isInteger(Number(v))||Number(v)<0||Number(v)>max))
   throw Error(student+'درجة '+label+' يجب أن تكون من صفر إلى '+ofNumber(max)+'.');
  fields[key]=v===''||v==null?null:Number(v);
 }
 return fields;
}
async function ofSaveAll(onlySerial){
 if(!ofEdit()||ofState.savingAll||ofState.loading||!ofState.report||ofState.reportKey!==ofKey())return;
 const changed=ofChangedStudents().filter(s=>typeof onlySerial!=='number'||Number(s.serial_no)===onlySerial);
 if(!changed.length){ofUpdateSaveIndicator();return}
 let rows;
 try{
  rows=changed.map(s=>{
   const tr=document.querySelector('[data-of-serial="'+s.serial_no+'"]');
   if(tr&&[...tr.querySelectorAll('[data-of-field]')].some(el=>el.validity?.badInput))
    throw Error('تحقق من خانة الدرجة لدى الطالب رقم '+ofNumber(s.serial_no)+'.');
   return ofValidatedPayload(s,ofState.drafts[ofRowKey(s.serial_no)]);
  });
 }catch(err){ofState.error=String(err.message||err);window.alert(ofState.error);return}
 const scroll=document.querySelector('.of-table-scroll'),top=scroll?.scrollTop??0,left=scroll?.scrollLeft??0;
 const activityScroll=document.querySelector('.v54-entry-list'),activityTop=activityScroll?.scrollTop??0,pageY=window.scrollY;
 const saveToken=auth.token,saveKey=ofKey(),saveReport=ofState.report;
 const sameContext=()=>auth.token===saveToken&&ofKey()===saveKey&&ofState.report===saveReport;
 ofState.savingAll=true;ofState.error='';ofState.message='';
 document.querySelectorAll('[data-of-field], [data-of-approve], [data-of-reopen], [data-of-term], #ofClassSelect, #ofRefresh, [data-v54-field], [data-v54-mode], [data-v54-step], [data-v54-save], #v54-student, #v54-group')
  .forEach(el=>el.disabled=true);
 ofUpdateSaveIndicator();
 try{
  const key=ofKey();
  const data=await ofCall('save_batch',{class_name:ofState.className,term:ofState.term,rows});
  if(!sameContext())return;
  const saved=data.saved||[],failed=data.failed||[];
  for(const item of saved){
   const student=ofFindStudent(item.serial_no);
   if(!student||!item.marks||!changed.some(x=>Number(x.serial_no)===Number(item.serial_no)))continue;
   student.marks=item.marks;
   if(item.differentiation)student.differentiation=item.differentiation;
   delete ofState.drafts[ofRowKey(item.serial_no)];
   if(item.marks?.updated_at)ofState.report.updated_at=item.marks.updated_at;
  }
  if(saved.length)ofState.message='تم حفظ تعديلات '+ofNumber(saved.length)+' طالب بنجاح بضغطة واحدة.';
  if(failed.length)ofState.error='تعذّر حفظ '+ofNumber(failed.length)+' طالب: '+
   failed.map(x=>'رقم '+ofNumber(x.serial_no)+' ('+ofError(x.error)+')').join('، ')+
   '. بقيت تعديلاتهم غير المحفوظة متاحة لإعادة المحاولة.';
  if(!saved.length&&!failed.length)ofState.error='لم تؤكد الخدمة حفظ أي درجات، ولم تُحذف المدخلات.';
 }catch(err){
  if(sameContext()){ofState.error=ofError(err)+'. بقيت درجات الطلاب المدخلة متاحة لإعادة المحاولة.';window.alert(ofState.error);}
 }finally{
  ofState.savingAll=false;
  if(auth.token===saveToken&&state.page==='dashboard'&&auth.section==='official_register'){
   render();
   const next=document.querySelector('.of-table-scroll');
   if(next){next.scrollTop=top;next.scrollLeft=left}
   const nextActivity=document.querySelector('.v54-entry-list');if(nextActivity)nextActivity.scrollTop=activityTop;
   window.scrollTo(0,pageY);ofUpdateSaveIndicator();
  }
 }
}
async function ofApproval(serial,reopen){
 if(!ofAdmin()||ofState.savingAll)return;
 if(ofChangedStudents().length){
  window.alert('احفظ جميع التعديلات أولًا قبل الاعتماد أو إعادة الفتح.');return;
 }
 const s=ofFindStudent(serial);if(!s)return;
 const action=reopen?'reopen_row':'approve_row';
 if(!window.confirm(reopen?'هل تريد إعادة فتح درجات هذا الطالب للتعديل؟':'اعتماد درجات هذا الطالب النهائية وإغلاق تعديلها؟'))return;
 try{
  const d=await ofCall(action,{class_name:ofState.className,term:ofState.term,
   serial_no:serial,expected_revision:s.marks.revision||0});
  s.marks=d.marks;ofState.message=reopen?'أعيد فتح الرصد للتعديل.':'اعتمدت درجات الطالب.';
  render();
 }catch(err){window.alert(ofError(err))}
}
const ofSignatureTable=()=>'<table class="of-signatures" dir="rtl"><tbody>'+
 '<tr><th>المعلم<br><b>سعيد جمعة عبدالله البريكي</b></th><th>المعلم الأول<br><b>أحمد العجمي</b></th>'+
 '<th>المشرف التربوي<br><b>حمود السعيدي</b></th><th>مدير المدرسة<br><b>عبد الله علي العيسائي</b></th></tr>'+
 '<tr><td>التوقيع: ........................</td><td>التوقيع: ........................</td>'+
 '<td>التوقيع: ........................</td><td>التوقيع: ........................</td></tr></tbody></table>';
function ofPrintedTable(report){
 const rows=report.students||[];
 return '<table class="of-print-table"><thead><tr><th rowspan="2">م</th><th rowspan="2">اسم الطالب</th>'+
 '<th rowspan="2">تشخيصي /١٠</th><th colspan="2">الأعمال الشفوية</th><th colspan="2">الواجبات المنزلية</th>'+
 '<th colspan="2">الأسئلة القصيرة</th><th colspan="2">الاختبارات القصيرة</th>'+
 '<th rowspan="2">مشروع /١٠</th><th rowspan="2">المجموع /٦٠</th><th rowspan="2">النهائي /٤٠</th>'+
 '<th rowspan="2">الإجمالي /١٠٠</th><th rowspan="2">المستوى المرحلي</th>'+
 '<th rowspan="2">A+١ /٥٠</th><th rowspan="2">A+٢ /٥٠</th><th rowspan="2">A− /١٠٠</th><th rowspan="2">صافي A /١٠٠</th><th rowspan="2">الملاحظات</th></tr>'+
 '<tr>'+[5,5,5,5,5,5,10,10].map((n,i)=>'<th>'+(i%2+1)+' /'+n+'</th>').join('')+'</tr></thead><tbody>'+
 rows.map(row=>{
  const v=row.marks||{},c=ofCourse(v),diag=v.diagnostic_score==null?'—':ofNumber(v.diagnostic_score)+'/١٠';
  const fields=OF_FIELDS.slice(0,9).map(([k])=>'<td>'+ofPrintMark(v[k])+'</td>').join('');
  return '<tr class="'+ofCategory(row).css+'"><td>'+ofNumber(row.serial_no)+'</td><td class="of-print-name">'+ofSafe(row.full_name)+'</td>'+
   '<td>'+diag+'</td>'+fields+'<td class="of107-print-total">'+(c.seen===0?'—':ofNumber(c.sum)+(c.complete?'':'*'))+'</td>'+
   '<td class="of107-print-total">'+ofPrintMark(v.final_exam)+'</td><td class="of107-print-total">'+(c.total===null?'—':ofNumber(c.total))+'</td>'+
   '<td>'+ofSafe(ofCategory(row).label)+(ofStage(v).percent==null?'':' • '+ofNumber(ofStage(v).percent)+'٪')+'</td><td>'+ofPrintMark(v.a_plus_points)+'</td><td>'+ofPrintMark(v.a_plus_second)+'</td><td>'+ofPrintMark(v.a_minus_points)+'</td><td>'+ofPrintMark(ofA100(v))+'</td>'+
   '<td>'+ofSafe(v.remarks||'')+'</td></tr>';
 }).join('')+'</tbody></table>';
}
const ofPrintMark=v=>v===null||v===undefined?'—':ofNumber(v);
function ofPrintedCards(report){
 return '<div class="of-print-cards">'+(report.students||[]).map(row=>{
  const m=row.marks||{},c=ofCourse(m);
  return '<article class="of-print-card '+ofCategory(row).css+'"><h3>'+ofNumber(row.serial_no)+' — '+ofSafe(row.full_name)+'</h3>'+
  '<p>الاختبار التشخيصي: '+(m.diagnostic_score==null?'لم يرصد':ofNumber(m.diagnostic_score)+' من ١٠')+'</p>'+
  '<div class="of-print-card-grid">'+OF_FIELDS.map(([k,label,max])=>
  '<span>'+ofSafe(label)+': '+ofPrintMark(m[k])+' / '+max+'</span>').join('')+'</div>'+
  '<p>الأعمال الفصلية: '+ofNumber(c.sum)+' /٦٠'+(c.complete?'':' (غير مكتملة)')+
  ' | الإجمالي: '+(c.total===null?'—':ofNumber(c.total)+' /١٠٠')+
  ' | المستوى المرحلي: '+ofSafe(ofCategory(row).label)+(ofStage(m).percent==null?'':' • '+ofNumber(ofStage(m).percent)+'٪')+'</p><p>A± غير الرسمي: '+ofPrintMark(ofA100(m))+' /١٠٠'+
  ' • الملاحظات: '+ofSafe(m.remarks||'—')+'</p></article>';
 }).join('')+'</div>';
}
function ofPrintableDocument(reports,paper){
 const portrait=paper==='a4-portrait',all=reports.flat();
 const paperSize=paper==='a3-landscape'?'A3 landscape':paper==='a4-portrait'?'A4 portrait':'A4 landscape';
 return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'+
 '<title>استمارة رصد الرياضيات ٢٠٢٦–٢٠٢٧</title><style>'+
 '@page{size:'+paperSize+';margin:8mm}*{box-sizing:border-box}body{direction:rtl;font:9pt Tahoma,Arial,sans-serif;color:#173d56}'+
 'header{text-align:center;border-bottom:2px solid #ad833c;padding-bottom:3mm}h1{font-size:18pt;margin:0;color:#135780}'+
 'h2{font-size:12pt;margin:5mm 0 2mm;color:#9a6b2b}.of-sheet{break-before:page} .of-sheet:first-of-type{break-before:auto}'+
 '.of-meta{display:flex;justify-content:space-between;gap:4mm;margin:2mm 0 3mm;font-size:9pt}'+
 '.of-print-table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:'+(paper==='a3-landscape'?'8':'6')+'pt}'+
 '.of-print-table th,.of-print-table td{border:1px solid #91aabb;padding:1.7mm .7mm;text-align:center;overflow-wrap:anywhere}'+
 '.of-print-table th{background:#e4f0f6}.of-print-table tr{break-inside:avoid}'+
 '.of-print-table tbody tr.of-band-green td,.of-print-card.of-band-green{background:#def5e2}'+
 '.of-print-table tbody tr.of-band-yellow td,.of-print-card.of-band-yellow{background:#fff4c6}'+
 '.of-print-table tbody tr.of-band-pink td,.of-print-card.of-band-pink{background:#ffe0e9}'+
 '.of-print-table tbody tr.of-band-blue td,.of-print-card.of-band-blue{background:#e5f2ff}'+
 Object.entries(OF_STAGE_COLORS).map(([k,v])=>'.of-print-table tbody tr.of-stage-'+k+' td,.of-print-card.of-stage-'+k+'{background:'+v[2]+'}').join('')+
 '.of-print-table tbody tr td,.of-print-card{print-color-adjust:exact;-webkit-print-color-adjust:exact}'+
 '.of-print-table .of-print-name{width:21%;font-weight:bold;text-align:right;white-space:nowrap;font-size:'+(paper==='a3-landscape'?'7':'5.5')+'pt;overflow-wrap:normal}'+
 '.of-print-table .of107-print-total{font-size:'+(paper==='a3-landscape'?'11':'9')+'pt;font-weight:900;color:#174f37;white-space:nowrap}'+
 '.of-print-cards{display:grid;grid-template-columns:1fr;gap:4mm}.of-print-card{border:1px solid #aaa;break-inside:avoid;padding:3mm}'+
 '.of-print-card h3{margin:0;font-size:12pt}.of-print-card p{margin:2mm 0}.of-print-card-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:1mm}'+
 '.of-print-card-grid span{border:1px solid #ccc;padding:2mm;font-size:8pt}'+
 'footer{display:flex;justify-content:space-between;gap:4mm;margin-top:4mm;border-top:1px solid #b99d57;padding-top:3mm;font-size:8pt}'+
 '.of-legend{font-size:8pt;margin:2mm 0;color:#495967}.of-signatures{width:100%;border-collapse:collapse;margin-top:4mm;font-size:7pt;table-layout:fixed}.of-signatures th,.of-signatures td{border:1px solid #9eb5c2;padding:2mm 1mm;text-align:center}.of-signatures th{background:#f0f7fa;font-weight:normal}.of-signatures b{font-weight:bold;font-size:7pt}.of-signatures td{height:13mm}@media print{body{margin:0}}'+
 '</style></head><body><header><p>وزارة التربية والتعليم — مدرسة الحسين بن علي للتعليم الأساسي</p>'+
 '<h1>استمارة رصد درجات الرياضيات — ٢٠٢٦ / ٢٠٢٧ م</h1></header>'+
 all.map(r=>'<section class="of-sheet"><h2>الصف السادس — '+ofSafe(r.class_name)+
 ' — الفصل الدراسي '+ofTerm(r.term)+'</h2>'+
 '<div class="of-meta"><span>عدد الطلاب: '+ofNumber(r.count)+'</span>'+
 '<span>آخر تحديث للرصد: '+ofSafe(ofDate(r.updated_at))+'</span>'+
 '<span>تاريخ الطباعة: '+ofSafe(ofDate(new Date().toISOString()))+'</span></div>'+
 (portrait?ofPrintedCards(r):ofPrintedTable(r))+
 '<p class="of-legend">(*) مجموع جزئي لم تكتمل عناصره. الاختبار التشخيصي ومؤشر A± من ١٠٠ خارج حساب الإجمالي. '+
 'المستويات: أ ٩٠–١٠٠؛ ب ٨٠–٨٩؛ ج ٦٥–٧٩؛ د ٥٠–٦٤؛ هـ ٠–٤٩. الألوان المرحلية: أ لؤلؤي؛ ب أزرق؛ ج أخضر؛ د ذهبي؛ هـ وردي.</p>'+ofSignatureTable()+
 '<footer><span>الإعداد والإشراف: الأستاذ سعيد بن جمعة بن عبدالله البريكي</span>'+
 '<span>مدير المدرسة: الأستاذ عبد الله بن علي العيسائي</span></footer></section>').join('')+
 '</body></html>';
}

const ofCertificateMark=v=>v===null||v===undefined||v===''?'—':ofNumber(v);
function ofCertificateDocument(s){
 const m=s.marks||{},r=ofCourse(m),serial=Number(s.serial_no),cls=ofState.className;
 const shown=!ofState.behavior.hidden?.[cls+'|'+serial];
 const notes=shown&&ofEdit()?ofBehaviorNotes(s):[];
 const remarks=shown?String(m.remarks||'').trim():'';
 const approved=m.status==='approved'&&r.total!==null;
 const indicator=ofPrintMark(ofA100(m));
 const rows=[
 ['تشخيصي خارج المجموع','الاختبار التشخيصي',ofCertificateMark(m.diagnostic_score),'١٠'],
 ...OF_FIELDS.slice(0,9).map(([key,label,max])=>['أعمال الفصل',label,ofCertificateMark(m[key]),ofNumber(max)]),
 ['مجموع أعمال الفصل',r.seen===9?'المجموع الفصلي':'المجموع المرحلي ('+ofNumber(r.seen)+' من ٩ بنود)',r.seen?ofNumber(r.sum):'—','٦٠'],
 ['النهائي','الاختبار النهائي',ofCertificateMark(m.final_exam),'٤٠'],
 ['المجموع النهائي','المجموع من ١٠٠',r.total===null?'غير مكتمل':ofNumber(r.total),'١٠٠'],
 ['المستوى','التقدير النهائي',r.level||'غير محدد','—'],
 ['نقاط A','A+ الأول',ofPrintMark(m.a_plus_points),'٥٠'],['نقاط A','A+ الثاني',ofPrintMark(m.a_plus_second),'٥٠'],['نقاط A','A− الخصم',ofPrintMark(m.a_minus_points),'١٠٠'],['مؤشر استرشادي','صافي A (خارج المجموع)',indicator,'١٠٠']
 ].map(([group,label,value,max])=>'<tr><td>'+ofSafe(group)+'</td><td>'+ofSafe(label)+'</td>'+
  '<td>'+ofSafe(value)+'</td><td>'+ofSafe(max)+'</td></tr>').join('');
 const history=notes.map((n,i)=>'<article class="of-cert-note"><b>'+ofNumber(i+1)+' ـ '+
  (n.category==='daily'?'يومية':'سلوكية')+' • '+ofSafe(n.note_date||'بدون تاريخ')+'</b>'+
  '<p>'+ofSafe(n.description||'')+'</p>'+
  (n.action_taken?'<p><b>الإجراء المتبع :</b> '+ofSafe(n.action_taken)+'</p>':'')+'</article>').join('');
 const noteSection=shown&&(remarks||notes.length)?'<section class="of-cert-notes"><h2>الملاحظات والمتابعة التربوية</h2>'+
  (remarks?'<article class="of-cert-note"><b>ملاحظات سجل الدرجات</b><p>'+ofSafe(remarks)+'</p></article>':'')+
  history+'</section>':'';
 const date=new Intl.DateTimeFormat('ar-OM',{dateStyle:'medium',timeZone:'Asia/Muscat'}).format(new Date());
 return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'+
 '<meta name="viewport" content="width=device-width,initial-scale=1"><title>شهادة درجات الرياضيات — '+ofSafe(s.full_name||'الطالب')+'</title>'+
 '<style>@page{size:A4 portrait;margin:13mm}*{box-sizing:border-box}'+
 'body{direction:rtl;margin:0;background:#eef5f9;font:14px/1.9 Tahoma,Arial,sans-serif;color:#193f5b}'+
 '.of-cert{max-width:840px;margin:18px auto;padding:24px 27px;background:white;border:2px solid #c7dce6;border-radius:15px}'+
 '.of-cert header{text-align:center;padding-bottom:15px;margin-bottom:13px;border-bottom:3px double #ad8d50}'+
 '.of-cert h1{font-size:25px;color:#155a7b;margin:5px 0}.of-cert h2{font-size:18px;color:#175171}'+
 '.of-cert-status{padding:7px 12px;margin:12px 0;background:#fff6db;border:1px solid #d6b675;border-radius:8px;text-align:center;font-weight:900}'+
 '.of-cert-status.approved{background:#e9f6eb;color:#226844;border-color:#a1d1ac}'+
 '.of-cert-meta{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:13px 0}'+
 '.of-cert-meta span{border:1px solid #d8e6ed;background:#f5fafc;padding:6px 10px;border-radius:8px}'+
 '.of-cert table{width:100%;border-collapse:collapse;margin:15px 0;font-size:13px}'+
 '.of-cert th,.of-cert td{padding:7px;border:1px solid #aec4d1;overflow-wrap:anywhere}'+
 '.of-cert th{background:#dcebf3}.of-cert td:nth-child(3),.of-cert td:nth-child(4){text-align:center;font-weight:900}'+
 '.of-cert tr{break-inside:avoid}.of-cert-tip{font-size:11px;color:#6d7885;line-height:1.8}'+
 '.of-cert-notes{margin-top:17px;padding-top:11px;border-top:2px solid #b49a60}'+
 '.of-cert-note{margin:8px 0;padding:9px 12px;background:#f8fbfd;border:1px solid #c9dbe5;border-radius:9px;break-inside:avoid}'+
 '.of-cert-note b{color:#73602d}.of-cert-note p{margin:5px 0;white-space:pre-wrap;overflow-wrap:anywhere}'+
 '.of-cert-footer{display:flex;justify-content:space-between;gap:15px;flex-wrap:wrap;border-top:1px solid #c8dbe5;margin-top:16px;padding-top:10px;font-size:12px}'+
 '.of-cert-tools{text-align:center;margin:15px}.of-cert-tools button{padding:12px 22px;background:#17667e;color:white;border:0;border-radius:8px;cursor:pointer}'+
 '@media print{body{background:white}.of-cert{border:0;margin:0;padding:0;max-width:none}'+
 '.of-cert-tools{display:none}.of-cert-note,.of-cert-meta span,.of-cert th{print-color-adjust:exact;-webkit-print-color-adjust:exact}}'+
 '@media(max-width:550px){.of-cert{padding:13px}.of-cert-meta{grid-template-columns:1fr}}'+
 '</style></head><body><main class="of-cert"><header><small>سلطنة عُمان — وزارة التربية والتعليم</small>'+
 '<div>مدرسة الحسين بن علي للتعليم الأساسي</div><h1>شهادة رصد درجات الطالب — الرياضيات</h1>'+
 '<div>العام الدراسي ٢٠٢٦ / ٢٠٢٧ م • الفصل الدراسي '+ofTerm(ofState.term)+'</div></header>'+
 '<div class="of-cert-status'+(approved?' approved':'')+'">'+(approved?'درجات معتمدة':'كشف متابعة مرحلي — غير معتمد')+'</div>'+
 '<div class="of-cert-meta"><span><b>الطالب :</b> '+ofSafe(s.full_name||'—')+'</span>'+
 '<span><b>الصف والشعبة :</b> '+ofSafe(s.class_name||cls)+'</span>'+
 '<span><b>رقم الطالب :</b> '+ofNumber(serial)+'</span>'+
 '<span><b>تاريخ الإصدار :</b> '+ofSafe(date)+'</span></div>'+
 '<table aria-label="درجات الطالب"><thead><tr><th>المجال</th><th>بند التقييم</th><th>الدرجة المرصودة</th><th>من</th></tr></thead><tbody>'+
 rows+'</tbody></table>'+
 '<p class="of-cert-tip">الاختبار التشخيصي ومؤشر A+ وA− من ١٠٠ لا يدخلان في مجموع ١٠٠. البنود غير المرصودة تظهر بعلامة (—)، ولا يُعرض مجموع نهائي أو مستوى قبل اكتمال البنود المطلوبة. تصدر هذه الشهادة بالدرجات المحفوظة عند الإصدار.</p>'+
 noteSection+
 '<div class="of-cert-footer"><span>معلم المادة: سعيد جمعة عبدالله البريكي</span><span>مدير المدرسة: عبدالله بن علي العيسائي</span></div>'+
 '</main><div class="of-cert-tools"><button type="button" onclick="window.print()">🖨️ طباعة / حفظ PDF</button></div></body></html>';
}
function ofCertificateAction(mode){
 if(!ofRead()||!ofState.report||ofState.loading||ofState.savingAll)return;
 const student=ofFindStudent(ofState.certificateSerial);
 if(!student){window.alert('اختر الطالب من القائمة أولًا.');return}
 if(ofChangedStudents().length){
  window.alert('احفظ جميع التعديلات أولًا؛ الشهادة تعكس الدرجات المحفوظة فقط.');return;
 }
 const b=ofState.behavior;
 const hasHiddenNotes=!!b.hidden?.[ofState.className+'|'+Number(student.serial_no)];
 if(ofEdit()&&!hasHiddenNotes&&(!b.loaded||b.token!==auth.token)){
  window.alert('لم يكتمل تحميل الملاحظات. اضغط «تحديث الملاحظات السلوكية» قبل إصدار الشهادة أو اختر إخفاء الملاحظات لعدم إرفاقها.');return;
 }
 const html=ofCertificateDocument(student);
 if(mode==='download'){
  const blob=new Blob([html],{type:'text/html;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  const cls=(ofState.className.split('/').pop()||'6').trim().replace(/[^٠-٩0-9]/g,'')||'6';
  a.href=url;a.download='AfaqMath_Grade6_Class'+cls+'_Student'+student.serial_no+'_Term'+ofState.term+'.html';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
 }else if(mode==='print'){
  const win=window.open('','_blank');
  if(!win){window.alert('اسمح بفتح النافذة المنبثقة لطباعة الشهادة أو حفظها PDF.');return}
  win.document.open();win.document.write(html);win.onload=()=>{win.focus();win.print()};win.document.close();
 }
}

async function ofPrint(scope){
 if(!ofRead()||ofState.loading||ofState.savingAll)return;
 if(ofChangedStudents().length){
  window.alert('يوجد تعديلات لم تُحفظ. اضغط «حفظ جميع التعديلات» قبل الطباعة حتى تظهر الدرجات الجديدة.');return;
 }
 const paper=ofState.paper;
 let popup=window.open('','_blank');
 if(!popup){window.alert('اسمح بفتح نافذة الطباعة الجديدة من المتصفح.');return}
 popup.document.write('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>تحميل كشف الرصد</title><body style="font:18px Tahoma;text-align:center;margin:80px">يجري إعداد كشف الدرجات للطباعة…</body></html>');
 try{
  let reports=[];
  if(scope==='class'){
   if(!ofState.report)throw Error('لم يُحمّل كشف الشعبة بعد.');
   reports=[ofState.report];
  }else if(scope==='all'){
   const x=await ofCall('all_reports',{term:ofState.term});reports=x.reports||[];
  }else if(scope==='both'){
   const [a,b]=await Promise.all([1,2].map(term=>ofCall('class_report',{term,class_name:ofState.className})));
   reports=[a.report,b.report];
  }
  const html=ofPrintableDocument(reports.map(r=>ofSortReport(r)),paper);
  popup.document.open();popup.document.write(html);
  popup.onload=()=>{popup.focus();popup.print()};
  popup.document.close();
 }catch(err){
  popup.close();window.alert('تعذّر إنشاء الكشف: '+ofError(err));
 }
}
function ofBind(){
 document.getElementById('ofSortMode')?.addEventListener('change',ev=>{if(ofState.savingAll||ofState.loading||ofChangedStudents().length){ev.target.value=ofSortMode;alert('احفظ التعديلات قبل تغيير ترتيب الطلاب.');return}ofSortMode=ev.target.value==='desc'?'desc':'serial';render()});
 document.getElementById('ofShowAllClasses')?.addEventListener('click',()=>{if(ofState.savingAll||ofState.loading||ofChangedStudents().length){alert('احفظ التعديلات قبل عرض الشعب الثلاث.');return}if(typeof window.afaqOpenAllClassResults==='function')window.afaqOpenAllClassResults(ofState.term,ofSortMode);else alert('حدّث الصفحة لتفعيل العرض الجماعي.');});

 document.querySelectorAll('[data-of-term]').forEach(b=>b.addEventListener('click',()=>{
  const value=Number(b.dataset.ofTerm);
  if(value===ofState.term||ofState.savingAll)return;
  if(ofChangedStudents().length){window.alert('احفظ جميع التعديلات قبل تغيير الفصل الدراسي.');return}
  ofState.term=value;ofState.report=null;ofState.reportKey='';ofState.error='';render();ofLoad();
 }));
 document.getElementById('ofClassSelect')?.addEventListener('change',e=>{
  if(ofState.savingAll||ofChangedStudents().length){
   e.target.value=ofState.className;
   if(!ofState.savingAll)window.alert('احفظ جميع التعديلات قبل تغيير الشعبة.');
   return;
  }
  ofState.className=e.target.value;ofState.certificateSerial='';ofState.report=null;ofState.reportKey='';ofState.error='';render();ofLoad();
 });
 document.getElementById('ofPrintSize')?.addEventListener('change',e=>{ofState.paper=e.target.value});
 document.getElementById('ofCertificateStudent')?.addEventListener('change',event=>{
  ofState.certificateSerial=event.target.value;
  document.querySelectorAll('[data-of-certificate]').forEach(button=>{button.disabled=!ofState.certificateSerial});
 });
 document.querySelectorAll('[data-of-certificate]').forEach(button=>
  button.addEventListener('click',()=>ofCertificateAction(button.dataset.ofCertificate)));
 document.getElementById('ofBehaviorRefresh')?.addEventListener('click',()=>ofLoadBehavior(true));
 document.getElementById('ofRefresh')?.addEventListener('click',()=>{
  if(ofState.savingAll)return;
  if(ofChangedStudents().length){window.alert('احفظ جميع التعديلات قبل تحديث الكشف.');return}
  ofLoad(true);
 });
 document.querySelectorAll('[data-of-print]').forEach(b=>b.addEventListener('click',()=>ofPrint(b.dataset.ofPrint)));
 document.querySelectorAll('[data-of-serial]').forEach(tr=>{
  tr.querySelectorAll('[data-of-field]').forEach(input=>input.addEventListener('input',()=>ofUpdateTotals(tr)));
 });
 document.querySelector('.of-table')?.addEventListener('click',event=>{
  const hide=event.target.closest('[data-of-behavior-hide]');
  if(hide){
   const serial=Number(hide.dataset.ofBehaviorHide),s=ofFindStudent(serial);
   if(!s)return;
   const key=ofState.className+'|'+serial;
   ofState.behavior.hidden[key]=!ofState.behavior.hidden[key];
   const cell=hide.closest('.of-behavior');if(cell)cell.innerHTML=ofBehaviorContent(s);
   return;
  }
  const print=event.target.closest('[data-of-behavior-print]');
  if(print){ofPrintBehavior(Number(print.dataset.ofBehaviorPrint));return}
  const open=event.target.closest('[data-of-behavior-open]');
  if(open)void ofOpenBehavior(Number(open.dataset.ofBehaviorSerial),open.dataset.ofBehaviorOpen);
 });
 document.getElementById('ofSaveAll')?.addEventListener('click',ofSaveAll);
 document.querySelectorAll('[data-of-approve]').forEach(b=>b.addEventListener('click',()=>ofApproval(Number(b.dataset.ofApprove),false)));
 document.querySelectorAll('[data-of-reopen]').forEach(b=>b.addEventListener('click',()=>ofApproval(Number(b.dataset.ofReopen),true)));
 ofUpdateSaveIndicator();
 document.getElementById('portalLogout')?.addEventListener('click',()=>{
  ofState.report=null;ofState.reportKey='';ofState.attemptedKey='';ofState.drafts={};ofState.certificateSerial='';ofState.error='';
   ofState.behavior={token:'',loaded:false,loading:false,error:'',roster:[],notes:[],hidden:{}};
 });
}
const ofOldStaffPanel=staffPanel;
staffPanel=function(){
 if(auth.section==='official_register'){
  if(!ofRead())return '<p class="notice">استمارة الرصد متاحة للحسابات المدرسية المصرح لها فقط.</p>';
  return ofPage();
 }
 return ofOldStaffPanel();
};
const ofOldStaffNav=hubStaffNav;
hubStaffNav=function(){
 const existing=ofOldStaffNav();
 if(existing.includes('data-tab="official_register"'))return existing;
 return existing.replace('</div>',
  '<button type="button" data-tab="official_register"'+(auth.section==='official_register'?' class="selected"':'')+
  '>📋 الرصد الفعلي ٢٠٢٦–٢٠٢٧</button></div>');
};
const ofOldStaffDash=hubStaffDashboard;
hubStaffDashboard=function(){
 const h=ofOldStaffDash();
 return h.replace('<details class="hub-staff-old">',
 '<section class="hub-staff-group"><div class="hub-heading"><h2>استمارة الرصد الفعلي — الفصلان الدراسيان</h2></div>'+
 '<div class="hub-gate-grid">'+hubGate('كشف الرصد الفعلي','clipboard-list',
 '٦٠ درجة للأعمال الفصلية، ٤٠ للنهائي، التشخيص والمستوى ومؤشر A± من ١٠٠ خارج المجموع',
 'data-tab="official_register"','gold')+'</div></section>'+
 '<details class="hub-staff-old">');
};
const ofOldLoadForTab=hubLoadForTab;
hubLoadForTab=function(id){
 ofOldLoadForTab(id);
 if(id==='official_register'&&ofRead()&&!ofState.loading&&ofState.reportKey!==ofKey())
  ofLoad();
};
const ofOldAttachPortal=attachPortal;
attachPortal=function(){ofOldAttachPortal();ofBind()};
const ofOldRender=render;
render=function(){
 ofOldRender();
 if(state.page==='dashboard'&&auth.section==='official_register'&&ofRead()&&
  ofState.reportKey!==ofKey()&&!ofState.loading&&ofState.attemptedKey!==ofKey())ofLoad();
};
