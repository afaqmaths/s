/* V165 — evidence attached to canonical professional records, with private PDF storage. */
(function(){
'use strict';
if(typeof auth==='undefined'||typeof ssState==='undefined')return;
const API='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-professional-evidence';
const types={motto:['ميثاق المعلم','motto'],annual_plan:['الخطط السنوية','annual'],term_plan:['الخطط الفصلية','term'],lesson_plan:['تحاضير آفاق','lessons'],egada_goal:['أهداف إجادة','goals'],initiative:['المبادرات','initiatives'],resource:['مصادر التعلم','resources'],exam_resource:['مصادر الاختبارات','exams'],custom_lesson:['الدروس المضافة','lessons']};
const sources={afaq:'آفاق',noor:'نور',other:'مصدر آخر'};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>new Intl.NumberFormat('ar-OM').format(x);
const teacher=()=>auth.token&&auth.user?.role==='teacher';
const director=()=>auth.token&&auth.user?.role==='director'&&auth.user?.username==='director';
let context='',items=null,busy=false,error='',active='',savedRecords=[],generation=0;
function setContext(year,term,records=[]){
 const key=[auth.token,year,term,auth.user?.role].join('|');
 if(key!==context){context=key;items=null;busy=false;error='';active='';generation++}
 savedRecords=records;
}
function current(root){return {academic_year:root.dataset.evYear,term:root.dataset.evTerm}}
async function call(action,root,data={}){
 const token=auth.token;const period=current(root);let body,headers={'Authorization':'Bearer '+token};
 if(data instanceof FormData){for(const [key,val] of Object.entries({action,...period}))data.set(key,val);body=data}
 else{headers['Content-Type']='application/json';body=JSON.stringify({action,...period,...data})}
 const res=await fetch(API,{method:'POST',headers,body,cache:'no-store'});
 const result=await res.json();if(token!==auth.token)throw Error('session_changed');
 if(!res.ok||!result.ok)throw Error(result.error||'evidence_unavailable');return result;
}
const message=e=>({forbidden:'انتهت صلاحية الدخول أو لا توجد صلاحية لهذا الإجراء .',invalid_link:'أدخل رابط HTTPS آمنًا لا يحتوي على بيانات دخول أو رمز جلسة .',invalid_pdf:'اختر ملف PDF صالحًا لا يزيد حجمه على ١٠ ميغابايت .',file_too_large:'حجم الملف أكبر من ١٠ ميغابايت .',record_not_found:'السجل غير متاح أو مؤرشف .',invalid_evidence:'أكمل عنوان الشاهد والمصدر والنوع .'}[e.message]||'تعذر إتمام الطلب ؛ أعد المحاولة بعد التحقق من الاتصال وصلاحية الحساب .');
function attachments(kind,viewOnly=false){
 const list=(items||[]).filter(x=>!kind||x.record_type===kind);
 if(items===null)return '<p class="ev165-muted">'+(busy?'جارٍ تحميل الشواهد …':'اضغط تحديث الشواهد لجلب المرفقات الأصلية .')+'</p>';
 if(!list.length)return '<p class="ev165-muted">'+(viewOnly?'لم يشارك المعلم شواهد لهذه الفترة بعد .':'لا توجد شواهد مرفقة في هذا القسم بعد .')+'</p>';
 return '<div class="ev165-list">'+list.map(x=>'<article><div><strong>'+esc(x.title)+'</strong><p>'+esc(types[x.record_type]?.[0]||'شاهد')+' • '+esc(sources[x.source]||'مصدر آخر')+' • '+(x.kind==='pdf'?'PDF':'رابط خارجي')+(x.semester?' • الفصل '+num(x.semester):'')+'</p></div><div class="ev165-actions"><button type="button" data-ev-open="'+esc(x.id)+'">'+(x.kind==='pdf'?'تنزيل PDF':'فتح الرابط')+'</button>'+(!viewOnly?'<button type="button" data-ev-share="'+esc(x.id)+'" data-ev-value="'+String(!x.shared_with_director)+'">'+(x.shared_with_director?'إيقاف المشاركة':'مشاركة مع المدير')+'</button><button type="button" data-ev-archive="'+esc(x.id)+'">أرشفة الشاهد</button>':'')+'</div></article>').join('')+'</div>';
}
function form(kind){
 const rows=savedRecords.filter(x=>x.record_type===kind);
 if(!rows.length)return '<p class="ev165-muted">احفظ السجل الأصلي أولًا ، ثم ارجع إلى مركز الشواهد لإرفاق المستند .</p>';
 return '<form data-ev-form class="ev165-form"><h4>إرفاق شاهد : '+esc(types[kind][0])+'</h4><label>السجل الأصلي<select name="record_id" required>'+rows.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title||types[kind][0])+(x.semester?' — الفصل '+num(x.semester):'')+'</option>').join('')+'</select></label><label>عنوان الشاهد<input name="title" required maxlength="240" placeholder="مثال : الخطة السنوية المعتمدة"></label><div class="ev165-fields"><label>مصدر الشاهد<select name="source"><option value="afaq">آفاق</option><option value="noor">نور</option><option value="other">مصدر آخر</option></select></label><label>نوع الشاهد<select name="kind" data-ev-kind><option value="pdf">ملف PDF</option><option value="link">رابط HTTPS</option></select></label></div><label data-ev-file>رفع مستند PDF (حتى 10 MB)<input name="pdf" type="file" accept="application/pdf,.pdf" required></label><label data-ev-link hidden>الرابط المباشر<input name="url" type="url" placeholder="https://..." disabled></label><label class="ev165-check"><input type="checkbox" name="share" value="true"> السماح لمدير المدرسة بالاطلاع على هذا الشاهد من حسابه</label><p>أرفق أعمالك المهنية المصرح بمشاركتها فقط ، دون بيانات الطلاب الشخصية أو أرقام الدخول . الروابط المحمية قد تتطلب صلاحية مستقلة ؛ عند الحاجة ارفع نسخة PDF مصرحًا بمشاركتها .</p><button class="ev165-primary" type="submit">حفظ الشاهد وربطه بالسجل</button></form>';
}
function teacherContent(loaded=true){
 const rows=Object.entries(types).map(([kind,[title,tab]])=>{
  const count=savedRecords.filter(r=>r.record_type===kind).length;
  const evidenceCount=items===null?null:items.filter(x=>x.record_type===kind).length;
  const ev=items===null?'—':evidenceCount?num(evidenceCount):'بانتظار الإرفاق';
  return '<tr><th scope="row">'+esc(title)+'</th><td>'+(!loaded?'—':count?num(count):'<span class="ev165-zero">قيد التوثيق</span>')+'</td><td>'+ev+'</td><td><div class="ev165-actions"><button type="button" data-pf-action="work" data-pf-target="'+tab+'">'+(kind==='custom_lesson'?'فتح فهرس الدروس':'إضافة سجل أصلي')+'</button><button type="button" data-ev-select="'+kind+'"'+(!count?' disabled':'')+'>'+((active===kind)?'طي الشواهد':'إرفاق / عرض الشواهد')+'</button></div></td></tr>';
 }).join('');
 return '<div class="ev165-table"><table><thead><tr><th>المؤشر المهني</th><th>السجلات الأصلية</th><th>الشواهد المرفقة</th><th>إجراءات التوثيق</th></tr></thead><tbody>'+rows+'</tbody></table></div><div data-ev-detail>'+ (active?form(active)+attachments(active):'')+'</div>';
}
function markup(rows,loaded,term){
 if(!teacher())return '';
 const year=ssState.year,records=rows.filter(r=>term==='all'||!r.semester||String(r.semester)===term);
 setContext(year,term,records);
 return '<section class="ev165" dir="rtl" data-ev-year="'+esc(year)+'" data-ev-term="'+esc(term)+'" data-ev-loaded="'+String(loaded)+'"><header><div><h3>مركز استكمال المؤشرات والشواهد</h3><p>أضف سجل العمل مرة واحدة ، ثم اربط به أي عدد من المستندات والروابط ؛ لا يُحتسب الشاهد كسجل عمل إضافي .</p></div><button type="button" data-ev-refresh>تحديث الشواهد</button></header><p data-ev-message role="status">'+esc(error)+'</p><div data-ev-content>'+teacherContent(loaded)+'</div></section>';
}
function directorMarkup(term){
 if(!director())return '';
 setContext('2026/2027',term);
 return '<section class="ev165" dir="rtl" data-ev-director data-ev-year="2026/2027" data-ev-term="'+esc(term)+'"><header><div><h3>الشواهد المهنية المشتركة مع مدير المدرسة</h3><p>ملفات وروابط اختار المعلم مشاركتها معك ؛ اطلاع فقط من حسابك المستقل .</p></div><button type="button" data-ev-refresh>تحديث الشواهد</button></header><p data-ev-message role="status">'+esc(error)+'</p><div data-ev-content>'+attachments(null,true)+'</div></section>';
}
function paint(root){
 if(!root.isConnected)return;
 root.querySelector('[data-ev-message]').textContent=error||(busy?'جارٍ تحديث الشواهد …':'');
 root.querySelector('[data-ev-content]').innerHTML=root.hasAttribute('data-ev-director')?attachments(null,true):teacherContent(root.dataset.evLoaded==='true');
 root.querySelector('[data-ev-refresh]').disabled=busy;
}
async function refresh(root){
 if(busy)return;
 const my=generation;busy=true;error='';root.querySelector('[data-ev-message]').textContent='جارٍ تحديث الشواهد …';root.querySelector('[data-ev-refresh]').disabled=true;
 try{const res=await call('list',root);if(my!==generation)return;items=res.items||[]}
 catch(e){if(my===generation){error=message(e);items=null}}
 finally{if(my===generation){busy=false;paint(root)}}
}
function reportCounts(year,term){
 if(context!==[auth.token,year,term,auth.user?.role].join('|')||items===null||busy)return null;
 return Object.fromEntries(Object.keys(types).map(k=>[k,items.filter(x=>x.record_type===k).length]));
}
document.addEventListener('click',async e=>{
 const b=e.target.closest?.('[data-ev-refresh],[data-ev-select],[data-ev-open],[data-ev-share],[data-ev-archive]'),root=b?.closest('.ev165');
 if(!root||!(teacher()||director())||busy)return;
 if(b.hasAttribute('data-ev-refresh')){void refresh(root);return}
 if(b.hasAttribute('data-ev-select')&&teacher()){active=active===b.dataset.evSelect?'':b.dataset.evSelect;paint(root);if(active){root.querySelector('[data-ev-detail]')?.scrollIntoView({block:'nearest',behavior:'smooth'});if(items===null)void refresh(root)}return}
 if(b.hasAttribute('data-ev-open')){
  const w=window.open('','_blank');if(!w){alert('اسمح بفتح نافذة جديدة .');return}w.opener=null;w.document.title='فتح الشاهد المهني';w.document.body.textContent='جارٍ التحقق من صلاحية الاطلاع …';
  try{const r=await call('open',root,{id:b.dataset.evOpen});if(new URL(r.url).protocol!=='https:')throw Error('invalid_link');w.location.replace(r.url)}
  catch(err){w.close();alert(message(err))}return;
 }
 if(!teacher())return;
 const isArchive=b.hasAttribute('data-ev-archive');
 if(isArchive&&!confirm('أرشفة الشاهد وإيقاف مشاركته ؟ لن يتغير السجل الأصلي .'))return;
 if(!isArchive&&b.dataset.evValue==='true'&&!confirm('هل هذا الشاهد مصرح بمشاركته مع مدير المدرسة ولا يتضمن بيانات شخصية أو أسرار دخول ؟'))return;
 b.disabled=true;
 try{await call(isArchive?'archive':'share',root,isArchive?{id:b.dataset.evArchive}:{id:b.dataset.evShare,shared:b.dataset.evValue==='true'});await refresh(root)}
 catch(err){alert(message(err));b.disabled=false}
});
document.addEventListener('change',e=>{
 const el=e.target;if(!el.matches?.('[data-ev-kind]'))return;
 const f=el.closest('form'),isPdf=el.value==='pdf',pdf=f.querySelector('[name=pdf]'),link=f.querySelector('[name=url]');
 f.querySelector('[data-ev-file]').hidden=!isPdf;f.querySelector('[data-ev-link]').hidden=isPdf;
 pdf.disabled=!isPdf;pdf.required=isPdf;link.disabled=isPdf;link.required=!isPdf;
});
document.addEventListener('submit',async e=>{
 const f=e.target;if(!f.matches?.('[data-ev-form]'))return;e.preventDefault();
 if(!teacher()||busy)return;
 const root=f.closest('.ev165'),data=new FormData(f),file=data.get('pdf'),btn=f.querySelector('button[type=submit]');
 if(data.get('kind')==='pdf'&&(!file||file.size>10485760||!file.size)){alert('اختر ملف PDF لا يتجاوز ١٠ ميغابايت .');return}
 btn.disabled=true;btn.textContent='جارٍ حفظ الشاهد …';
 try{await call('add',root,data);await refresh(root);if(root.isConnected&&!error)root.querySelector('[data-ev-message]').textContent='تم حفظ الشاهد وربطه بالسجل الأصلي .'}
 catch(err){alert(message(err));btn.disabled=false;btn.textContent='حفظ الشاهد وربطه بالسجل'}
});
window.AfaqEvidence165=Object.freeze({markup,directorMarkup,reportCounts});
})();
