/* V183 — private lesson media archive; reference dates never imply recording or delivery. */
(function(){
'use strict';
if(typeof auth==='undefined'||typeof staffPanel!=='function')return;
const API='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-lesson-media-v183';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>new Intl.NumberFormat('ar-OM').format(x);
const dateLabel=x=>x?new Intl.DateTimeFormat('ar-OM',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Muscat'}).format(new Date(x+'T12:00:00Z')):'لم يحدد التاريخ';
const source={unknown:'لم يحدد مصدر التاريخ',noor_schedule:'موعد حصة مجدولة في نور',noor_entry:'تاريخ إدخال الدرس في نور',afaq_record:'تاريخ حفظ التحضير في آفاق',afaq_teach_day:'اليوم المدون في تحضير آفاق',teacher_confirmed:'تاريخ تنفيذ وثقه المعلم',media_metadata:'تاريخ موثق في الملف الأصلي'};
const cls={'':'شعبة غير محددة',all:'الشعب الثلاث','6/4':'السادس / ٤','6/5':'السادس / ٥','6/6':'السادس / ٦'};
const role=()=>auth.user?.role;
const manager=()=>!!auth.token&&['teacher','supervisor'].includes(role());
const director=()=>!!auth.token&&role()==='director'&&auth.user?.username==='director';
const access=()=>manager()||director();
const preview=()=>!!window.AFAQ_ROLE_PREVIEW;
const msg=e=>({forbidden:'انتهت الصلاحية أو لا يسمح الحساب بهذا الإجراء .',invalid_lesson:'تحقق من عنوان الدرس والتاريخ ومصدره .',invalid_file:'اختر صورة أو فيديو أو PDF صحيحًا لا يتجاوز ١٠ ميغابايت .',file_too_large:'الملف يتجاوز الحد المسموح .',not_found:'الشاهد غير متاح .'}[e.message]||'تعذرت العملية . تحقق من الاتصال ثم أعد المحاولة .');
let dlg=null,session='',data=null,editing=null,loading=false,jumped=false;
function card(){
 if(!access())return '';
 return '<section id="afaq183-lesson-media" class="lm183-entry" dir="rtl"><div><h3>'+(director()?'شواهد الدروس المصورة المصرح بها':'أدلة توثيق الدروس — الصور والفيديوهات')+'</h3><p>'+(director()?'اطلاع على الشواهد المرتبطة بعنوان الدرس وتاريخه وفق الإذن الممنوح .':'ملفات خاصة مرتبة حسب الدرس والتاريخ المرجعي من نور وآفاق ، جاهزة لإرفاق شواهد التنفيذ .')+'</p></div><button type="button" data-lm183-open>'+(director()?'عرض الشواهد المصرح بها':'فتح مركز توثيق الدروس ورفع الملفات')+'</button></section>';
}
function still(){return !!dlg?.open&&access()&&auth.token===session}
async function call(action,payload={}){
 if(!still()||preview())throw Error('forbidden');
 const token=auth.token,instance=dlg,headers={'Authorization':'Bearer '+token};let body;
 if(payload instanceof FormData){payload.set('action',action);body=payload}
 else{headers['Content-Type']='application/json';body=JSON.stringify({action,...payload})}
 const r=await fetch(API,{method:'POST',headers,body,cache:'no-store'}),x=await r.json();
 if(!still()||auth.token!==token||dlg!==instance)throw Error('forbidden');
 if(!r.ok||!x.ok)throw Error(x.error||'unavailable');return x;
}
function close(){const d=dlg;dlg=null;session='';data=null;editing=null;loading=false;if(d){if(d.open)d.close();d.remove()}}
function say(text){if(dlg){dlg.querySelector('[data-lm183-status]').textContent=text}}
function form(){
 if(!manager())return '';
 const list=data?.lessons||[];
 return '<details class="lm183-form-panel" open><summary>إضافة شاهد مصور أو تحديث بياناته</summary><form data-lm183-form><div class="lm183-grid"><label>الدرس<select name="lesson_key" required><option value="">اختر الدرس من الفهرس</option>'+list.map(x=>'<option value="'+esc(x.key)+'">'+esc((x.code?x.code+' — ':'')+x.title)+'</option>').join('')+'<option value="custom">درس آخر — إضافة عنوان يدويًا</option></select></label><label>الشعبة<select name="class_name">'+Object.entries(cls).map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('')+'</select></label></div><div data-lm183-custom hidden class="lm183-grid"><label>عنوان الدرس<input name="custom_title" maxlength="140" disabled></label><label>الوحدة<input name="custom_unit" maxlength="140" disabled></label><label>الفصل<select name="semester" disabled><option value="1">الأول</option><option value="2">الثاني</option></select></label></div><label>عنوان الشاهد (اختياري)<input name="caption" maxlength="120" placeholder="مثال : نشاط تطبيق الدرس"></label><label>تاريخ الدرس المرتبط<select name="date_choice" data-lm183-date><option value="unknown">لم يحدد التاريخ</option></select></label><div data-lm183-manual hidden class="lm183-grid"><label>التاريخ<input type="date" name="manual_date" min="2026-08-01" max="2027-08-31" disabled></label><label>مصدر التاريخ<select name="manual_basis" disabled><option value="noor_entry">تاريخ إدخال الدرس في نور</option><option value="teacher_confirmed">تاريخ تنفيذ موثق لدى المعلم</option><option value="media_metadata">بيانات الملف الأصلي</option></select></label><label>المرجع الذي يثبت التاريخ<input name="reference" placeholder="اسم السجل أو مصدر التاريخ" maxlength="180" disabled></label></div><p class="lm183-note" data-lm183-lesson-note>اختر الدرس لعرض التواريخ المتاحة من الأرشيف والسجلات الأصلية . تاريخ الدرس المرتبط ليس بالضرورة تاريخ التصوير أو التنفيذ .</p><div data-lm183-upload><label>اختر الصور أو الفيديوهات أو ملفات PDF (يمكن اختيار عدة ملفات)<input name="files" type="file" multiple required accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,application/pdf"></label><p class="lm183-note">الحد الحالي ١٠ ميغابايت لكل ملف . احفظ الشواهد المصرح بها دون بيانات شخصية غير لازمة . تحفظ الملفات بشكل خاص ولا تظهر للمدير دون إذن مستقل .</p></div><div class="lm183-actions"><button type="submit" data-lm183-save>رفع الملفات وربطها بالدرس</button><button type="button" class="lm183-alt" data-lm183-cancel-edit hidden>إلغاء التعديل</button></div></form></details>';
}
function dateOptions(f,preferred=null){
 const custom=f.elements.lesson_key.value==='custom',lesson=(data?.lessons||[]).find(x=>x.key===f.elements.lesson_key.value);
 const block=f.querySelector('[data-lm183-custom]');block.hidden=!custom;
 for(const el of block.querySelectorAll('input,select'))el.disabled=!custom;f.elements.custom_title.required=custom;
 const dates=lesson?.dates||[],sel=f.elements.date_choice;
 sel.innerHTML='<option value="unknown">لم يحدد التاريخ</option>'+dates.map(d=>'<option value="'+esc(d.basis+'|'+d.date)+'">'+esc(dateLabel(d.date)+' — '+source[d.basis])+'</option>').join('')+'<option value="manual">تاريخ آخر من مرجع موثق</option>';
 const scheduled=dates.filter(d=>d.basis==='noor_schedule'),candidate=scheduled.length===1?scheduled[0]:!scheduled.length&&dates.length===1?dates[0]:null;
 if(preferred&&dates.some(d=>d.basis===preferred.basis&&d.date===preferred.date))sel.value=preferred.basis+'|'+preferred.date;
 else if(preferred?.date&&['noor_entry','teacher_confirmed','media_metadata'].includes(preferred.basis)){sel.value='manual';f.elements.manual_date.value=preferred.date;f.elements.manual_basis.value=preferred.basis;f.elements.reference.value=preferred.reference||''}
 else if(!preferred&&candidate)sel.value=candidate.basis+'|'+candidate.date;
 else sel.value='unknown';
 manual(f);
 f.querySelector('[data-lm183-lesson-note]').textContent=lesson?(lesson.unit?'الوحدة : '+lesson.unit+' . ':'')+(dates.length?'التواريخ المعروضة مؤرخة في مرجعها المبين . ':'لا يتضمن الفهرس تاريخًا مثبتًا لهذا الدرس سوى ما قد يضاف من سجل أصلي . ')+'تاريخ الدرس المرتبط لا يثبت تاريخ التصوير أو التنفيذ بذاته .':'اختر الدرس أو أضف عنوانًا يدويًا .';
}
function manual(f){
 const on=f.elements.date_choice.value==='manual',wrap=f.querySelector('[data-lm183-manual]');wrap.hidden=!on;
 for(const el of wrap.querySelectorAll('input,select')){el.disabled=!on;el.required=on}
}
function meta(f){
 const v=Object.fromEntries(new FormData(f)),choice=f.elements.date_choice.value;
 const out={lesson_key:v.lesson_key,class_name:v.class_name,caption:v.caption,custom_title:v.custom_title||'',custom_unit:v.custom_unit||'',semester:v.semester||'1',basis:'unknown',date:'',reference:''};
 if(choice==='manual'){out.basis=v.manual_basis;out.date=v.manual_date;out.reference=v.reference}
 else if(choice!=='unknown'){[out.basis,out.date]=choice.split('|')}
 return out;
}
function typeName(m){return m.startsWith('video/')?'فيديو':m.startsWith('image/')?'صورة':'PDF'}
function kind(m){return m.startsWith('video/')?'video':m.startsWith('image/')?'image':'pdf'}
function list(){
 const host=dlg?.querySelector('[data-lm183-list]');if(!host)return;
 const needle=(dlg.querySelector('[data-lm183-search]')?.value||'').trim(),filter=dlg.querySelector('[data-lm183-filter]')?.value||'all';
 const items=(data?.items||[]).filter(x=>(filter==='all'||kind(x.mime_type)===filter)&&(!needle||[x.lesson_media.title,x.lesson_media.unit,x.title,x.lesson_media.date,cls[x.lesson_media.class_name]].join(' ').includes(needle)));
 const groups=new Map();
 for(const item of items.sort((a,b)=>(a.lesson_media.date||'9999').localeCompare(b.lesson_media.date||'9999')||a.created_at.localeCompare(b.created_at))){const m=item.lesson_media;if(!groups.has(m.key))groups.set(m.key,[]);groups.get(m.key).push(item)}
 if(!items.length){host.innerHTML='<p class="lm183-empty">'+(director()?'لا توجد شواهد مصورة مُنح لك إذن الاطلاع عليها حاليًا .':'لا توجد شواهد مرفقة مطابقة حاليًا . يمكنك إضافة أول مجموعة من النموذج أعلاه .')+'</p>';return}
 host.innerHTML='<div class="lm183-actions"><button type="button" class="lm183-alt" data-lm183-expand="1">إظهار جميع الدروس</button><button type="button" class="lm183-alt" data-lm183-expand="0">طي جميع الدروس</button></div>'+Array.from(groups,([key,rows])=>'<details class="lm183-group"><summary><strong>'+esc(rows[0].lesson_media.title)+'</strong><span>'+num(rows.length)+' شاهد</span></summary><div class="lm183-items">'+rows.map(x=>{
  const m=x.lesson_media,p=x.permission;
  return '<article><div class="lm183-item-main"><span class="lm183-type">'+esc(typeName(x.mime_type))+'</span><strong>'+esc(m.caption||typeName(x.mime_type)+' توثيقي')+'</strong><p>'+esc(dateLabel(m.date))+(m.date?' · '+esc(source[m.basis]||'مرجع التاريخ'):'')+' · '+esc(cls[m.class_name]||'شعبة غير محددة')+'</p>'+(m.reference?'<small>'+esc(m.reference)+'</small>':'')+(manager()?'<small class="lm183-perm">'+(p?.active?'إذن المدير مفعّل'+(p.expires_at?' حتى '+new Intl.DateTimeFormat('ar-OM',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Muscat'}).format(new Date(p.expires_at)):' حتى الإلغاء'):'خاص — غير مشارك مع المدير')+'</small>':'')+'</div><div class="lm183-item-controls"><button type="button" data-lm183-view="'+esc(x.id)+'">'+(kind(x.mime_type)==='video'?'مشاهدة الفيديو':'فتح الشاهد')+'</button>'+(manager()?'<button type="button" class="lm183-alt" data-lm183-edit="'+esc(x.id)+'">تعديل الربط والتاريخ</button><div class="lm183-share"><select aria-label="مدة إذن المدير">'+[[1,'ساعة'],[6,'٦ ساعات'],[24,'يوم'],[48,'يومان'],[168,'أسبوع'],[720,'شهر'],[0,'حتى الإلغاء']].map(([v,t])=>'<option value="'+v+'"'+(v===24?' selected':'')+'>'+t+'</option>').join('')+'</select><button type="button" class="lm183-alt" data-lm183-grant="'+esc(x.id)+'">'+(p?.active?'تجديد الإذن':'إذن للمدير')+'</button>'+(p?.active?'<button type="button" class="lm183-alt" data-lm183-revoke="'+esc(x.id)+'">إلغاء الإذن</button>':'')+'</div>':'')+'</div></article>';
 }).join('')+'</div></details>').join('');
}
function paint(){
 if(!still())return;
 const root=dlg.querySelector('[data-lm183-body]');
 root.innerHTML='<div class="lm183-guide">'+(manager()?'<strong>فهرس الدروس مرتبط بأرشيف نور وبسجل تحضير آفاق .</strong><p>يعتمد تاريخ الدرس على المرجع المحدد في القائمة . لا يُنسب تاريخ الحصة إلى تصوير أو تنفيذ غير مثبت .</p>':'<strong>الشواهد التي منح المعلم أو المشرف إذن الاطلاع عليها فقط .</strong>')+'</div>'+form()+'<div class="lm183-tools"><h3>أرشيف الشواهد حسب الدرس والتاريخ</h3><button type="button" class="lm183-alt" data-lm183-refresh>تحديث</button><label><input type="search" data-lm183-search placeholder="ابحث باسم الدرس أو التاريخ"></label><label><select data-lm183-filter aria-label="نوع الشاهد"><option value="all">جميع الملفات</option><option value="video">الفيديوهات</option><option value="image">الصور</option><option value="pdf">PDF</option></select></label></div><div data-lm183-list></div>';list();
}
async function load(message=''){
 if(loading||!still())return;const instance=dlg;loading=true;say('جارٍ تحديث فهرس الدروس والشواهد …');
 try{const result=await call('list');if(dlg!==instance)return;data=result;editing=null;paint();say(message)}
 catch(e){if(dlg===instance){say(msg(e));if(!data)dlg.querySelector('[data-lm183-body]').innerHTML='<button type="button" data-lm183-refresh>إعادة المحاولة</button>'}}
 finally{if(dlg===instance)loading=false}
}
function edit(id){
 const item=data?.items.find(x=>x.id===id),f=dlg.querySelector('[data-lm183-form]');if(!item||!f)return;
 const m=item.lesson_media;
 editing=id;f.closest('details').open=true;
 f.elements.lesson_key.value=(data.lessons||[]).some(l=>l.key===m.key)?m.key:'custom';
 f.elements.custom_title.value=m.title;f.elements.custom_unit.value=m.unit;f.elements.semester.value=String(m.semester||1);
 f.elements.class_name.value=m.class_name||'';f.elements.caption.value=m.caption||'';
 dateOptions(f,m);f.querySelector('[data-lm183-upload]').hidden=true;f.elements.files.required=false;f.elements.files.disabled=true;
 f.querySelector('[data-lm183-save]').textContent='حفظ تعديل الربط والتاريخ';f.querySelector('[data-lm183-cancel-edit]').hidden=false;
 f.scrollIntoView({block:'start',behavior:'smooth'});
}
async function handle(e){
 const b=e.target.closest('button');if(!b||!still())return;
 if(b.hasAttribute('data-lm183-close')){close();return}
 if(loading)return;
 if(b.hasAttribute('data-lm183-refresh')){await load();return}
 if(b.hasAttribute('data-lm183-expand')){dlg.querySelectorAll('.lm183-group').forEach(d=>d.open=b.dataset.lm183Expand==='1');return}
 if(b.hasAttribute('data-lm183-cancel-edit')){editing=null;paint();return}
 if(b.hasAttribute('data-lm183-edit')&&manager()){edit(b.dataset.lm183Edit);return}
 if(b.hasAttribute('data-lm183-view')){
  const w=window.open('','_blank');if(!w){say('اسمح بفتح نافذة جديدة لمشاهدة الشاهد .');return}w.opener=null;w.document.body.textContent='جارٍ التحقق من الإذن …';
  try{const x=await call('open',{id:b.dataset.lm183View}),u=new URL(x.url);if(u.origin!=='https://xcwuwflggiwkehzquugz.supabase.co'||!u.pathname.startsWith('/storage/v1/object/sign/afaq-director-materials/'))throw Error('invalid_link');w.location.replace(u.href)}
  catch(err){w.close();say(msg(err))}return
 }
 if(manager()&&(b.hasAttribute('data-lm183-grant')||b.hasAttribute('data-lm183-revoke'))){
  const enabled=b.hasAttribute('data-lm183-grant'),hours=Number(b.closest('.lm183-share')?.querySelector('select')?.value||0);
  if(enabled&&!confirm('منح مدير المدرسة إذن الاطلاع الخاص على هذا الشاهد '+(hours===0?'حتى الإلغاء':'لمدة '+hours+' ساعة')+' ؟ تحقق من أن الملف مصرح بمشاركته .'))return;
  b.disabled=true;
  try{await call('grant',{id:enabled?b.dataset.lm183Grant:b.dataset.lm183Revoke,enabled,hours});await load(enabled?'تم منح إذن الاطلاع .':'تم إلغاء الإذن .')}
  catch(err){say(msg(err));b.disabled=false}
 }
}
async function submit(e){
 const f=e.target;if(!f.matches('[data-lm183-form]'))return;e.preventDefault();if(!manager()||!still()||loading)return;
 const values=meta(f),button=f.querySelector('[data-lm183-save]');if(!values.lesson_key)return;
 const files=Array.from(f.elements.files.files||[]);
 if(!editing&&(!files.length||files.some(x=>x.size>10485760||!x.size))){say('اختر ملفات صحيحة ، لا يتجاوز أي منها ١٠ ميغابايت .');return}
 button.disabled=true;loading=true;let done=0;
 try{
  if(editing){await call('update',{id:editing,...values});loading=false;await load('تم حفظ تعديل بيانات الشاهد .');return}
  for(const file of files){say('جارٍ رفع الشاهد '+num(done+1)+' من '+num(files.length)+' …');const body=new FormData();for(const [k,v] of Object.entries(values))body.set(k,v??'');body.set('file',file);await call('upload',body);done++}
  loading=false;await load('تم حفظ '+num(done)+' شاهدًا في الأرشيف الخاص .');
 }catch(err){loading=false;if(still()){if(done){await load('حُفظ '+num(done)+' من '+num(files.length)+' ملفات . '+msg(err)+' أرفق الملفات الباقية فقط .')}else{say(msg(err));button.disabled=false}}}
 finally{loading=false}
}
function open(){
 if(!access()||dlg?.open)return;
 close();session=auth.token;const d=document.createElement('dialog');d.className='lm183-dialog';d.dir='rtl';d.innerHTML='<header><div><h2>أرشيف توثيق الدروس المصورة</h2><p>الرياضيات • الصف السادس • العام الدراسي ٢٠٢٦ / ٢٠٢٧</p></div><button type="button" data-lm183-close>إغلاق ×</button></header><p class="lm183-status" data-lm183-status role="status" aria-live="polite"></p><main data-lm183-body></main>';dlg=d;document.body.append(d);d.addEventListener('click',handle);d.addEventListener('submit',submit);
 d.addEventListener('change',e=>{const el=e.target;if(el.name==='lesson_key')dateOptions(el.form);else if(el.name==='date_choice')manual(el.form);else if(el.matches('[data-lm183-filter]'))list()});
 d.addEventListener('input',e=>{if(e.target.matches('[data-lm183-search]'))list()});
 d.addEventListener('cancel',e=>{e.preventDefault();close()});d.addEventListener('close',()=>{if(dlg===d)close()});d.showModal();
 if(preview()){d.querySelector('[data-lm183-body]').innerHTML='<p class="lm183-empty">معاينة شكل المركز فقط . الملفات الخاصة والرفع الفعلي من الحساب الأصلي المصرح به .</p>';return}
 void load();
}
window.AfaqLessonMedia183=Object.freeze({card});
const priorPanel=staffPanel;
staffPanel=function(...args){const html=priorPanel.apply(this,args);return access()&&auth.section==='overview'&&typeof html==='string'&&!html.includes('id="afaq183-lesson-media"')?card()+html:html};
const priorRender=render;
render=function(...args){if(dlg&&!still())close();const result=priorRender.apply(this,args);if(!jumped&&access()&&state.page==='dashboard'&&auth.section==='overview'&&new URLSearchParams(location.search).get('lesson_media')==='1'&&document.querySelector('#afaq183-lesson-media')){jumped=true;setTimeout(()=>{if(access()&&state.page==='dashboard')open()},0)}return result};
document.addEventListener('click',e=>{if(e.target.closest?.('[data-lm183-open]')&&access())open()});
if(typeof state!=='undefined'&&state.page==='dashboard'&&access()&&auth.section==='overview')render();
})();
