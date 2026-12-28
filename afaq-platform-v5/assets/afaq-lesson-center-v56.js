/* V5 lesson preparation: saved teacher records, local QR, club tasks and transactional A participation. */
(function(){
'use strict';
if(typeof ssLessonForm!=='function'||typeof ofCall!=='function')return;
const SECTION='lesson_preparation',safe=ssEsc,allowed=()=>canEdit()&&!!auth.token,here=()=>allowed()&&state.page==='dashboard'&&auth.section===SECTION;
const css='.lp56-lovable{padding:15px;background:#eaf5ef;border:1px solid #a5d1b6;border-radius:12px;margin:10px 0}.lp56-lovable a,.lp56-link{display:inline-block;color:#155a44;font-weight:bold;overflow-wrap:anywhere}.lp56-home{padding:15px;background:linear-gradient(115deg,#e7f5ff,#f3faef);border:1px solid #b6d5e4;border-radius:14px;margin:12px 0}.lp56-home h2{color:#194c65;margin:0 0 8px}#lp56-dialog{max-height:93vh;width:min(1050px,96vw);max-width:96vw;padding:0;border:1px solid #a8becd;border-radius:14px;background:#fff;color:#19394e;overflow:auto}#lp56-dialog::backdrop{background:#15355299}.lp56-bar{position:sticky;top:0;z-index:3;background:#174f37;color:white;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px}.lp56-body{padding:14px}.lp56-section{border:1px solid #cbdbe3;border-radius:12px;padding:12px;margin:12px 0}.lp56-section h3{margin:0 0 10px;color:#17465e}.lp56-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px}.lp56-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.lp56-body button,.lp56-bar button{border:1px solid #b9d1dc;padding:8px 12px;border-radius:7px;background:#f3f8fb;color:#17465c;font-weight:700;cursor:pointer}.lp56-body button.primary{background:#176878;color:white}.lp56-body button:disabled{opacity:.55;cursor:not-allowed}.lp56-qr{display:inline-block;width:138px;height:138px;background:white;padding:4px;margin:10px 0}.lp56-qr svg{width:100%;height:100%}.lp56-body label{display:block}.lp56-body input:not([type=checkbox]),.lp56-body select,.lp56-body textarea{width:100%;box-sizing:border-box;padding:7px;border:1px solid #b7cbd4;border-radius:6px}.lp56-status{font-size:13px;color:#155a44;min-height:18px;overflow-wrap:anywhere}.lp56-list{max-height:300px;overflow:auto;border:1px solid #d8e3e9;border-radius:7px;padding:7px}.lp56-list label{display:flex;gap:8px;align-items:center;border-bottom:1px solid #edf1f4;padding:7px}.lp56-table{border-collapse:collapse;width:100%;font-size:12px}.lp56-table th,.lp56-table td{border:1px solid #c3d6df;padding:5px;text-align:center}.lp56-hint{color:#526b7b;font-size:12px;line-height:1.7}.lp56-prompt{white-space:pre-wrap;line-height:1.7;max-height:220px;overflow:auto;padding:8px;background:#f6f8fa;border:1px solid #d9e2e8}';
let dlg=null,record=null,owner='',generation=0,roster=[],events=[],memberRows=[],busy=false,batch=null,contextToken='';
function url(x){try{const u=new URL(String(x||'').trim());return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
function active(){return !!dlg?.open&&owner===auth.token&&allowed()&&state.page==='dashboard'&&(['lesson_preparation','staff_hub'].includes(auth.section)||teaching&&auth.section==='overview')}
function close(){generation++;if(dlg){if(dlg.open)dlg.close();dlg.remove()}dlg=null;record=null;owner='';roster=[];events=[];memberRows=[];busy=false;batch=null}
function message(id,txt){const el=dlg?.querySelector('#'+id);if(el)el.textContent=txt}
const txt=(v)=>Array.isArray(v)?v.join('، '):String(v??'');
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Muscat',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const labels=[['learning_objectives','أهداف التعلم'],['can_do','عبارات أستطيع'],['warmup','التمهيد'],['prior_learning','التعلم القبلي'],['vocabulary','مفردات الدرس'],['exploration','لنستكشف'],['main_activity','النشاط الأساسي'],['activity_details','الأنشطة الفردية والثنائية والجماعية'],['strategies','الاستراتيجيات'],['physical_resources','الوسائل المحسوسة'],['digital_resources','الوسائل الرقمية'],['apps','البرامج التعليمية'],['formative','التقويم التكويني'],['final_assessment','التقويم الختامي'],['inductive_questions','الأسئلة الاستقرائية / الاستدلالية'],['enrichment','النشاط الإثرائي'],['remedial','الأسئلة العلاجية'],['reinforcement','التعزيز'],['homework','الواجب المنزلي'],['assessment_questions','أسئلة الاختبارات'],['worksheet_text','ورقة العمل'],['worksheet_answers','نموذج إجابة المعلم']];
const activities=['التمهيد','التعلم القبلي','عبارات أستطيع','النشاط الأساسي','نشاط فردي','نشاط ثنائي','نشاط جماعي','المعلم الصغير','الأسئلة الاستقرائية','النشاط الإثرائي','النشاط العلاجي','التقويم الختامي','الواجب المنزلي','أسئلة الاختبارات','مشاركة أخرى'];
function qr(link){
 if(!link||typeof QRCode!=='function')return '';
 try{const box=document.createElement('div'),q=new QRCode(box,{text:link,width:160,height:160,correctLevel:QRCode.CorrectLevel.M});const m=q._oQRCode,n=m.getModuleCount();let path='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(m.isDark(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges" role="img" aria-label="رمز QR"><rect width="100%" height="100%" fill="white"/><path d="'+path+'" fill="#000"/></svg>'}catch{return ''}
}
function linkBlock(link){return link?'<div><a class="lp56-link" target="_blank" rel="noopener noreferrer" href="'+safe(link)+'">'+safe(link)+'</a></div><div class="lp56-qr">'+qr(link)+'</div>':'<p class="lp56-hint">لم يُحفظ رابط منشور بعد؛ حرّر التحضير وأضف رابط HTTPS الحقيقي.</p>'}
function prompt(r){const b=r.body||{};return ['أنشئ درس رياضيات تفاعليًا باللغة العربية وباتجاه RTL للصف السادس، الفصل '+r.semester+'، الوحدة: '+r.unit+'، الدرس: '+r.lesson+'.','اعرض المحتوى في شرائح واضحة، مع أنشطة تفاعلية وتصحيح فوري، وفصل عبارات أستطيع والتمهيد والتعلم القبلي والنشاط الأساسي والتقويم الختامي والإثرائي والعلاجي والواجب المنزلي. لا تستخدم بيانات شخصية للطلاب.',...labels.filter(([k])=>k!=='worksheet_answers').map(([k,l])=>txt(b[k]).trim()?l+': '+txt(b[k]):'').filter(Boolean),'أضف واجهة ملائمة للعرض الصفي والهواتف وورقة عمل قابلة للطباعة. لا تخترع أهدافًا منهجية غير موثقة.'].join('\n\n')}
function copy(text,id){if(!text)return; navigator.clipboard?.writeText(text).then(()=>message(id,'تم النسخ.'),()=>message(id,'تعذر النسخ؛ حدد النص وانسخه يدويًا.'))}
function print(kind){
 if(!active())return;const r=record,b=r.body||{},link=url(kind==='worksheet'?b.worksheet_url:b.presentation_url);
 const title=kind==='worksheet'?'ورقة عمل: '+r.lesson:kind==='answers'?'نموذج إجابة: '+r.lesson:'تحضير درس: '+r.lesson;
 const selected=kind==='worksheet'?[...dlg.querySelectorAll('[data-lp-question]:checked')].map(x=>x.value):null;
 const body=kind==='element'?'<h3>'+safe(labels.find(([k])=>k===dlg.querySelector('#lp56-print-element')?.value)?.[1]||'عنصر الدرس')+'</h3><p>'+safe(txt(b[dlg.querySelector('#lp56-print-element')?.value])).replace(/\n/g,'<br>')+'</p>':kind==='answers'?'<h3>نموذج الإجابة — خاص بالمعلم</h3><p>'+safe(b.worksheet_answers||'').replace(/\n/g,'<br>')+'</p>':kind==='worksheet'?'<h3>اسم الطالب: ........................................... الصف: ............</h3><p>'+safe(selected?.length?selected.join('\n'):b.worksheet_text||'').replace(/\n/g,'<br>')+'</p>':labels.filter(([k])=>k!=='worksheet_answers').map(([k,l])=>txt(b[k]).trim()?'<section><h3>'+safe(l)+'</h3><p>'+safe(txt(b[k])).replace(/\n/g,'<br>')+'</p></section>':'').join('');
 if(kind==='worksheet'&&dlg.querySelector('[data-lp-question]')&&!selected.length){message('lp56-share-status','اختر سؤالًا واحدًا على الأقل للطباعة.');return} if(kind==='answers'&&!txt(b.worksheet_answers).trim()){message('lp56-share-status','لا يوجد نموذج إجابة محفوظ.');return} if(kind==='worksheet'&&!txt(b.worksheet_text).trim()&&!link){message('lp56-share-status','لا توجد ورقة عمل محفوظة لهذا الدرس.');return}
 const pop=window.open('','_blank');if(!pop){alert('اسمح بفتح نافذة الطباعة.');return}
 pop.document.open();pop.document.write('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>'+safe(title)+'</title><style>@page{size:A4 portrait;margin:12mm}body{font:14px/1.85 Tahoma,Arial,sans-serif;color:#183a50}header{border-bottom:3px solid #176878;padding-bottom:10px}section{break-inside:avoid}h3{color:#174f37;margin:10px 0 3px}p{margin:4px 0;overflow-wrap:anywhere}.lp56-qr{width:125px;height:125px}.lp56-qr svg{width:100%;height:100%}a{color:#155a44}</style><header><h1>أكاديمية آفاق التعليمية الشاملة</h1><h2>'+safe(title)+'</h2><p>الصف السادس • '+safe(r.unit||'')+' • الفصل '+safe(r.semester)+'</p></header>'+body+linkBlock(link)+'</html>');pop.document.close();try{pop.opener=null;pop.focus();pop.print()}catch{}
}
function classOptions(r){const c=r.body?.classes;return (Array.isArray(c)&&c.length?OF_CLASSES.filter(x=>c.includes(x)):OF_CLASSES)}
function drawRoster(){
 if(!active())return;const target=dlg.querySelector('#lp56-students'),history=dlg.querySelector('#lp56-history');const named=new Map(roster.map(x=>[x.student_id,x.full_name]));
 const scroll=target.scrollTop; target.innerHTML=roster.length?roster.map(s=>'<label><input type="checkbox" name="lp56-student" value="'+Number(s.serial_no)+'" '+(s.marks?.status==='approved'?'disabled':'')+'><span>'+safe(s.full_name)+' • صافي A: '+(ofA100(s.marks||{})??'—')+(s.marks?.status==='approved'?' — معتمد':'')+'</span><span style="margin-inline-start:auto;display:flex;gap:5px"><button type="button" data-lp56="quick-plus" data-serial="'+Number(s.serial_no)+'" '+(s.marks?.status==='approved'?'disabled':'')+'>A+</button><button type="button" data-lp56="quick-minus" data-serial="'+Number(s.serial_no)+'" '+(s.marks?.status==='approved'?'disabled':'')+'>A−</button></span></label>').join(''):'<p>لا يوجد طلاب في النطاق.</p>'; target.scrollTop=scroll;
 history.innerHTML=events.length?'<table class="lp56-table"><thead><tr><th>الطالب</th><th>التاريخ</th><th>النشاط</th><th>النقاط</th><th>الصافي عند الرصد</th></tr></thead><tbody>'+events.map(e=>'<tr><td>'+safe(named.get(e.student_id)||'طالب')+'</td><td>'+safe(e.lesson_date)+'</td><td>'+safe(e.activity)+'</td><td>'+safe((e.kind==='plus'?'+':'−')+e.points)+'</td><td>'+safe(e.after_a?.net??'—')+'</td></tr>').join('')+'</tbody></table>':'<p>لا توجد مشاركات محفوظة لهذا الدرس والشعبة.</p>';
}
async function loadRoster(){
 if(!active())return;const n=++generation,k=owner,cls=dlg.querySelector('#lp56-class').value,id=record.id,scroll=dlg.querySelector('#lp56-students').scrollTop;roster=[];events=[];batch=null;
 dlg.querySelector('#lp56-students').textContent='جارٍ التحميل…';message('lp56-point-status','');
 try{const d=await ofCall('lesson_participation_list',{lesson_id:id,class_name:cls});if(n!==generation||!active()||k!==owner)return;roster=d.report?.students||[];events=d.events||[];drawRoster();dlg.querySelector('#lp56-students').scrollTop=scroll}catch(e){if(n===generation&&active())message('lp56-point-status','تعذر تحميل الكشف: '+ofError(e))}
}
async function award(quick=null){
 if(!active()||busy)return;const cls=dlg.querySelector('#lp56-class').value,date=dlg.querySelector('#lp56-date').value,activity=dlg.querySelector('#lp56-activity').value,kind=quick?.kind||dlg.querySelector('#lp56-kind').value,points=Number(dlg.querySelector('#lp56-points').value),students=quick?[quick.serial]:[...dlg.querySelectorAll('[name=lp56-student]:checked')].map(x=>Number(x.value));
 if(record.academic_year!=='2026/2027'||!students.length||!date||!Number.isInteger(points)||points<1||points>100){message('lp56-point-status','حدد الطلاب والتاريخ وعدد النقاط الصحيح من 1 إلى 100.');return}
 const payload={lesson_id:record.id,class_name:cls,lesson_date:date,activity,kind,points,students};const key=JSON.stringify(payload);
 if(!batch||batch.key!==key){if((!quick||kind==='minus')&&!confirm('تأكيد '+(kind==='plus'?'إضافة':'خصم')+' '+points+' نقطة لكل طالب من '+students.length+' طالب؟'))return;batch={key,id:crypto.randomUUID()}}
 const k=owner,n=generation;busy=true;const btn=dlg.querySelector('[data-lp56="award"]'),classSelect=dlg.querySelector('#lp56-class');btn.disabled=true;classSelect.disabled=true;
 try{const d=await ofCall('lesson_participation',{...payload,batch_id:batch.id});if(!active()||owner!==k||n!==generation)return;batch=null;if(!ofChangedStudents().length){ofState.reportKey='';ofState.attemptedKey=''}await loadRoster();if(active())message('lp56-point-status','تم حفظ الرصد في كشف الدرجات الفعلي لعدد '+d.result.count+' طالب.')}
 catch(e){if(active()&&owner===k){const msg=String(e?.message||'');message('lp56-point-status',msg.startsWith('positive_cap')?'تجاوز أحد الطلاب مجموع 100 نقطة موجبة؛ لم تُحفظ العملية.':msg.startsWith('negative_cap')?'تجاوز أحد الطلاب حد الخصم 100؛ لم تُحفظ العملية.':msg.startsWith('approved_reopen_first')?'يوجد سجل معتمد؛ يجب فتحه من المشرف الرئيسي قبل التعديل.':'تعذر الحفظ: '+ofError(e)+' — أعد المحاولة دون تغيير الاختيارات إن كان الرد قد انقطع.')}}
 finally{if(owner===k){busy=false;btn.disabled=false;classSelect.disabled=false}}
}
async function loadMembers(){
 if(!active()||auth.user?.role!=='supervisor')return;const k=owner;message('lp56-club-status','جارٍ تحميل الأعضاء…');
 try{const r=await ac24Call('club_candidates');if(!active()||owner!==k)return;memberRows=r.roster||[];const node=dlg.querySelector('#lp56-members');node.innerHTML='<option value="">اختر عضوًا معتمدًا</option>'+memberRows.map(m=>'<option value="'+safe(m.student_id)+'">'+safe(m.name||m.full_name||m.student_id)+' — '+safe(m.class_name||'')+'</option>').join('');message('lp56-club-status','اختر عضوًا لإسناد مهمة عرض الدرس.')}
 catch(e){if(active()&&owner===k)message('lp56-club-status','تعذر تحميل الأعضاء: '+String(e.message||e))}
}
async function assign(){
 if(!active()||busy||auth.user?.role!=='supervisor')return;const id=dlg.querySelector('#lp56-members').value,link=url(record.body?.presentation_url),due=dlg.querySelector('#lp56-due').value;
 if(!link||!memberRows.some(x=>x.student_id===id)){message('lp56-club-status','احفظ رابط عرض صالحًا واختر عضوًا معتمدًا.');return}
 if(!confirm('إسناد عرض الدرس إلى العضو المختار؟'))return;
 const k=owner;busy=true;const btn=dlg.querySelector('[data-lp56="assign"]');btn.disabled=true;
 try{await ac24Call('club_task_save',{id:'',student_id:id,title:('المعلم الصغير — '+record.lesson).slice(0,160),details:('استعد لعرض الدرس أمام زملائك، وناقش عبارات أستطيع والنشاط الأساسي والتقويم الختامي.\nرابط عرض الدرس: '+link).slice(0,1500),due_date:due,status:'assigned'});if(active()&&owner===k)message('lp56-club-status','تم إسناد المهمة؛ ستظهر للعضو في لوحة جماعة آفاق.')}
 catch(e){if(active()&&owner===k)message('lp56-club-status','تعذر الإسناد: '+String(e.message||e))}
 finally{if(owner===k){busy=false;btn.disabled=false}}
}
function open(id){
 if(!allowed()||state.page!=='dashboard'||!(['lesson_preparation','staff_hub'].includes(auth.section)||teaching&&auth.section==='overview'))return;
 const r=ssState.records.find(x=>String(x.id)===String(id)&&x.record_type==='lesson_plan');if(!r)return;
 close();record=r;owner=auth.token;const b=r.body||{},link=url(b.presentation_url),worksheet=url(b.worksheet_url),project=url(b.app_project_url),classes=classOptions(r);
 dlg=document.createElement('dialog');dlg.id='lp56-dialog';dlg.dir='rtl';
 dlg.innerHTML='<style>'+css+'</style><div class="lp56-bar"><strong>'+safe(r.title)+'</strong><button type="button" data-lp56="close">العودة للتحضير</button></div><div class="lp56-body"><p>'+safe(r.unit)+' • '+safe(r.lesson)+' • الفصل '+safe(r.semester)+'</p>'+
 '<section class="lp56-section"><h3>١. Lovable والعرض والباركود</h3><a href="https://lovable.dev/" target="_blank" rel="noopener noreferrer">فتح Lovable ↗</a>'+(project?'<p><a target="_blank" rel="noopener noreferrer" href="'+safe(project)+'">فتح مشروع المعلم المحفوظ ↗</a></p>':'')+'<p class="lp56-hint">انسخ تعليمات الدرس إلى Lovable ثم انشر مشروعك وأضف رابط العرض في التحضير. لا يُنشأ رابط مشروع Lovable تلقائيًا.</p><div class="lp56-prompt">'+safe(prompt(r))+'</div><div class="lp56-actions"><button data-lp56="prompt" type="button">نسخ تعليمات Lovable</button></div>'+linkBlock(link)+'<div class="lp56-actions"><button type="button" data-lp56="copy" '+(!link?'disabled':'')+'>نسخ رابط العرض</button><button type="button" data-lp56="share" '+(!link?'disabled':'')+'>إرسال رابط العرض</button><button type="button" data-lp56="print">طباعة التحضير والباركود / PDF</button><select id="lp56-print-element" aria-label="عنصر الطباعة">'+labels.filter(([k])=>k!=='worksheet_answers'&&txt(b[k]).trim()).map(([k,l])=>'<option value="'+safe(k)+'">'+safe(l)+'</option>').join('')+'</select><button data-lp56="element" type="button">طباعة العنصر المحدد</button></div><p id="lp56-share-status" class="lp56-status" role="status"></p></section>'+
 '<section class="lp56-section"><h3>٢. ورقة العمل</h3>'+(b.worksheet_text?'<p>اختر الأسئلة المطلوبة للطباعة؛ يمكن تعديلها أو إضافة أسئلة من ورشة التحضير.</p><div class="lp56-list">'+String(b.worksheet_text).split(/\r?\n/).filter(s=>s.trim()).map(q=>'<label><input type="checkbox" data-lp-question checked value="'+safe(q)+'"><span>'+safe(q)+'</span></label>').join('')+'</div>':'')+linkBlock(worksheet)+'<div class="lp56-actions"><button type="button" data-lp56="worksheet">طباعة ورقة العمل / PDF</button><button type="button" data-lp56="answers">طباعة نموذج الإجابة الخاص</button><button type="button" data-lp56="worksheet-share" '+(!worksheet?'disabled':'')+'>إرسال رابط ورقة العمل</button></div></section>'+
 '<section class="lp56-section"><h3>٣. المعلم الصغير — جماعة آفاق</h3><p class="lp56-hint">إسناد مهمة عرض الدرس إلى عضو معتمد، دون مشاركة درجات أو بيانات الطلاب خارج المنصة.</p>'+(auth.user?.role==='supervisor'?'<div class="lp56-grid"><label>العضو<select id="lp56-members"><option value="">جارٍ التحميل…</option></select></label><label>الموعد (اختياري)<input id="lp56-due" type="date"></label></div><button type="button" data-lp56="assign" '+(!link?'disabled':'')+'>إسناد مهمة المعلم الصغير</button>':'<p>إسناد مهام الجماعة متاح للمشرف الرئيسي وفق الصلاحية الأصلية.</p>')+'<p id="lp56-club-status" class="lp56-status" role="status"></p></section>'+
 '<section class="lp56-section"><h3>٤. تقويم المشاركة — الرصد الفعلي لنقاط A</h3><p class="lp56-hint">اختر الطلاب المشاركين؛ تُضاف النقاط إلى العمود الأخضر ثم الأصفر أو إلى عمود الخصم الأحمر. لا يغير الرصد مجموع درجات الرياضيات. لكل عملية سجل بالدرس والشعبة والنشاط والتاريخ.</p><div class="lp56-grid"><label>الشعبة<select id="lp56-class">'+classes.map(c=>'<option>'+safe(c)+'</option>').join('')+'</select></label><label>تاريخ الحصة<input id="lp56-date" type="date" value="'+today()+'"></label><label>النشاط<select id="lp56-activity">'+activities.map(a=>'<option>'+safe(a)+'</option>').join('')+'</select></label><label>نوع المشاركة<select id="lp56-kind"><option value="plus">A+ موجب</option><option value="minus">A− سالب</option></select></label><label>عدد النقاط لكل طالب<input id="lp56-points" type="number" min="1" max="100" step="1" value="1"></label></div><h4>طلاب الشعبة</h4><div class="lp56-list" id="lp56-students">جارٍ التحميل…</div><div class="lp56-actions"><button type="button" class="primary" data-lp56="award" '+(r.academic_year!=='2026/2027'?'disabled':'')+'>رصد النقاط في كشف الدرجات الفعلي</button><button type="button" data-lp56="refresh">تحديث الرصد</button></div><p id="lp56-point-status" class="lp56-status" role="status"></p><h4>سجل مشاركات الدرس (آخر 200 عملية فردية)</h4><div id="lp56-history"></div></section></div>';
 document.body.appendChild(dlg);dlg.addEventListener('cancel',e=>{e.preventDefault();if(!busy)close()});dlg.addEventListener('change',e=>{e.stopPropagation();if(e.target.id==='lp56-class'){if(busy)return;void loadRoster()}});
 dlg.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-lp56]');if(!b||!active())return;const a=b.dataset.lp56;if(busy&&['close','award','assign','refresh'].includes(a))return;if(a==='close')close();else if(a==='prompt')copy(prompt(record),'lp56-share-status');else if(a==='copy')copy(link,'lp56-share-status');else if(a==='share'||a==='worksheet-share'){const l=a==='share'?link:worksheet;if(l)window.open('https://wa.me/?text='+encodeURIComponent(record.lesson+'\n'+l),'_blank','noopener,noreferrer')}else if(a==='print')print('lesson');else if(a==='worksheet')print('worksheet');else if(a==='answers')print('answers');else if(a==='element')print('element');else if(a==='quick-plus'||a==='quick-minus'){const serial=Number(b.dataset.serial);if(!busy&&roster.some(s=>Number(s.serial_no)===serial&&s.marks?.status!=='approved'))void award({kind:a==='quick-plus'?'plus':'minus',serial})}else if(a==='award')void award();else if(a==='refresh')void loadRoster();else if(a==='assign')void assign()});
 dlg.showModal();if(classes.length&&r.academic_year==='2026/2027')void loadRoster();else message('lp56-point-status','رصد A مرتبط بالعام 2026/2027 فقط.');if(auth.user?.role==='supervisor')void loadMembers();
}
const oldNav=hubStaffNav,oldDash=hubStaffDashboard,oldPanel=staffPanel,oldLoad=hubLoadForTab,oldRender=render;
hubStaffNav=function(){const h=oldNav();if(!allowed()||h.includes('data-tab="'+SECTION+'"'))return h;const i=h.lastIndexOf('</div>');const b='<button type="button" data-tab="'+SECTION+'" class="'+(auth.section===SECTION?'selected':'')+'">منظومة آفاق للدروس</button>';return i<0?h+b:h.slice(0,i)+b+h.slice(i)};
hubStaffDashboard=function(){const h=oldDash();if(!allowed())return h;const box='<style>'+css+'</style><section class="lp56-home"><h2>منظومة آفاق للدروس</h2><p>فهرس الكتاب • Lovable • الروابط والباركود • أوراق العمل • المعلم الصغير • نقاط A</p><button class="primary" type="button" data-tab="'+SECTION+'">فتح منظومة آفاق للدروس</button></section>';return h.includes('<section class="hub-main hub-staff-stats">')?h.replace('<section class="hub-main hub-staff-stats">',box+'<section class="hub-main hub-staff-stats">'):h+box};
staffPanel=function(){if(auth.section!==SECTION)return oldPanel();if(!allowed())return '<p class="notice">هذا المركز مخصص للمشرف والمساعد.</p>';ssState.tab='lessons';return '<style>'+css+'</style><div class="container">'+ssBanner('منظومة آفاق للدروس','اختر الدرس من الفهرس، حضّر المحتوى، اربطه بالعرض وورقة العمل، وقيّم المشاركة من السجل المحفوظ.')+hubStaffNav()+ssYearsAndTerm()+ssDataNotice()+ssLessonForm()+'</div>'};
hubLoadForTab=function(id){oldLoad(id);if(id===SECTION&&allowed()&&ssState.loadedYear!==ssState.year&&!ssState.loading)void ssLoadRecords()};
render=function(){if(dlg&&!active())close();if(contextToken!==auth.token){contextToken=auth.token;if(here()){ssState.records=[];ssState.loadedYear='';ssState.editing=null;ssState.lessonDraft=null;ssState.lessonUnit='';ssState.lessonName=''}}const v=oldRender.apply(this,arguments);if(here()&&ssState.loadedYear!==ssState.year&&!ssState.loading&&!ssState.error)Promise.resolve().then(()=>{if(here()&&!ssState.loading&&ssState.loadedYear!==ssState.year&&!ssState.error)void ssLoadRecords()});return v};
document.addEventListener('click',e=>{const b=e.target.closest('[data-lp56-open]');if(b){e.preventDefault();open(b.dataset.lp56Open)}if(e.target.closest('#portalLogout'))close()});
document.addEventListener('input',e=>{if(here()&&e.target.closest('#ssRecordForm[data-type="lesson_plan"]'))ssLessonFormChange({currentTarget:e.target})});

/* Import is an explicit reviewable transfer; never fetch a private project with credentials in the browser. */
let teaching=false,teachToken='',published=[],publishedToken='',publishedBusy=false,publishedLoaded=false,publishedError='';
const importGroups=['learning_objectives','activities','strategies','physical_resources','digital_resources','apps','assessment_types'];
const importText=['title','can_do','prior_learning','warmup','vocabulary','exploration','main_activity','activity_details','extra_strategies','extra_physical_resources','extra_apps','resource_links','diagnostic_assessment','formative','final_assessment','inductive_questions','assessment_questions','enrichment','remedial','reinforcement','homework','worksheet_text','worksheet_answers','app_project_url','presentation_url','worksheet_url'];
function importLesson(){
 const form=document.querySelector('#ssRecordForm[data-type="lesson_plan"]'),status=document.getElementById('afaqImportStatus');
 if(!form||!allowed()||!status)return;
 try{
  const x=JSON.parse(document.getElementById('afaqLessonImport').value);
  if(!x||typeof x!=='object'||Array.isArray(x))throw Error('صيغة الدرس غير صحيحة.');
  const data=x.body&&typeof x.body==='object'&&!Array.isArray(x.body)?{...x.body,title:x.title||x.body.title}:x;
  if(x.lesson&&x.lesson!==form.elements.lesson.value)throw Error('اختر عنوان الدرس المطابق في الفهرس أولًا.');
  if(x.unit&&x.unit!==form.elements.unit.value)throw Error('اختر الوحدة المطابقة أولًا.');
  const next={};
  for(const k of [...importGroups,...importText]){
   if(data[k]==null)continue;
   if(typeof data[k]==='string')next[k]=data[k];
   else if(Array.isArray(data[k])&&data[k].every(v=>typeof v==='string'))next[k]=data[k].join('\n');
   else throw Error('الحقل '+k+' يجب أن يكون نصًا أو قائمة نصوص.');
   if(k.endsWith('_url')&&next[k]&&!url(next[k]))throw Error('رابط غير صالح: '+k);
  }
  if(!Object.keys(next).length)throw Error('لم توجد عناصر درس قابلة للاستيراد.');
  if(!confirm('استبدال العناصر الموجودة في النموذج بالعناصر المستوردة؟ لن يُحفظ أو يُنشر الدرس قبل مراجعته.'))return;
  for(const k of importText){if(k in next&&form.elements.namedItem(k))form.elements.namedItem(k).value=next[k];}
  for(const k of importGroups){
   if(!(k in next))continue;
   const values=next[k].split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
   const fields=[...form.querySelectorAll('input[type=checkbox][name="'+k+'"]')];
   fields.forEach(f=>f.checked=values.includes(f.value));
   const unknown=values.filter(v=>!fields.some(f=>f.value===v));
   if(k==='learning_objectives'){form.elements.custom_objectives.value=unknown.join('\n');continue}
   const host=fields[0]?.closest('.ss-checks');
   if(host)for(const value of unknown){const label=document.createElement('label'),field=document.createElement('input'),span=document.createElement('span');field.type='checkbox';field.name=k;field.value=value;field.checked=true;span.textContent=value;label.append(field,span);host.append(label);}
  }
  form.elements.lesson_source.value='Lovable';form.elements.publish_students.value='لا';form.elements.publish_club.value='لا';
  ssLessonFormChange({currentTarget:form});status.textContent='تم نقل العناصر إلى مواضعها. راجعها، وعدّل ورقة العمل، ثم احفظ الدرس.';
 }catch(e){status.textContent='تعذر الاستيراد: '+String(e.message||e)}
}
function lessonFeed(club=false){
 const rows=published.filter(x=>club?x.to_club:x.to_student).sort(ssCurriculumSort);
 const textKeys=[['learning_objectives','الأهداف'],['can_do','عبارات أستطيع'],['prior_learning','التعلم السابق'],['warmup','التمهيد'],['vocabulary','مفردات الدرس'],['exploration','لنستكشف'],['main_activity','النشاط الأساسي'],['activity_details','الأنشطة'],['inductive_questions','أسئلة الاستقراء'],['final_assessment','التقويم الختامي'],['enrichment','الإثراء'],['remedial','العلاج'],['reinforcement','التعزيز'],['homework','الواجب'],['worksheet_text','ورقة العمل']];
 const body=publishedError?'<p>'+safe(publishedError)+'</p>':!publishedLoaded?'<p>جارٍ تحميل الدروس المنشورة…</p>':!rows.length?'<p>لا توجد دروس منشورة لك حاليًا.</p>':rows.map(row=>{
  const b=row.content||{},link=url(b.presentation_url),worksheet=url(b.worksheet_url);
  return '<article class="lp56-section"><h3>'+safe(row.lesson||row.title)+'</h3><p>'+safe(row.unit||'')+'</p>'+(club?'<p>درس جاهز للتدريب على التدريس المصور بعد مراجعة المعلم.</p>':'')+(link?'<a class="primary" target="_blank" rel="noopener noreferrer" href="'+safe(link)+'">فتح الدرس التفاعلي</a>':'')+(worksheet?'<p><a target="_blank" rel="noopener noreferrer" href="'+safe(worksheet)+'">فتح ورقة العمل الأصلية</a></p>':'')+textKeys.filter(([k])=>txt(b[k]).trim()).map(([k,l])=>'<details><summary>'+safe(l)+'</summary><p style="white-space:pre-wrap">'+safe(txt(b[k]))+'</p></details>').join('')+'</article>';
 }).join('');
 return '<section class="lp56-home" id="'+(club?'afaqClubPublishedLessons':'afaqStudentPublishedLessons')+'"><h2>'+(club?'دروس المعلم الصغير — التدريس المصور':'دروسي المنشورة من المعلم')+'</h2>'+body+'<button type="button" class="outline" data-afaq-feed-refresh>تحديث الدروس</button></section>';
}
function placeFeed(){
 if(auth.user?.role!=='student'||state.page!=='dashboard')return;
 const app=document.getElementById('app');if(app){const prev=document.getElementById('afaqStudentPublishedLessons');if(prev)prev.outerHTML=lessonFeed();else app.insertAdjacentHTML('beforeend','<div class="container">'+lessonFeed()+'</div>')}
 const club=document.getElementById('afaqClubPublishedLessons');if(club)club.outerHTML=lessonFeed(true);
}
async function loadFeed(force=false){
 if(auth.user?.role!=='student'||!auth.token)return;
 if(publishedToken!==auth.token){publishedToken=auth.token;published=[];publishedLoaded=false;publishedBusy=false;publishedError=''}
 if(publishedBusy||publishedLoaded&&!force)return;
 const token=auth.token;publishedBusy=true;publishedError='';
 try{const r=await api('published_lessons');if(auth.token!==token)return;published=r.items||[];publishedLoaded=true}
 catch(e){if(auth.token===token)publishedError='تعذر جلب الدروس: '+String(e.message||e)}
 finally{if(auth.token===token){publishedBusy=false;placeFeed()}}
}
const prevClub=typeof ac24ModalContent==='function'?ac24ModalContent:null;
if(prevClub)ac24ModalContent=function(){const h=prevClub.apply(this,arguments);return auth.user?.role==='student'&&AC24.member?h+lessonFeed(true):h};
const prevNav=hubStaffNav,prevDash=hubStaffDashboard,prevPanel=staffPanel,prevRender=render;
/* Use the original authenticated teaching workspace; no new credentials or role grants. */
window.afaqTeacherNavigationView=()=>allowed()&&teaching&&teachToken===auth.token;
window.afaqRestoreTeacherNavigation=value=>{teaching=value===true&&allowed();teachToken=auth.token;};
window.afaqEnterTeacherWorkspace=function(target='overview'){
 if(!allowed())return false;
 teaching=true;teachToken=auth.token;
 auth.section=teacherRoutes.some(([id])=>id===target)?target:'overview';
 route('dashboard');
 if(auth.section!=='overview'&&typeof hubLoadForTab==='function')hubLoadForTab(auth.section);
 return true;
};
const teacherRoutes=[['overview','الرئيسية'],[SECTION,'ورشة التحضير'],['staff_hub','التخطيط وملف المعلم'],['students','التقويم الفردي'],['afaq_student_records','ملفات الطلاب والمرفقات'],['official_register','سجل الرصد الفعلي'],['class_results','كشوف الشعب والشهادات'],['study_reports','التغذية الراجعة'],['companion_register','السجل المصاحب'],['school_live_schedule','الحصص المباشرة'],['hub_print','الطباعة والشهادات'],['hub_apps','التطبيقات'],['staff_contacts','التواصل والدليل'],['content','سجل الموارد التعليمية']];
const ownerTeacher=()=>['supervisor','teacher'].includes(auth.user?.role)&&!!auth.token;
const personalGroups=[
 ['التخطيط والتحضير','▤',[['tab',SECTION,'منظومة آفاق للدروس'],['work','annual','الخطة السنوية'],['work','term','الخطة الفصلية'],['work','motto','ميثاق المعلم'],['work','goals','أهداف إجادة'],['work','initiatives','المبادرات المهنية']]],
 ['التدريس والمصادر','▦',[['route','work','مكتبة أوراق العمل والمرفقات الأصلية'],['work','resources','مصادر التعلم'],['work','exams','بنك الاختبارات'],['tab','school_live_schedule','الحصص المباشرة والمواعيد'],['tab','hub_apps','التطبيقات التعليمية']]],
 ['التقويم والدرجات','✓',[['tab','official_register','سجل الرصد الفعلي'],['tab','students','متابعة الطالب والتقويم'],['tab','afaq_student_records','ملفات الطلاب وأوراق التقييم والسلوك'],['tab','class_results','كشوف النتائج والشعب'],['tab','study_reports','التغذية الراجعة والعلاج والإثراء'],['tab','companion_register','السجل المصاحب']]],
 ['الشهادات والطباعة','▣',[['tab','hub_print','مركز الطباعة وشهادات التقدير المخصصة'],['tab','class_results','شهادات النتائج الفردية والجماعية'],['tab','official_register','طباعة سجل الرصد']]],
 ['التواصل والموارد المؤسسية','✉',[['tab','staff_contacts','التواصل المهني ودليل الهاتف'],['tab','content','سجل المواد التعليمية والمكتبة']]],
];
const teacherHomeAnchors={intro:'.afaq-final-introduction',journey:'.afaq-about-learning-path',services:'.afaq-about-block-heading',honor:'.afaq-honor-board',news:'.afaq-final-news-block',discovery:'.afaq-promo-area',football:'.foot-v10-promo',community:'#afaq-community',youtube:'#afaq-youtube',other:'#afaq-other-initiatives'};
const teacherPriority=[
 [SECTION,'آفاق للدروس والتحضير','فهرس الكتاب، Lovable، ورقة العمل، الباركود، المعلم الصغير','▤','plan'],
 ['official_register','سجل الدرجات والرصد الفعلي','الدرجات الأصلية، التقييم المستمر ونقاط A','✓','grades'],
 ['class_results','لوحة الدرجات الفعلية ونتائج الشعب','الكشوف والتحليل ومستويات الأداء والشهادات','▥','results'],
 ['hub_print','شهادات التقدير والطباعة','الشهادات المخصصة وطباعة المستندات','🏅','cert'],
 ['students','التقويم الفردي ومتابعة الطلبة','بيانات الطالب والتقويم والملاحظات','👥','student'],
 ['study_reports','التغذية الراجعة والعلاج والإثراء','متابعة التحسن والمسارات والتقارير','↗','feedback']
];
const teacherReferences=[
 ['route','academy_math','بوابة الرياضيات'],['route','learning','التعليم والتعلم والدروس'],['route','question_bank','بنك الأسئلة والتدريبات'],['route','adaptive','العلاج والإثراء'],['route','library','المكتبة الرياضية والعلمية'],['route','audio','مكتبة الاستماع والوسائط'],['route','work','أوراق العمل والمشروعات'],['route','contests','الألعاب والمسابقات'],['contest','teacher','نجوم آفاق — حساب المعلم'],['route','fun','المرح والتسلية'],['route','support','الدعم والتواصل'],['route','parent','بوابة ولي الأمر — الدخول بصلاحيته'],['home','honor','لوحة الشرف المنشورة'],['home','news','تحديثات آفاق والأخبار العامة'],['home','community','المبادرات المجتمعية'],['home','youtube','قناة آفاق والوسائط'],['home','other','المبادرات الأخرى'],['home','football','مباريات اليوم'],['home','discovery','اكتشف مواقع ومواد مفيدة']
];
function ownerTeacherHome(){
 const button=([kind,id,label])=>kind==='contest'?'<a class="outline teacher92-settings-link" href="competition.html?teacher=1">'+safe(label)+' ↗</a>':'<button class="outline" type="button" '+(kind==='work'?'data-hub-staff':kind==='route'?'data-route':kind==='home'?'data-teacher-home-anchor':'data-tab')+'="'+safe(id)+'">'+safe(label)+' <span aria-hidden="true">↗</span></button>';
 const profile='<section class="teacher92-welcome"><div><span class="teacher92-kicker">الملف المهني • معلم الرياضيات</span><h1>الأستاذ سعيد بن جمعة البريكي <small dir="ltr">1MA4</small></h1><p>مدرسة الحسين بن علي للتعليم الأساسي • العام الدراسي ٢٠٢٦ / ٢٠٢٧</p><div class="teacher92-classes"><span>السادس / ٤</span><span>السادس / ٥</span><span>السادس / ٦</span></div></div><div class="teacher92-welcome-actions"><button class="outline" data-route="home" type="button">⌂ الصفحة الرئيسية للمنصة</button><button class="outline" data-afaq-teaching="exit" type="button">إعدادات الحساب / العودة</button></div></section>';
 const priority='<section class="teacher92-section"><h2>مهامي الأساسية</h2><p>دخول مباشر إلى الأدوات الفعلية المرتبطة بسجلاتك، دون نسخ البيانات.</p><div class="teacher92-priority">'+teacherPriority.map(([id,title,desc,icon,theme])=>'<button type="button" data-tab="'+safe(id)+'" class="teacher92-card teacher92-'+theme+'"><span class="teacher92-icon" aria-hidden="true">'+icon+'</span><strong>'+safe(title)+'</strong><small>'+safe(desc)+'</small><span class="teacher92-open">فتح الأداة ↗</span></button>').join('')+'</div></section>';
 const groups='<section class="teacher92-section"><h2>أعمالي وسجلاتي المهنية</h2><div class="teacher92-groups">'+personalGroups.map(([title,icon,items])=>'<details class="teacher92-group"><summary>'+icon+' '+safe(title)+'</summary><div class="teacher92-links">'+items.map(button).join('')+'</div></details>').join('')+'</div></section>';
 const ownInitiatives='<section class="teacher92-section"><h2>مبادراتي العلمية والرياضية</h2><p>المحتوى المنشور نفسه في بوابة الرياضيات، مع بقاء الأذونات الأصلية.</p>'+(typeof window.afaqTeacherInitiativesSummary==='function'?window.afaqTeacherInitiativesSummary():'<button type="button" class="outline" data-academy-initiatives>عرض المبادرات الأصلية</button>')+'<div class="teacher92-inline">'+(auth.user?.role==='teacher'?'<a class="outline teacher92-settings-link" href="teacher.html?settings=1&view=initiatives">تحرير مبادراتي من سجلات المعلم ↗</a>':'')+button(['work','initiatives','الإنماء المهني وتوثيق المبادرات'])+'</div></section>';
 const refs='<section class="teacher92-section"><h2>مرجعياتي وروابط المنصة</h2><p>تفتح هذه الروابط القسم الأصلي في آفاق، مع استبعاد بوابات المواد الأخرى.</p><div class="teacher92-refgrid">'+teacherReferences.map(button).join('')+'</div></section>';
 const lessonRows=ssState.loadedYear===ssState.year?ssState.records.filter(r=>r.record_type==='lesson_plan'&&!ssIsLessonSample(r)).sort(ssCurriculumSort):null;
 const saved='<details class="teacher92-group teacher92-saved"><summary>الدروس المحفوظة — فتح وتحرير'+(lessonRows?' ('+lessonRows.length+')':'')+'</summary>'+(lessonRows?(lessonRows.length?lessonRows.map(r=>'<article class="lp56-section"><h3>'+safe(r.title)+'</h3><div class="teacher92-inline"><button type="button" data-afaq-teach-edit="'+safe(r.id)+'">تحرير التحضير</button><button type="button" data-lp56-open="'+safe(r.id)+'">عرض وإدارة الحصة</button></div></article>').join(''):'<p>لا توجد دروس محفوظة لهذا العام.</p>'):'<p>'+safe(ssState.error||'جارٍ جلب الدروس…')+'</p>')+'</details>';
 const portfolio=window.AfaqPortfolio162?.render?.()||'';
 const existing=priority+saved+groups+ownInitiatives+refs;
 return '<div class="container teacher92-home" dir="rtl">'+ssBanner('لوحة معلم الرياضيات','التخطيط والتدريس والتقويم • مصدر بيانات واحد')+profile+(portfolio?portfolio+'<details class="pf-legacy"><summary>الأدوات والسجلات والمرجعيات الأصلية</summary>'+existing+'</details>':existing)+'</div>';
}
const teacherNav=()=>'<div class="hub-staff-nav">'+teacherRoutes.map(([id,label])=>'<button type="button" data-tab="'+id+'" class="'+(auth.section===id?'selected':'')+'">'+label+'</button>').join('')+'</div>';
hubStaffNav=function(){return teaching&&allowed()?(auth.section==='overview'?'':''):prevNav()};
hubStaffDashboard=function(){
 if(!allowed())return prevDash();
 if(!teaching)return prevDash()+'<section class="lp56-home"><h2>حساب المعلم</h2><p>واجهة أعمال التدريس ضمن الجلسة الحالية للمشرف.</p><button type="button" class="primary" data-afaq-teaching="enter">الدخول إلى صفحة المعلم</button></section>';
 if(ownerTeacher())return ownerTeacherHome();
 return '<div class="container">'+ssBanner('صفحة المعلم','تحضير الدروس • التدريس • الدرجات • الطباعة')+teacherNav()+'<section class="lp56-home"><h2>منظومة آفاق للدروس</h2><p>دروسك المحفوظة في ورشة التحضير، وحساب Lovable.</p><button class="primary" type="button" data-tab="'+SECTION+'">ورشة التحضير ومكتبة الدروس</button> <a target="_blank" rel="noopener noreferrer" href="https://lovable.dev/">حساب Lovable</a></section><h3>آخر الدروس المحفوظة</h3>'+ (ssState.loadedYear===ssState.year?ssState.records.filter(r=>r.record_type==='lesson_plan'&&!ssIsLessonSample(r)).sort(ssCurriculumSort).map(r=>'<article class="lp56-section"><h3>'+safe(r.title)+'</h3><button type="button" data-afaq-teach-edit="'+safe(r.id)+'">تحرير التحضير</button> <button type="button" data-lp56-open="'+safe(r.id)+'">عرض وإدارة الحصة</button></article>').join(''):'<p>جارٍ جلب الدروس…</p>')+'<button class="outline" data-afaq-teaching="exit" type="button">'+(auth.user?.role==='teacher'?'العودة إلى إعدادات حساب المعلم':'العودة إلى حساب المشرف')+'</button></div>';
};
/* V108: separate global teacher directory from local section controls. */
staffPanel=function(){
 const active=teaching&&allowed();
 if(active&&!teacherRoutes.some(([id])=>id===auth.section))auth.section='overview';
 const markup=prevPanel.apply(this,arguments);
 if(!active||auth.section==='overview'||typeof markup!=='string')return markup;
 const t=document.createElement('template');t.innerHTML=markup;
 t.content.querySelectorAll('.hub-staff-nav,.ss-main-menu').forEach(n=>n.remove());
 t.content.querySelectorAll('.chips').forEach(n=>{
  const children=[...n.children];
  if(children.length&&children.every(k=>k.matches('button[data-tab]')))n.remove();
 });
 return t.innerHTML;
};
render=function(){
 if(teachToken!==auth.token){teachToken=auth.token;teaching=auth.user?.role==='teacher'}
 if(publishedToken!==auth.token){publishedToken=auth.token;published=[];publishedLoaded=false;publishedBusy=false;publishedError=''}
 const result=prevRender.apply(this,arguments);
 if(teaching&&allowed()&&state.page==='dashboard'&&auth.section==='overview'&&ssState.loadedYear!==ssState.year&&!ssState.loading&&!ssState.error)Promise.resolve().then(()=>{if(teaching&&!ssState.loading&&ssState.loadedYear!==ssState.year)void ssLoadRecords()});
 if(auth.user?.role==='student'&&state.page==='dashboard'){placeFeed();if(!publishedLoaded&&!publishedBusy&&!publishedError)void loadFeed()}
 return result;
};
document.addEventListener('click',ev=>{
 const ref=ev.target.closest('[data-teacher-home-anchor]');
 if(ref&&allowed()&&teaching){const selector=teacherHomeAnchors[ref.dataset.teacherHomeAnchor];if(selector){route('home',false);const target=document.querySelector('#app '+selector);if(target){const fold=target.closest('details');if(fold)fold.open=true;window.afaqRevealInitiative?.(target);target.scrollIntoView({behavior:'smooth',block:'start'});}else{document.querySelector('#app')?.scrollIntoView({behavior:'smooth',block:'start'});}}return;}
 const edit=ev.target.closest('[data-afaq-teach-edit]');if(edit&&teaching&&allowed()){auth.section=SECTION;if(typeof window.afaqOpenMatrixRecord==='function')window.afaqOpenMatrixRecord(edit.dataset.afaqTeachEdit);else ssChooseTeacherRecord(edit.dataset.afaqTeachEdit);return}
 if(ev.target.closest('#afaqImportLesson')){ev.preventDefault();importLesson()}
 if(ev.target.closest('[data-afaq-feed-refresh]'))void loadFeed(true);
 const b=ev.target.closest('[data-afaq-teaching]');
 if(b&&allowed()){if(auth.user?.role==='teacher'&&b.dataset.afaqTeaching==='exit'){location.href='teacher.html?settings=1';return}teaching=b.dataset.afaqTeaching==='enter';teachToken=auth.token;auth.section='overview';render();}
});

let projectDraft=[],projectImportBusy=false,projectPreviewSource='',projectPreviewToken='',projectPreviewYear='';
function projectEntries(x){
 if(!x||typeof x!=='object'||!Array.isArray(x.lessons)||x.lessons.length<1||x.lessons.length>50)throw Error('أرفق ملف مشروع يحوي قائمة lessons من درس واحد إلى ٥٠ درسًا.');
 if(Number(x.schema_version)!==1)throw Error('إصدار ملف المشروع غير مدعوم. استخدم schema_version: 1.');
 if(typeof x.project_id!=='string'||!x.project_id.trim())throw Error('معرّف المشروع مطلوب.');
 const seen=new Set(),keys=new Set();
 return x.lessons.map((entry,i)=>{
  try{
   if(!entry||typeof entry!=='object'||Number(entry.grade)!==6||![1,2].includes(Number(entry.semester)))throw Error('حدد الصف السادس والفصل الدراسي.');
   const semester=Number(entry.semester),unit=String(entry.unit||''),lesson=String(entry.lesson||'');
   if(!(SS_CATALOG[semester]?.[unit]||[]).includes(lesson))throw Error('لم يطابق العنوان فهرس الكتاب: '+unit+' / '+lesson);
   const key=String(entry.lesson_key||'').trim(),identity=JSON.stringify([semester,unit,lesson]);
   if(!key||keys.has(key)||seen.has(identity))throw Error('معرّف أو درس مكرر في المشروع.');
   keys.add(key);seen.add(identity);
   const data=entry.body;
   if(!data||typeof data!=='object'||Array.isArray(data))throw Error('عناصر الدرس غير موجودة.');
   const body={lesson_source:'Lovable',source_project_id:x.project_id.slice(0,200),source_lesson_key:key.slice(0,200),source_route:String(entry.source_route||'').slice(0,500),source_version:String(x.content_version||'').slice(0,200),lesson_number:String(entry.lesson_number||'').slice(0,50),publish_students:'لا',publish_club:'لا',classes:[],teach_days:[]};
   for(const k of importGroups){
    if(data[k]==null)continue;
    if(!Array.isArray(data[k])||!data[k].every(v=>typeof v==='string'))throw Error('قائمة غير صالحة: '+k);
    body[k]=data[k].map(v=>v.trim()).filter(Boolean);
   }
   for(const k of importText.filter(k=>k!=='title')){
    if(data[k]==null)continue;
    if(typeof data[k]==='string')body[k]=data[k].trim();
    else if(Array.isArray(data[k])&&data[k].every(v=>typeof v==='string'))body[k]=data[k].join('\n');
    else throw Error('عنصر غير صالح: '+k);
    if(k.endsWith('_url')&&body[k]&&!url(body[k]))throw Error('رابط غير صالح: '+k);
   }
   if(!body.apps?.includes('Lovable'))body.apps=[...(body.apps||[]),'Lovable'];
   if(!body.can_do&&!body.learning_objectives?.length&&!body.main_activity&&!body.worksheet_text&&!body.presentation_url)throw Error('لا يوجد محتوى تعليمي كافٍ.');
   if(JSON.stringify(body).length>18000)throw Error('حجم المحتوى يتجاوز سعة سجل التحضير.');
   return {valid:true,semester,unit,lesson,title:String(entry.title||lesson).slice(0,240),body};
  }catch(err){return {valid:false,lesson:String(entry?.lesson||('الدرس '+(i+1))),error:err.message};}
 }).sort((a,b)=>Number(b.valid)-Number(a.valid)||ssCurriculumSort(a,b));
}
async function previewProject(){
 const host=document.getElementById('afaqProjectPreview'),input=document.getElementById('afaqLessonImport');
 if(!host||!allowed()||projectImportBusy)return;
 try{
  projectPreviewSource=input.value;projectPreviewToken=auth.token;projectPreviewYear=ssState.year;projectDraft=projectEntries(JSON.parse(input.value));
  const year=ssState.year,token=auth.token;
  const fresh=await api('teacher_records',{academic_year:year});
  if(token!==auth.token||year!==ssState.year||!host.isConnected)return;
  const records=fresh.items||[];
  projectDraft.forEach(item=>{if(item.valid)item.existing=records.some(r=>r.record_type==='lesson_plan'&&!ssIsLessonSample(r)&&Number(r.semester)===item.semester&&r.unit===item.unit&&r.lesson===item.lesson)});
  host.innerHTML='<h4>دروس المشروع مرتبة حسب فهرس الكتاب</h4>'+projectDraft.map((item,i)=>'<p><label><input type="checkbox" data-afaq-project-row="'+i+'" '+(item.valid&&!item.existing?'checked':'disabled')+'> '+safe(item.lesson)+'</label> — '+safe(!item.valid?item.error:item.existing?'موجود سابقًا؛ حرّره لتحديثه دون تكرار':item.unit+' • الفصل '+item.semester+' • '+(item.body.lesson_number||'رقم الدرس غير محدد'))+'</p>').join('')+'<button type="button" class="primary" id="afaqSaveProjectLessons">حفظ الدروس الجديدة كمسودات مستقلة</button><p>لن يتم استبدال أي درس سابق أو نشر درس للطلاب تلقائيًا.</p>';
 }catch(err){projectDraft=[];host.textContent='تعذر استعراض المشروع: '+err.message}
}
async function saveProjectLessons(){
 if(!allowed()||projectImportBusy)return;
 const host=document.getElementById('afaqProjectPreview'),token=auth.token,year=ssState.year;
 if(!host||token!==projectPreviewToken||year!==projectPreviewYear||document.getElementById('afaqLessonImport')?.value!==projectPreviewSource)return alert('أعد استعراض المشروع بعد تغيير الملف أو العام الدراسي.');
 const selected=[...host.querySelectorAll('[data-afaq-project-row]:checked')].map(x=>projectDraft[Number(x.dataset.afaqProjectRow)]).filter(x=>x?.valid&&!x.existing);
 if(!selected.length)return alert('اختر درسًا جديدًا أولًا.');
 if(!confirm('حفظ '+selected.length+' درس كمسودات مستقلة دون نشر؟'))return;
 projectImportBusy=true;let done=0,skipped=0;const errors=[];
 host.querySelector('#afaqSaveProjectLessons').disabled=true;
 try{
  const fresh=await api('teacher_records',{academic_year:year});
  const rows=fresh.items||[];
  for(const item of selected){
   if(token!==auth.token||year!==ssState.year)break;
   if(rows.some(r=>r.record_type==='lesson_plan'&&!ssIsLessonSample(r)&&Number(r.semester)===item.semester&&r.unit===item.unit&&r.lesson===item.lesson)){skipped++;continue;}
   try{await api('save_teacher_record',{record_type:'lesson_plan',academic_year:year,semester:item.semester,unit:item.unit,lesson:item.lesson,title:item.title,body:item.body});done++;rows.push({...item,record_type:'lesson_plan'});}
   catch(err){errors.push(item.lesson+': '+err.message)}
  }
 }catch(err){errors.push(err.message)}
 finally{projectImportBusy=false;if(auth.token===token){alert('حُفظ '+done+' درس، وتُجاوز '+skipped+' درس موجود.'+(errors.length?'\n'+errors.join('\n'):''));await ssLoadRecords();}}
}
document.addEventListener('change',async ev=>{
 if(ev.target.id!=='afaqLessonFile'||!allowed())return;
 const file=ev.target.files?.[0],input=document.getElementById('afaqLessonImport');
 if(!file||!input)return;
 if(file.size>1000000){alert('ملف المشروع كبير؛ قسّمه إلى ملفات أصغر.');return;}
 try{input.value=await file.text();await previewProject()}catch(err){alert(err.message)}
});
document.addEventListener('click',ev=>{
 if(ev.target.closest('#afaqImportProject'))void previewProject();
 if(ev.target.closest('#afaqSaveProjectLessons'))void saveProjectLessons();
});
})();