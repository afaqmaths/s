/* V5 — a single textbook-ordered lesson register. No sample records are counted as prepared. */
(function(){
'use strict';
if(typeof ssLessonForm!=='function'||typeof ssBookMeta!=='function')return;
const E=ssEsc,allowed=()=>canEdit()&&!!auth.token;
const columns=[
 ['learning_objectives','الأهداف'],['can_do','عبارات أستطيع'],['warmup','التمهيد'],['prior_learning','التعلم السابق'],['vocabulary','المفردات'],['exploration','الاستكشاف'],['main_activity','النشاط الأساسي'],['activity_details','الأنشطة'],['strategies','الاستراتيجيات'],['physical_resources','الوسائل'],['apps','البرامج والعرض'],['diagnostic_assessment','التقويم القبلي'],['formative','التقويم التكويني'],['inductive_questions','الاستقراء والاستدلال'],['final_assessment','التقويم الختامي'],['remedial','العلاج'],['enrichment','الإثراء'],['reinforcement','التعزيز'],['homework','الواجب'],['worksheet_text','ورقة العمل'],['assessment_questions','أسئلة الاختبارات']
];
const groups={activity_details:['activities'],strategies:['extra_strategies'],physical_resources:['extra_physical_resources','digital_resources'],apps:['extra_apps','app_project_url','presentation_url','resource_links'],formative:['assessment_types'],worksheet_text:['worksheet_url','worksheet_sections','worksheet_links','worksheet_answers','shared_answer_text','shared_answer_links','board_links','video_links','other_material_links','release_work_answers','answer_release_mode','answer_release_at','publish_management','publish_it']};
const names={activities:'أنماط الأنشطة',extra_strategies:'استراتيجيات إضافية',extra_physical_resources:'وسائل إضافية',digital_resources:'الوسائل الرقمية',extra_apps:'برامج إضافية',app_project_url:'مشروع Lovable (خاص بالمعلم)',presentation_url:'رابط العرض المنشور',resource_links:'روابط الموارد',assessment_types:'أنواع التقويم',worksheet_url:'رابط ورقة العمل',worksheet_answers:'نموذج الإجابة الخاص',worksheet_sections:'أقسام ورقة العمل',worksheet_links:'روابط أوراق العمل الإضافية',shared_answer_text:'الحل المشترك',shared_answer_links:'روابط الحل المشترك',board_links:'صور السبورة والملفات',video_links:'الفيديوهات',other_material_links:'روابط تعليمية أخرى',release_work_answers:'إتاحة الحل المشترك الفورية',answer_release_mode:'طريقة إظهار الحل',answer_release_at:'موعد إظهار الحل (UTC)',publish_management:'النشر للإدارة',publish_it:'النشر لتقنية المعلومات'};
const value=v=>Array.isArray(v)?v.map(x=>String(x??'').trim()).filter(Boolean).join('\n'):String(v??'').trim();
const keys=k=>[k,...(groups[k]||[])];
const ready=(r,k)=>keys(k).some(x=>!['release_work_answers','publish_management','publish_it'].includes(x)&&value(r?.body?.[x]));
const real=r=>r?.record_type==='lesson_plan'&&!ssIsLessonSample(r);
const identity=(u,l)=>JSON.stringify([u,l]);
const normal=s=>String(s||'').replace(/[\u064b-\u065f\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/\s+/g,' ').trim();
function matrixRows(term,records){
 const rows=Number(term)===1?SS_BOOK1.map(x=>({...x})):Object.entries(SS_CATALOG[term]||{}).flatMap(([unit,ls])=>ls.map(lesson=>({unit,lesson,number:'',page:''})));
 const map=new Map(rows.map(x=>[identity(x.unit,x.lesson),x]));
 for(const r of records.filter(x=>Number(x.semester)===Number(term)&&(real(x)||x.record_type==='custom_lesson'))){
  const unit=r.unit||'دروس إضافية',lesson=r.lesson||r.title;
  let m=map.get(identity(unit,lesson));
  if(!m){m=rows.find(x=>normal(x.unit)===normal(unit)&&normal(x.lesson)===normal(lesson));}
  if(!m&&Number(term)===1&&normal(lesson)==='المضاعفات المشتركة')m=rows.find(x=>x.lesson==='مضاعفات مشتركة');
  if(!m){m={unit,lesson,number:'',page:'',extra:true};rows.push(m);map.set(identity(unit,lesson),m);}
  if(real(r)){(m.records||(m.records=[])).push(r);}
 }
 return rows.map(row=>{const rs=(row.records||[]).sort((a,b)=>String(b.updated_at||'').localeCompare(String(a.updated_at||'')));return {...row,records:rs,record:rs[0]||null};});
}
let ui={token:'',year:'',term:0,query:'',filter:'all',edit:false,focus:'',pending:null},dlg=null,lastRows=[];
const originalForm=ssLessonForm;
function scope(){return allowed()&&state.page==='dashboard'&&(auth.section==='lesson_preparation'||auth.section==='staff_hub'&&ssState.tab==='lessons')}
function resetContext(){if(ui.token!==auth.token||ui.year!==ssState.year||ui.term!==ssState.term){ui={token:auth.token,year:ssState.year,term:ssState.term,query:'',filter:'all',edit:false,focus:'',pending:null};}}
function safeUrl(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
function cell(row,i,k,label){const yes=ready(row.record,k);return '<td><button type="button" class="lm-cell '+(yes?'lm-ready':'lm-empty')+'" data-lm-row="'+i+'" data-lm-key="'+k+'" title="'+E(row.lesson+' — '+label+(yes?' — محفوظ':' — غير معدّ'))+'" aria-label="'+E(row.lesson+'، '+label+(yes?'، محفوظ':'، غير معدّ'))+'">'+(yes?'✓':'＋')+'</button></td>'}
function register(){
 resetContext();lastRows=matrixRows(ssState.term,ssState.records||[]);
 const count=lastRows.filter(x=>x.record).length,filled=lastRows.filter(x=>columns.every(([k])=>ready(x.record,k))).length;
 const hidden=(ssState.records||[]).filter(x=>Number(x.semester)===ssState.term&&ssIsLessonSample(x)).length;
 const rows=lastRows.map((r,i)=>({r,i})).filter(({r})=>(!ui.query||normal(r.lesson+' '+r.unit+' '+r.number+' '+r.page).includes(normal(ui.query)))&&(ui.filter==='all'||ui.filter==='saved'&&r.record||ui.filter==='missing'&&!r.record));
 let prev='';
 const body=rows.map(({r,i})=>{
 const group=(prev!==(r.extra?'إضافية':r.unit))?'<tr class="lm-unit"><th colspan="'+(columns.length+4)+'">'+E(r.extra?'دروس إضافية خارج الفهرس الموثق':r.unit)+'</th></tr>':'';
 prev=r.extra?'إضافية':r.unit;
 const p=r.record?.body?.textbook_page||r.page||'—',num=r.record?.body?.lesson_number||r.number||'—';
 return group+'<tr><td class="lm-sticky lm-number">'+E(num)+'</td><td class="lm-sticky lm-page">'+E(p)+'</td><th scope="row" class="lm-sticky lm-name"><button type="button" data-lm-row="'+i+'" data-lm-key="all">'+E(r.lesson)+'</button>'+(r.records.length>1?'<small>'+r.records.length+' تحضيرات محفوظة</small>':'')+'</th>'+columns.map(([k,l])=>cell(r,i,k,l)).join('')+'<td><button type="button" class="outline" data-lm-row="'+i+'" data-lm-key="edit">'+(r.record?'تحرير':'إعداد')+'</button>'+(r.record?'<button type="button" class="outline" data-lp56-open="'+E(r.record.id)+'">عرض / QR</button>':'')+'</td></tr>';
 }).join('');
 return '<section class="lm-register" dir="rtl"><header><div><h2>سجل تحضير الدروس الموحد</h2><p>رياضيات الصف السادس • '+(ssState.term===1?'الفصل الأول — طبعة كتاب الطالب ٢٠٢٦':'الفصل الثاني — الفهرس المتاح')+'</p></div><div class="lm-stats"><span>الدروس <b>'+lastRows.length+'</b></span><span>محفوظ <b>'+count+'</b></span><span>مكتمل العناصر <b>'+filled+'</b></span></div></header>'+
 '<div class="lm-controls"><label>البحث<input id="lmSearch" type="search" placeholder="اسم الدرس أو الوحدة أو الصفحة" value="'+E(ui.query)+'"></label><label>حالة التحضير<select id="lmFilter"><option value="all"'+(ui.filter==='all'?' selected':'')+'>جميع الدروس</option><option value="saved"'+(ui.filter==='saved'?' selected':'')+'>المحفوظة</option><option value="missing"'+(ui.filter==='missing'?' selected':'')+'>غير المعدة</option></select></label><button type="button" class="outline" data-lm-import>استيراد Lovable / إدارة الفهرس</button><button type="button" class="outline" data-lm-refresh>تحديث</button></div>'+
 '<p class="lm-legend"><span class="lm-ready">✓</span> عنصر محفوظ <span class="lm-empty">＋</span> إضافة عنصر — انقر على أي خانة لعرضها أو تحريرها. <span>اسحب الجدول أفقيًا لرؤية جميع العناصر؛ اسم الدرس ورقم الصفحة ثابتان.</span></p>'+
 (hidden?'<p class="lm-notice">استُبعد '+hidden+' نموذج استرشادي من السجل؛ لم يُحذف من قاعدة البيانات.</p>':'')+
 '<div class="lm-scroll" tabindex="0" role="region" aria-label="جدول تحضير الدروس قابل للتمرير"><table class="lm-table"><thead><tr><th class="lm-sticky lm-number">رقم الدرس</th><th class="lm-sticky lm-page">الصفحة</th><th class="lm-sticky lm-name">اسم الدرس</th>'+columns.map(([k,l])=>'<th>'+E(l)+'</th>').join('')+'<th>إدارة الدرس</th></tr></thead><tbody>'+ (body||'<tr><td colspan="'+(columns.length+4)+'">لا توجد دروس تطابق البحث.</td></tr>')+'</tbody></table></div>'+
 '<p class="lm-notice">أرقام صفحات الفصل الأول مأخوذة من فهرس كتاب الطالب ٢٠٢٦. الرمز — يعني أن رقم الصفحة غير موثق، ويمكن إدخاله في التحضير. حالة الاكتمال تعتمد على وجود محتوى محفوظ، لا على مجرد اقتراحات.</p></section>';
}
function showEditor(row,key,record=row.record){
 if(!allowed())return;
 ui.edit=true;ui.focus=key;ui.pending=null;
 ssState.editing=record||null;ssState.lessonUnit=record?.unit||row.unit;ssState.lessonName=record?.lesson||row.lesson;ssState.lessonDraft=null;
 render();
 requestAnimationFrame(()=>{const f=document.getElementById('ssRecordForm');if(!f)return;if(key&&key!=='all'&&key!=='edit'){const name=key==='learning_objectives'?'custom_objectives':key;const target=f.elements.namedItem(name);const field=target?.nodeType===1?target:target?.[0];if(field){const fold=field.closest('details');if(fold)fold.open=true;field.scrollIntoView({block:'center',behavior:'smooth'});field.focus();return}}document.querySelector('.lm-editor')?.scrollIntoView({block:'start',behavior:'smooth'})});
}
function closeDialog(){if(dlg){if(dlg.open)dlg.close();dlg.remove();dlg=null}}
function detailMarkup(r,k,label){
 return '<section class="lm-detail-part"><h3>'+E(label)+'</h3>'+keys(k).map(x=>{const v=value(r?.body?.[x]);if(!v)return '';const u=x.endsWith('_url')?safeUrl(v):'';return (x!==k?'<h4>'+E(names[x]||x)+'</h4>':'')+(u?'<a href="'+E(u)+'" target="_blank" rel="noopener noreferrer">'+E(u)+'</a>':'<p>'+E(v)+'</p>')}).join('')+(!ready(r,k)?'<p class="muted">لم يُحفظ محتوى لهذا العنصر بعد.</p>':'')+'</section>';
}
function openDetail(row,key){
 closeDialog();if(!scope())return;const r=row.record;
 dlg=document.createElement('dialog');dlg.className='lm-dialog';dlg.dir='rtl';
 const label=key==='all'?'التحضير الكامل':columns.find(([k])=>k===key)?.[1]||'عنصر الدرس';
 dlg.innerHTML='<div class="lm-dialog-head"><div><h2>'+E(row.lesson)+'</h2><p>'+E(label)+' • صفحة '+E(r?.body?.textbook_page||row.page||'غير محددة')+'</p></div><button type="button" data-lm-close>إغلاق</button></div><div class="lm-dialog-body">'+(row.records.length>1?'<label>التحضير المحفوظ<select id="lmVersion">'+row.records.map((x,i)=>'<option value="'+i+'">'+E(x.title+' — '+String(x.updated_at||'').slice(0,10))+'</option>').join('')+'</select></label>':'')+'<div id="lmDetails">'+(key==='all'?columns.map(([k,l])=>detailMarkup(r,k,l)).join(''):detailMarkup(r,key,label))+'</div><div class="lm-dialog-actions"><button type="button" class="primary" data-lm-edit>تحرير '+(key==='all'?'الدرس':label)+'</button><button type="button" class="outline" data-lm-print>طباعة '+(key==='all'?'التحضير':'العنصر')+'</button></div></div>';
 document.body.append(dlg);let selected=r;
 dlg.querySelector('#lmVersion')?.addEventListener('change',ev=>{selected=row.records[Number(ev.target.value)]||r;dlg.querySelector('#lmDetails').innerHTML=key==='all'?columns.map(([k,l])=>detailMarkup(selected,k,l)).join(''):detailMarkup(selected,key,label)});
 dlg.querySelector('[data-lm-close]').onclick=closeDialog;
 dlg.querySelector('[data-lm-edit]').onclick=()=>{closeDialog();showEditor(row,key,selected)};
 dlg.querySelector('[data-lm-print]').onclick=()=>{const pop=window.open('','_blank');if(!pop)return alert('اسمح بفتح نافذة الطباعة.');pop.document.write('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>'+E(row.lesson)+'</title><style>@page{size:A4;margin:14mm}body{font:15px/1.8 Tahoma,Arial;color:#173d54}section{break-inside:avoid}p{white-space:pre-wrap}h3{color:#146b62}</style><h1>'+E(row.lesson)+'</h1><h2>'+E(label)+'</h2>'+dlg.querySelector('#lmDetails').innerHTML+'</html>');pop.document.close();pop.opener=null;pop.focus();pop.print()};
 dlg.addEventListener('cancel',()=>{setTimeout(closeDialog,0)});dlg.showModal();
}
ssLessonForm=function(){if(!allowed())return '<p class="notice">التحضير للحسابات المخوّلة فقط.</p>';resetContext();return register()+(ui.edit?'<section class="lm-editor"><header><h2>تحرير التحضير المحدد / الاستيراد</h2><button type="button" class="outline" data-lm-return>العودة إلى الجدول</button></header>'+originalForm()+'</section>':'')};
const originalSave=ssSaveRecord;
ssSaveRecord=async function(form){const matrix=scope()&&form?.dataset.type==='lesson_plan',token=auth.token,year=ssState.year,term=ssState.term;const ok=await originalSave(form);if(ok&&matrix&&scope()&&token===auth.token&&year===ssState.year&&term===ssState.term){ui.edit=false;ui.focus='';render()}return ok};
const oldRender=render;render=function(...args){if(!scope())closeDialog();return oldRender.apply(this,args)};
document.addEventListener('click',ev=>{
 if(!scope())return;
 const b=ev.target.closest('[data-lm-row]');if(b){const row=lastRows[Number(b.dataset.lmRow)];if(!row)return;if(ui.edit&&ssState.lessonDraft&&!confirm('الانتقال دون حفظ التعديلات؟'))return;const key=b.dataset.lmKey;if(key==='edit')showEditor(row,key);else openDetail(row,key);return}
 if(ev.target.closest('[data-lm-return]')){if(ssState.lessonDraft&&!confirm('إغلاق التحرير دون حفظ التعديلات؟'))return;ui.edit=false;ssState.editing=null;ssState.lessonDraft=null;render();return}
 if(ev.target.closest('[data-lm-import]')){if(ui.edit&&ssState.lessonDraft&&!confirm('فتح الاستيراد دون حفظ التعديلات؟'))return;ui.edit=true;ssState.editing=null;ssState.lessonDraft=null;render();document.querySelector('.lm-editor')?.scrollIntoView({block:'start',behavior:'smooth'});return}
 if(ev.target.closest('[data-lm-refresh]')){if(ssState.lessonDraft&&!confirm('تحديث السجل دون حفظ التعديلات؟'))return;ui.edit=false;ssState.editing=null;ssState.lessonDraft=null;void ssLoadRecords();}
});
document.addEventListener('change',ev=>{if(!scope())return;if(ev.target.id==='lmSearch'){ui.query=ev.target.value;render()}if(ev.target.id==='lmFilter'){ui.filter=ev.target.value;render()}});
window.afaqOpenMatrixRecord=id=>{if(!allowed())return;resetContext();const row=matrixRows(ssState.term,ssState.records).find(x=>x.records.some(r=>String(r.id)===String(id)));if(row)showEditor(row,'all',row.records.find(r=>String(r.id)===String(id)));else{const record=ssState.records.find(r=>String(r.id)===String(id)&&real(r));if(record){ssState.term=Number(record.semester)||1;resetContext();showEditor({unit:record.unit,lesson:record.lesson,record},'all',record)}}};
window.afaqLessonMatrixTest={matrixRows,columns,ready};
})();