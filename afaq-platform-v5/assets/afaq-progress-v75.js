/* Protected student progress, history and assessment documents — V5. */
(function(){
'use strict';
const fields=[['diagnostic_score','الاختبار التشخيصي',10],...OF_FIELDS,['remedial','ملفات التغذية الراجعة العلاجية',null],['enrichment','ملفات التغذية الراجعة الإثرائية',null]];
const colors=OF_STAGE_COLORS;
const fmt=v=>v==null?'—':ofNumber(v);
const esc=ofSafe;
const date=v=>v?new Intl.DateTimeFormat('ar-OM',{dateStyle:'medium',timeZone:'Asia/Muscat'}).format(new Date(v)):'—';
const staff=()=>ofEdit()&&!!auth.token;
const parent=()=>state.page==='parent'&&!!hub.parentToken&&!!hub.parentProfile;
const student=()=>state.page==='dashboard'&&auth.user?.role==='student'&&!!auth.token;
const token=()=>parent()?hub.parentToken:auth.token;
let dialog=null,seq=0,ctx=null;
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
 const list=(d.documents||[]).filter(x=>x.field===field);
 return (list.length?list.map(x=>'<article class="pr75-file"><span><b>'+esc(x.title)+'</b><small>'+esc(date(x.created_at))+' • '+Math.ceil(x.size_bytes/1024)+' KB'+(staff()?' • '+(x.visible?'مصرح بالمشاركة':'خاص'):'')+'</small></span><button type="button" data-pr75-file="'+esc(x.id)+'">فتح</button>'+(staff()?'<button type="button" data-pr75-edit="'+esc(x.id)+'">تعديل</button><button type="button" data-pr75-delete="'+esc(x.id)+'">حذف</button>':'')+'</article>').join(''):'<p class="pr75-muted">لا يوجد مستند متاح لهذا العنصر.</p>')+
 (staff()?'<form data-pr75-upload="'+esc(field)+'"><label>عنوان المستند<input name="title" maxlength="160" required placeholder="عنوان ورقة التقييم أو التغذية الراجعة"></label><label>المستند (PDF أو صورة، حتى ٥ MB)<input type="file" name="file" accept="application/pdf,image/jpeg,image/png,image/webp" required></label><button type="submit" class="primary">إرفاق مستند</button></form>':'');
}
function notes(d){return '<h3>الملاحظات السلوكية واليومية</h3>'+(d.remarks?'<p class="pr75-note">'+esc(d.remarks)+'</p>':'')+((d.notes||[]).length?d.notes.map(n=>'<article class="pr75-note"><b>'+esc(n.note_date)+' • '+(n.category==='behavior'?'سلوكية':'يومية')+'</b><p>'+esc(n.description)+'</p>'+(n.action_taken?'<small>الإجراء: '+esc(n.action_taken)+'</small>':'')+(staff()?'<small>'+(n.visible_to_student?'مخصصة للمشاركة':'ملاحظة خاصة')+'</small>':'')+'</article>').join(''):'<p>لا توجد ملاحظات متاحة.</p>')+(staff()&&typeof ofOpenBehavior==='function'&&state.page==='dashboard'&&auth.section==='official_register'?'<button type="button" data-pr75-note-add>إدارة الملاحظات الأصلية</button>':'');}
function profile(d){
 const s=d.stage,l=colors[s.level]||colors.none,track=s.track;
 const p=(d.progress||[]).find(x=>x.track===track);
 return '<div class="pr75-level of-stage-'+s.level+'"><strong>المستوى '+esc(l[0])+'</strong><b>'+fmt(s.percent)+(s.percent===null?'':'٪')+'</b><span>'+fmt(s.earned)+' من '+fmt(s.max)+(s.diagnostic?' • التشخيصي':' • مجموع البنود المرصودة')+'</span><span>'+(track==='remedial'?'المسار العلاجي':track==='enrichment'?'المسار الإثرائي':'المتابعة العادية')+'</span></div>'+
 '<h3>منحنى التقدم</h3>'+chart(d.history)+
 '<h3>التقييمات والمستندات</h3><div class="pr75-marks">'+fields.filter(x=>x[2]!=null).map(([k,l,m])=>'<button type="button" data-pr75-field="'+k+'"><span>'+esc(l)+'</span><b>'+fmt(d.marks[k])+' / '+fmt(m)+'</b><small>'+((d.documents||[]).filter(x=>x.field===k).length)+' مستند</small></button>').join('')+'</div>'+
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
 const trigger=ev.target.closest('[data-of-progress],[data-pr75-own]');
 if(trigger){
  if(trigger.hasAttribute('data-pr75-own')&&(student()||parent())){open('',1);return}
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
 if(b.dataset.pr75File){const pop=window.open('about:blank','_blank');if(pop)pop.opener=null;try{const r=await call('progress_file',{...payload(),id:b.dataset.pr75File});if(pop)pop.location.replace(r.url);else status('اسمح بفتح نافذة جديدة.')}catch(e){pop?.close();status(ofError(e))}return}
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
  else{const fl=data.get('file');if(!fl||fl.size>5242880)throw Error('الحد الأقصى ٥ ميغابايت');const p=payload(),field=f.dataset.pr75Upload,title=data.get('title'),encoded=await base64(fl);if(n!==seq||!valid())return;await call('progress_upload',{...p,field,title,mime_type:fl.type,base64:encoded})}
  if(n===seq&&valid()&&t===ctx.token)await load();
 }catch(e){status(ofError(e))}finally{if(b)b.disabled=false}
});
const oldRender=render;render=function(...args){if(dialog&&!valid())close();const r=oldRender.apply(this,args);if(student()||parent()){const app=document.getElementById('app');if(app&&!app.querySelector('[data-pr75-own]')){const slot=document.createElement('section');slot.className='container pr75-own';slot.innerHTML='<button type="button" class="primary" data-pr75-own>ملف التقدم والدرجات والتغذية الراجعة</button><small>يُعرض بعد تصريح المشرف.</small>';const target=parent()?app.querySelector('#hubParentLogout'):app.querySelector('.ar-student-card');if(target)target.insertAdjacentElement('beforebegin',slot);else app.append(slot);}}return r};
window.afaqOpenProgress=(id,term,tab='profile',field='')=>{if(staff())open(id,term,tab,field)};
})();