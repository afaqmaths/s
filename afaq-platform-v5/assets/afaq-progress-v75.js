/* Protected student progress, history and assessment documents — V5. */
(function(){
'use strict';
const fields=[['diagnostic_score','الاختبار التشخيصي',10],...OF_FIELDS,['remedial','ملفات التغذية الراجعة العلاجية',null],['enrichment','ملفات التغذية الراجعة الإثرائية',null]];
const colors=OF_STAGE_COLORS;
const fmt=v=>v==null?'—':ofNumber(v);
const esc=ofSafe;
const date=v=>v?new Intl.DateTimeFormat('ar-OM',{dateStyle:'medium',timeZone:'Asia/Muscat'}).format(new Date(v)):'—';
const staff=()=>state.page==='dashboard'&&ofEdit()&&!!auth.token;
const parent=()=>state.page==='parent'&&!!hub.parentToken&&!!hub.parentProfile;
const student=()=>state.page==='dashboard'&&auth.user?.role==='student'&&!!auth.token;
const token=()=>parent()?hub.parentToken:auth.token;
let dialog=null,seq=0,ctx=null;
 const own={key:'',term:1,data:null,error:'',busy:false,seq:0,at:0,exams:[],examsLoaded:false,examsRequested:false};
async function call(action,data={}){
 const t=token();if(!t)throw Error('unauthorized');
 const r=await fetch('https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-official-math-2026',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({action,...data})});
 const j=await r.json();if(!r.ok||!j.ok)throw Error(j.error||'تعذر الاتصال');return j;
}
const payload=()=>({student_id:ctx.id,term:ctx.term});
function close(){seq++;ctx=null;if(dialog){if(dialog.open)dialog.close();dialog.remove();dialog=null;}}
function valid(){return ctx&&ctx.token===token()&&(staff()&&state.page==='dashboard'||student()||parent());}
function chart(history){
 const pts=(history||[]).filter(x=>x.percent!=null&&Number.isFinite(Date.parse(x.at))).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));if(!pts.length)return '<p>لا توجد نقاط رصد موثقة بعد.</p>';
 const w=760,h=260,x0=52,x1=738,y0=22,y1=210,lo=Date.parse(pts[0].at),hi=Date.parse(pts.at(-1).at),X=p=>hi===lo?(x0+x1)/2:x0+(Date.parse(p.at)-lo)/(hi-lo)*(x1-x0),Y=p=>y1-Math.min(100,Math.max(0,p))/100*(y1-y0);
 const bands=[['a',90,100],['b',80,90],['c',65,80],['d',50,65],['e',0,50]];
 return '<div class="pr75-chart"><svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="منحنى المستوى المرحلي عبر الزمن">'+bands.map(([k,l,u])=>'<rect x="'+x0+'" y="'+Y(u)+'" width="'+(x1-x0)+'" height="'+(Y(l)-Y(u))+'" fill="'+colors[k][2]+'"/>').join('')+[0,25,50,65,80,90,100].map(n=>'<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(n)+'" y2="'+Y(n)+'" stroke="#758a97" stroke-opacity=".35"/><text x="43" y="'+(Y(n)+4)+'" text-anchor="end" font-size="11" fill="#42596b">'+n+'%</text>').join('')+'<polyline points="'+pts.map(p=>X(p)+','+Y(p.percent)).join(' ')+'" fill="none" stroke="#254e72" stroke-width="2.5"/>'+pts.map(p=>'<circle cx="'+X(p)+'" cy="'+Y(p.percent)+'" r="4.5" fill="'+(colors[p.level]?.[2]||'#fff')+'" stroke="#284d69" stroke-width="1.5"><title>'+esc(date(p.at)+' • '+fmt(p.percent)+'٪')+'</title></circle>').join('')+'<text x="'+x0+'" y="239" font-size="12" fill="#42596b">'+esc(date(pts[0].at))+'</text><text x="'+x1+'" y="239" text-anchor="end" font-size="12" fill="#42596b">'+esc(date(pts.at(-1).at))+'</text></svg></div><p class="pr75-muted">التشخيص بتاريخ ٧ سبتمبر ٢٠٢٦ بحسب التاريخ المعتمد؛ بقية النقاط وفق تواريخ حفظ الدرجات، وليست بالضرورة تواريخ إجراء الاختبارات.</p><details><summary>القيم والتغيرات الموثقة ('+pts.length+')</summary><div class="pr75-history"><table><thead><tr><th>التاريخ</th><th>المرحلة</th><th>الدرجة</th><th>النسبة</th><th>المستوى</th><th>التغير</th></tr></thead><tbody>'+pts.map((p,i)=>'<tr class="of-stage-'+p.level+'"><td>'+esc(date(p.at))+'</td><td>'+(p.kind==='diagnostic'?'تشخيصي':'رصد محفوظ')+'</td><td>'+fmt(p.earned)+' / '+fmt(p.max)+'</td><td>'+fmt(p.percent)+'٪</td><td>'+esc(colors[p.level]?.[0]||'—')+'</td><td>'+(i?((p.percent-pts[i-1].percent)>0?'+':'')+fmt(p.percent-pts[i-1].percent)+' نقطة مئوية':'—')+'</td></tr>').join('')+'</tbody></table></div></details>';
}
function docs(d,field){
 if(field==='final_exam'&&d.final_released===false)return '<p class="pr115-message">النتائج حاليًا غير متوفرة ، وستظهر قريبًا .</p>';
 const list=(d.documents||[]).filter(x=>x.field===field);
 return (list.length?list.map(x=>'<article class="pr75-file"><span><b>'+esc(x.title)+'</b><small>'+esc(date(x.created_at))+' • '+Math.ceil(x.size_bytes/1024)+' KB'+(staff()?' • '+(x.visible?'مصرح بالمشاركة':'خاص'):'')+'</small></span><button type="button" data-pr75-file="'+esc(x.id)+'">فتح</button>'+(staff()?'<button type="button" data-pr75-edit="'+esc(x.id)+'">تعديل</button><button type="button" data-pr75-delete="'+esc(x.id)+'">حذف</button>':'')+'</article>').join(''):'<p class="pr75-muted">لا يوجد مستند متاح لهذا العنصر.</p>')+
 (staff()?'<form data-pr75-upload="'+esc(field)+'"><label>عنوان المستند<input name="title" maxlength="160" required placeholder="عنوان ورقة التقييم أو التغذية الراجعة"></label><label>المستند (PDF أو صورة، حتى ٥ MB)<input type="file" name="file" accept="application/pdf,image/jpeg,image/png,image/webp" required></label>'+((field==='diagnostic_score'||OF_FIELDS.some(([k])=>k===field))?'<label><input type="checkbox" name="visible" checked> إظهار مرفق التقييم للطالب وولي أمره</label>':'<small>ملف خاص إلى أن يسمح المشرف بمشاركته.</small>')+'<button type="submit" class="primary">إرفاق مستند</button></form>':'');
}
function notes(d){return ((!staff()&&(student()||parent()))?ownStatus(d):'')+'<h3>الملاحظات السلوكية واليومية</h3>'+(d.remarks?'<p class="pr75-note">'+esc(d.remarks)+'</p>':'')+((d.notes||[]).length?d.notes.map(n=>'<article class="pr75-note"><b>'+esc(n.note_date)+' • '+(n.category==='behavior'?'سلوكية':'يومية')+'</b><p>'+esc(n.description)+'</p>'+(n.action_taken?'<small>الإجراء: '+esc(n.action_taken)+'</small>':'')+(staff()?'<small>'+(n.visible_to_student?'مخصصة للمشاركة':'ملاحظة خاصة')+'</small>':'')+'</article>').join(''):'<p>لا توجد ملاحظات متاحة.</p>')+(staff()&&typeof ofOpenBehavior==='function'&&state.page==='dashboard'&&auth.section==='official_register'?'<button type="button" data-pr75-note-add>إدارة الملاحظات الأصلية</button>':'');}
function profile(d){
 const s=d.stage,l=colors[s.level]||colors.none,track=s.track;
 const p=(d.progress||[]).find(x=>x.track===track);
 return '<div class="pr75-level of-stage-'+s.level+'"><strong>المستوى '+esc(l[0])+'</strong><b>'+fmt(s.percent)+(s.percent===null?'':'٪')+'</b><span>'+fmt(s.earned)+' من '+fmt(s.max)+(s.diagnostic?' • التشخيصي':' • مجموع البنود المرصودة')+'</span><span>'+(track==='remedial'?'المسار العلاجي':track==='enrichment'?'المسار الإثرائي':'المتابعة العادية')+'</span></div>'+
 '<h3>منحنى التقدم</h3>'+chart(d.history)+
 '<h3>التقييمات والمستندات</h3><div class="pr75-marks">'+fields.filter(x=>x[2]!=null&&(x[0]!=='final_exam'||d.final_released!==false)).map(([k,l,m])=>'<button type="button" data-pr75-field="'+k+'"><span>'+esc(l)+'</span><b>'+fmt(d.marks[k])+' / '+fmt(k==='diagnostic_score'?(d.marks.diagnostic_max||10):m)+'</b><small>'+((d.documents||[]).filter(x=>x.field===k).length)+' مستند</small></button>').join('')+'</div>'+
 '<h3>التغذية الراجعة</h3><p>'+(track==='standard'?'المتابعة العادية؛ لا تكليف جديد وفق النسبة الحالية.':(track==='remedial'?'علاجية للمستويين د، هـ':'إثرائية للمستويين أ، ب'))+(p?' • منجز '+fmt(p.completed_questions)+' سؤالًا، المحاولات '+fmt(p.total_attempts):'')+'</p>'+
 (track!=='standard'?'<button type="button" data-pr75-field="'+track+'">ملفات '+(track==='remedial'?'العلاج':'الإثراء')+'</button> '+(student()?'<button type="button" data-pr75-study="'+track+'">الانتقال إلى الأسئلة التفاعلية</button>':staff()?'<button type="button" data-pr75-path="'+track+'">عرض أسئلة المسار والتغذية الراجعة</button>':''):'')+
 '<button type="button" data-pr75-tab="notes">الملاحظات</button>'+
 (staff()&&auth.user?.role==='supervisor'?'<form id="pr75Permission"><h3>تصريح الاطلاع</h3><label><input type="checkbox" name="student_visible" '+(d.permissions?.student_visible?'checked':'')+'> إظهار التقدم للطالب في حسابه</label><label><input type="checkbox" name="parent_visible" '+(d.permissions?.parent_visible?'checked':'')+'> إظهار التقدم لولي أمره</label><label><input type="checkbox" name="notes_visible" '+(d.permissions?.notes_visible?'checked':'')+'> السماح بالملاحظات المخصصة للمشاركة (لا يشمل الملاحظات الخاصة)</label><button type="submit" class="primary">حفظ التصريح</button></form>':'');
}
function paint(d){
 if(!valid()||!dialog)return;ctx.data=d;
 const title=d.allowed?esc(d.student.full_name)+' — الفصل '+ofTerm(ctx.term):'تقدم الطالب';
 dialog.innerHTML='<header><div><h2>'+title+'</h2><small>متابعة المستوى والمستندات والتغذية الراجعة</small></div><button type="button" data-pr75-close>إغلاق</button></header><main>'+
 (!d.allowed?'<label>الفصل <select id="pr75Term"><option value="1" '+(ctx.term===1?'selected':'')+'>الأول</option><option value="2" '+(ctx.term===2?'selected':'')+'>الثاني</option></select></label><p>لا يوجد تصريح من المشرف لعرض هذا السجل حاليًا.</p>':
 '<div class="pr75-nav"><button type="button" data-pr75-tab="profile">التقدم والنتائج</button><button type="button" data-pr75-tab="notes">الملاحظات</button><label>الفصل <select id="pr75Term"><option value="1" '+(ctx.term===1?'selected':'')+'>الأول</option><option value="2" '+(ctx.term===2?'selected':'')+'>الثاني</option></select></label></div>'+
 (ctx.tab==='notes'?notes(d):ctx.tab==='paper'?'<h3>'+esc(fields.find(x=>x[0]===ctx.field)?.[1]||'المستند')+'</h3>'+docs(d,ctx.field):profile(d)))+'<p role="status" id="pr75Status"></p></main>';
}
async function load(){if(!valid())return;const n=++seq,t=ctx.token;dialog.innerHTML='<header><h2>ملف التقدم</h2><button type="button" data-pr75-close>إغلاق</button></header><main>جارٍ تحميل الرصد والتصاريح...</main>';try{const d=await call('progress_detail',payload());if(n===seq&&valid()&&t===ctx.token)paint(d)}catch(e){if(n===seq&&dialog)dialog.querySelector('main').textContent=ofError(e)}}
function open(id,term,tab='profile',field=''){close();ctx={id,term:Number(term)||1,tab,field,token:token(),data:null};dialog=document.createElement('dialog');dialog.className='pr75-dialog';dialog.dir='rtl';document.body.append(dialog);dialog.addEventListener('cancel',()=>close());dialog.showModal();void load();}
function status(msg){const el=dialog?.querySelector('#pr75Status');if(el)el.textContent=msg}
function base64(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(file)})}
document.addEventListener('click',async ev=>{
 if(ev.target.closest('[data-pr117-await]')&&student()){alert('النتائج حاليًا غير متوفرة ، وستظهر قريبًا .');return;}
 const trigger=ev.target.closest('[data-of-progress],[data-pr75-own]');
 if(trigger){
  if(trigger.hasAttribute('data-pr75-own')){if(student()||parent()){const tab=trigger.dataset.pr75Own||'profile',field=trigger.dataset.pr75OwnField||'';if(tab==='paper'&&own.data?.allowed){const list=(own.data.documents||[]).filter(x=>x.field===field);if(list.length===1){void openOwnFile(list[0].id,field);return}}open('',own.term,tab,field)}return}
  if(!staff())return;const s=typeof ofFindStudent==='function'&&ofFindStudent(trigger.dataset.ofProgressSerial);
  if(s?.student_id)open(s.student_id,ofState.term,trigger.dataset.ofProgress,trigger.dataset.ofProgressField||'');return;
 }
 if(!dialog||!valid()||!dialog.contains(ev.target))return;
 const b=ev.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-pr75-close')){close();return}
 if(b.dataset.pr75Tab){ctx.tab=b.dataset.pr75Tab;paint(ctx.data);return}
 if(b.dataset.pr75Field){ctx.tab='paper';ctx.field=b.dataset.pr75Field;paint(ctx.data);return}
 if(b.dataset.pr75Study){const t=b.dataset.pr75Study;close();route(t==='remedial'?'support':'enrichment');return}
 if(b.hasAttribute('data-pr75-note-add')){const serial=ctx.data.student.serial_no;close();void ofOpenBehavior(serial,'add');return}
 if(b.dataset.pr75Path&&staff()){try{status('جارٍ تحميل أسئلة المسار…');const r=await studyRequest('staff_student_path',{student_number:ctx.data.student.serial_no,class_name:ctx.data.student.class_name,track:b.dataset.pr75Path});if(valid()){const el=document.createElement('div');el.innerHTML=pathHtml(r.path,false);dialog.querySelector('main').append(el);if(typeof studyBindPrinting==='function')studyBindPrinting(el,r.path);status('')}}catch(e){status(ofError(e))}return}
 if(b.dataset.pr75File){const pop=window.open('about:blank','_blank'),n=seq,t=ctx.token;if(pop)pop.opener=null;try{const r=await call('progress_file',{...payload(),id:b.dataset.pr75File});if(n!==seq||!valid()||ctx.token!==t){pop?.close();return}if(pop)pop.location.replace(r.url);else status('اسمح بفتح نافذة جديدة.')}catch(e){pop?.close();status(ofError(e))}return}
 if(!staff())return;
 try{
  if(b.dataset.pr75Edit){const d=ctx.data.documents.find(x=>x.id===b.dataset.pr75Edit);if(!d)return;const title=prompt('عنوان المستند',d.title);if(title==null)return;const visible=auth.user.role==='supervisor'?confirm('هل تريد السماح بمشاركة هذا المستند مع الحسابات المصرح لها؟ (إلغاء = خاص)'):d.visible;await call('progress_edit_file',{...payload(),id:d.id,title,visible});await load()}
  if(b.dataset.pr75Delete&&confirm('حذف المستند المرتبط بهذا التقييم؟')){await call('progress_delete_file',{...payload(),id:b.dataset.pr75Delete});await load()}
 }catch(e){status(ofError(e))}
});
document.addEventListener('change',ev=>{if(valid()&&ev.target.id==='pr75Term'){ctx.term=Number(ev.target.value);ctx.tab='profile';void load()}});
document.addEventListener('submit',async ev=>{
 if(!valid()||!staff()||!dialog?.contains(ev.target))return;const f=ev.target;
 if(!f.matches('#pr75Permission,form[data-pr75-upload]'))return;ev.preventDefault();const data=new FormData(f),t=ctx.token,n=seq,b=f.querySelector('button[type="submit"]');if(b)b.disabled=true;try{
  if(f.id==='pr75Permission'){await call('progress_permission',{...payload(),student_visible:data.has('student_visible'),parent_visible:data.has('parent_visible'),notes_visible:data.has('notes_visible')})}
  else{const fl=data.get('file');if(!fl||fl.size>5242880)throw Error('الحد الأقصى ٥ ميغابايت');const p=payload(),field=f.dataset.pr75Upload,title=data.get('title'),encoded=await base64(fl);if(n!==seq||!valid())return;await call('progress_upload',{...p,field,title,mime_type:fl.type,base64:encoded,visible:data.has('visible')})}
  if(n===seq&&valid()&&t===ctx.token)await load();
 }catch(e){status(ofError(e))}finally{if(b)b.disabled=false}
});

 // Actual results use the same calculations as the teacher's grade register.
 function gradeStatus(d){return d.assessment_status==='approved'?'معتمدة':d.assessment_status==='draft'?'مرصودة — قيد الاعتماد':'لم يُرصد بعد'}
 function ownStatus(d){
  const s=d.stage||ofStage(d.marks||{}),band=colors[s.level]||colors.none;
  return '<h3>حالة الطالب</h3><div class="pr75-level of-stage-'+(colors[s.level]?s.level:'none')+'"><strong>'+esc(gradeStatus(d))+'</strong><b>المستوى '+esc(band[0])+'</b><span>'+fmt(s.percent)+(s.percent==null?'':'٪')+'</span><span>'+esc(s.track==='remedial'?'المسار العلاجي':s.track==='enrichment'?'المسار الإثرائي':'المتابعة العادية')+'</span></div>';
 }
 const ownIdentity=()=>parent()?'parent:'+hub.parentToken:student()?'student:'+auth.token:'';
 const ownActive=()=>!!ownIdentity()&&own.key===ownIdentity();
 const longLabels={diagnostic_score:'الاختبار التشخيصي',oral_1:'الشفوي الأول',oral_2:'الشفوي الثاني',homework_1:'الواجب الأول',homework_2:'الواجب الثاني',question_1:'السؤال القصير الأول',question_2:'السؤال القصير الثاني',exam_1:'الاختبار القصير الأول',exam_2:'الاختبار القصير الثاني',project:'المشروع',final_exam:'الاختبار النهائي'};
 function examHref(type){return 'exams.html?grade=6&term='+own.term+'&type='+type}
 function publicExamItems(){return (own.examsLoaded?own.exams:(auth.publicItems||[])).filter(x=>x.published===true&&['short1','short2','final'].includes(x.kind)&&(x.grade==null||x.grade===''||Number(x.grade)===6))}
 function secureExamLink(value){try{const u=new URL(String(value||''));return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
 function examSection(){
  const published=publicExamItems();
  return '<section class="pr115-exams"><h3>الاختبارات والمراجعة</h3><div class="pr115-exam-links">'+
   '<a href="'+examHref('short1')+'" target="_blank" rel="noopener">الاختبار التجريبي القصير الأول</a>'+
   '<a href="'+examHref('short2')+'" target="_blank" rel="noopener">الاختبار التجريبي القصير الثاني</a>'+
   '<a href="'+examHref('final')+'" target="_blank" rel="noopener">الاختبار التجريبي النهائي</a>'+
   '<a href="'+examHref('final')+'#previous-exams" target="_blank" rel="noopener">الاختبارات السابقة وروابط الوزارة</a>'+
   '</div><p class="pr115-meta">نماذج الصف السادس للفصل المختار ، قابلة للعرض والطباعة والحفظ . الاختبارات التجريبية للتدريب وليست درجات مرصودة .</p>'+
   '<h4>الاختبارات التي نشرها المعلم</h4>'+
   (published.length?'<div class="pr115-published">'+published.map(x=>{const url=secureExamLink(x.resource_url);return '<details><summary>'+esc(x.title)+'</summary>'+(x.unit?'<small>'+esc(x.unit)+'</small>':'')+(x.body?'<p>'+esc(x.body)+'</p>':'')+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">فتح الاختبار المنشور</a>':'')+'</details>'}).join('')+'</div>':
   '<p class="pr115-meta">'+(own.examsLoaded?'لا توجد اختبارات إضافية منشورة حاليًا.':'تظهر الاختبارات المنشورة عند توفرها.')+'</p>')+'</section>';
 }
 function ownResults(d){
  if(!d?.allowed)return '<p class="pr115-message">'+(own.error?esc(own.error):own.busy?'جارٍ تحميل نتائج الطالب ...':d?.allowed===false?'لا يوجد تصريح لعرض سجل هذا الفصل حاليًا.':'لم تُحمّل نتائج هذا الفصل بعد.')+'</p>';
  const m=d.marks||{},s=d.stage||ofStage(m),band=colors[s.level]||colors.none,course=ofCourse(m),aTotal=ofA100(m),released=d.final_released!==false;
  const grade=(k,maximum)=>{
   const count=(d.documents||[]).filter(x=>x.field===k).length,label=longLabels[k]||k;
   return '<button type="button" class="pr115-mark" data-pr75-own="paper" data-pr75-own-field="'+esc(k)+'" aria-label="'+esc(label+' — '+(count?'عرض المرفق':'تفاصيل الدرجة'))+'"><span>'+esc(label)+'</span><b>'+fmt(m[k])+' / '+fmt(maximum)+'</b><small>'+(count?('📎 '+fmt(count)+' مرفق'):'لا يوجد مرفق')+'</small></button>';
  };
  return '<div class="pr115-identity of-stage-'+(colors[s.level]?s.level:'none')+'"><button type="button" class="pr115-number" data-pr75-own="notes" title="عرض حالة الطالب والملاحظات المسموح بها">الرقم <b>'+fmt(d.student.serial_no)+'</b></button><button type="button" class="pr115-name" data-pr75-own="profile" title="عرض ملف تقدم الطالب">'+esc(d.student.full_name)+'</button><span>'+esc(d.student.class_name)+'</span><div class="pr115-band"><b>المستوى '+esc(band[0])+'</b><strong>'+fmt(s.percent)+(s.percent==null?'':'٪')+'</strong><small>'+esc(gradeStatus(d))+'</small></div></div>'+
   '<div class="pr115-totals"><article><span>الأعمال الفصلية</span><strong>'+fmt(course.seen?course.sum:null)+' / ٦٠</strong><small>'+(course.complete?'مكتملة':course.seen?'جزئي — '+fmt(course.seen)+' من ٩ بنود':'لم تُرصد')+'</small></article>'+
   (released?'<article><span>الاختبار النهائي</span><strong>'+fmt(m.final_exam)+' / ٤٠</strong><small>'+(m.final_exam==null?'لم يُرصد':'مرصود')+'</small></article>':'<article><span>الاختبار النهائي (٤٠)</span><strong>—</strong><button type="button" data-pr117-await>عرض النتيجة</button><small>ستظهر قريبًا</small></article>')+
   (released?'<article class="pr115-total"><span>المجموع الفعلي</span><strong>'+fmt(course.total)+' / ١٠٠</strong><small>'+(course.total==null?'يظهر عند اكتمال الرصد':esc(gradeStatus(d)))+'</small></article>':'<article class="pr115-total"><span>المجموع الكلي (١٠٠)</span><strong>—</strong><button type="button" data-pr117-await>عرض النتيجة</button><small>ستظهر قريبًا</small></article>')+'</div>'+
   '<h3>تفاصيل التقييمات</h3><p class="pr115-meta">اضغط على الدرجة لفتح المرفق المرتبط بها إن كان متاحًا . التشخيصي لا يدخل في المجموع .</p>'+
   '<div class="pr115-marks">'+grade('diagnostic_score',m.diagnostic_max||10)+OF_FIELDS.filter(([k])=>released||k!=='final_exam').map(([k,,max])=>grade(k,max)).join('')+'</div>'+
   '<details class="pr115-points"><summary>رصيد المشاركة A+ و A− (مستقل عن المجموع)</summary><div class="pr115-points-grid">'+
   [['A+ الأول',m.a_plus_points,50],['A+ الثاني',m.a_plus_second,50],['A−',m.a_minus_points,100],['الصافي',aTotal,100]].map(([k,v,max])=>'<span>'+esc(k)+' <b>'+fmt(v)+' / '+fmt(max)+'</b></span>').join('')+'</div></details>'+
   '<div class="pr115-actions"><button type="button" data-pr75-own="profile">ملف التقدم والتغذية الراجعة</button><button type="button" data-pr75-own="notes">حالة الطالب والملاحظات</button></div>'+
   '<p class="pr115-meta">آخر رصد محفوظ : '+esc(d.updated_at?date(d.updated_at):'غير متاح')+' . الخانات غير المرصودة لا تُحتسب صفرًا .</p>';
 }
 function ownMarkup(){return '<header class="pr115-head"><div><h2>'+(parent()?'نتائج الطالب في الرياضيات':'نتائجي في الرياضيات')+'</h2><p>الرصد الفعلي من سجل المعلم • العام الدراسي ٢٠٢٦ / ٢٠٢٧</p></div><div class="pr115-controls"><label>الفصل الدراسي <select id="pr115Term"><option value="1" '+(own.term===1?'selected':'')+'>الأول</option><option value="2" '+(own.term===2?'selected':'')+'>الثاني</option></select></label><button type="button" data-pr115-refresh '+(own.busy?'disabled':'')+'>تحديث النتائج</button></div></header>'+ownResults(own.data)+(own.error&&own.data?'<p class="pr115-message" role="status">'+esc(own.error)+'</p>':'')+examSection()+'<p id="pr115FileStatus" role="status" class="pr115-meta"></p>'}
 function paintOwn(){if(!ownActive())return;const slot=document.getElementById('pr75OwnResults');if(slot)slot.innerHTML=ownMarkup()}
 async function loadOwnExams(key){
  if(own.examsLoaded)return;
  try{const r=await fetch(API_BASE,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'public_content'})});const j=await r.json();if(!r.ok||!j.ok)throw Error();
   if(own.key===key&&ownActive()){own.exams=Array.isArray(j.items)?j.items:[];own.examsLoaded=true;paintOwn()}
  }catch{/* Training models remain available if the catalog is offline. */}
 }
 async function loadOwn(force=false){
  if(!ownActive()||own.busy||(!force&&own.data))return;
  const key=own.key,n=++own.seq,term=own.term;own.busy=true;own.error='';paintOwn();
  try{const d=await call('progress_detail',{term});if(ownActive()&&own.key===key&&own.seq===n){own.data=d;own.at=Date.now();}}
  catch(e){if(ownActive()&&own.seq===n){own.error=ofError(e);own.data=null;}}
  finally{if(ownActive()&&own.seq===n){own.busy=false;paintOwn()}}
 }
 async function openOwnFile(id,field){
  const key=own.key,term=own.term,pop=window.open('about:blank','_blank');
  if(!pop){open('',term,'paper',field);return}pop.opener=null;
  try{const r=await call('progress_file',{term,id});if(ownActive()&&own.key===key&&own.term===term)pop.location.replace(r.url);else pop.close();}
  catch(e){pop.close();const el=document.getElementById('pr115FileStatus');if(ownActive()&&el)el.textContent=ofError(e)}
 }
 function syncOwn(){
  const key=ownIdentity();
  if(key!==own.key)Object.assign(own,{key,term:1,data:null,error:'',busy:false,seq:own.seq+1,at:0,exams:[],examsLoaded:false,examsRequested:false});
  if(!key)return;
  const app=document.getElementById('app');if(!app)return;
  if(!app.querySelector('#pr75OwnResults')){
   const slot=document.createElement('section');slot.id='pr75OwnResults';slot.className='pr115-panel';slot.dir='rtl';slot.setAttribute('aria-label','نتائج الرياضيات والاختبارات الشخصية');
   if(parent()){const parentSection=app.querySelector('#hubParentLogout')?.closest('section'),after=parentSection?.querySelector('p');if(after)after.insertAdjacentElement('afterend',slot);else if(parentSection)parentSection.prepend(slot);else app.prepend(slot);}
   else{const banner=app.querySelector('.dashboard-banner');if(banner)banner.insertAdjacentElement('afterend',slot);else app.prepend(slot);
    const legacy=app.querySelector('.gb-summary');if(legacy&&!legacy.closest('.pr115-legacy')){const details=document.createElement('details');details.className='pr115-legacy';details.innerHTML='<summary>السجل السابق والشهادات القديمة</summary>';legacy.before(details);details.append(legacy);}
   }
  }
  paintOwn();if(!own.data&&!own.busy&&!own.error)void loadOwn();
  if(!own.examsLoaded&&!own.examsRequested){own.examsRequested=true;void loadOwnExams(key);}
 }
 document.addEventListener('click',ev=>{if(ev.target.closest('[data-pr115-refresh]')&&ownActive()){void loadOwn(true);void loadOwnExams(own.key)}});
 document.addEventListener('change',ev=>{if(ev.target.id==='pr115Term'&&ownActive()){own.term=Number(ev.target.value)===2?2:1;own.seq++;own.data=null;own.busy=false;own.error='';void loadOwn(true)}});
 window.addEventListener('focus',()=>{if(ownActive()&&Date.now()-own.at>30000)void loadOwn(true)});
 const oldRender=render;render=function(...args){if(dialog&&!valid())close();const r=oldRender.apply(this,args);syncOwn();return r};
 window.afaqOpenProgress=(id,term,tab='profile',field='')=>{if(staff())open(id,term,tab,field)};
})();