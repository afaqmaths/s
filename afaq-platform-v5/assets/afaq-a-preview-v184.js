/* V184 — private draft participation estimate, independent of academic grades and certificates. */
(function(){
'use strict';
if(typeof auth==='undefined'||typeof ofCall!=='function')return;
const api='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-a-preview-v184';
const can=()=>!!auth.token&&['supervisor','teacher'].includes(auth.user?.role)&&!window.AFAQ_ROLE_PREVIEW;
const safe=ofSafe,num=v=>v==null?'—':ofNumber(v);
let dlg=null,token='',rows=[],seq=0,filter='all',query='',editing=null;
const allowed=()=>can()&&auth.token===token&&dlg?.open&&state.page==='dashboard'&&auth.section==='official_register';
function close(){seq++;rows=[];editing=null;token='';if(dlg){dlg.close();dlg.remove();dlg=null}}
async function call(action,params={}){
 if(!allowed())throw Error('forbidden');const t=token;
 const res=await fetch(api,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({action,term:1,...params})});
 const data=await res.json();if(!allowed()||token!==t)throw Error('forbidden');if(!res.ok||!data.ok)throw Error(data.error||'unavailable');return data;
}
const source={teacher_supplied:'قيمة حددها المعلم',recorded:'مرصود سابقًا',estimated:'محسوب',manual_review:'معدّل في المسودة'};
const minusSource={manual:'راجعها المعلم',recorded:'مرصود',review:'بانتظار المراجعة',suggested:'اقتراح خصم غير معتمد',none:'لا خصم مفترض'};
const error=e=>({note_required:'اختر ملاحظة محفوظة وأكّد مراجعتها قبل تسجيل خصم في المسودة .',invalid_points:'أدخل قيمة زوجية بين ٠ و١٠٠ ، أو اتركها فارغة .',forbidden:'لا توجد صلاحية للوصول إلى المعاينة .',unauthorized:'أعد تسجيل الدخول .'}[e?.message]||'تعذّر إتمام الطلب ؛ تحقّق من الاتصال وأعد المحاولة .');
function draw(){
 if(!allowed())return;
 let sorted=rows.slice().sort((a,b)=>(b.positive??-1)-(a.positive??-1)||a.class_name.localeCompare(b.class_name,'ar')||a.serial_no-b.serial_no);
 const rankings=new Map();let previous=null,rank=0;sorted.forEach((r,i)=>{if(r.positive==null)return;if(r.positive!==previous){rank=i+1;previous=r.positive}rankings.set(r.student_id,rank)});
 const visible=sorted.filter(r=>(filter==='all'||filter==='review'&&r.review||filter===r.class_name)&&(!query||r.name.includes(query)||String(r.serial_no)===query));
 const stats=dlg.querySelector('[data-apstats]'),body=dlg.querySelector('[data-aprows]');
 stats.innerHTML='<span><b>'+num(rows.length)+'</b> الطلاب</span><span><b>'+num(rows.filter(r=>r.recorded_first!==null&&r.recorded_second!==null).length)+'</b> موجب مرصود سابقًا</span><span><b>'+num(rows.filter(r=>r.source==='estimated'&&r.positive!==null).length)+'</b> تقدير محسوب</span><span><b>'+num(rows.filter(r=>r.review).length)+'</b> يحتاج مراجعة السالب</span>';
 body.innerHTML=visible.length?'<table><thead><tr><th>ترتيب الموجب<br>في المعاينة</th><th>اسم الطالب / الشعبة</th><th>التحصيل<br>/ ١٠٠</th><th>الشفوي<br>/ ١٠</th><th>الواجب<br>/ ١٠</th><th>الموجب الأصلي<br>/ ١٠٠</th><th>A+١<br>/ ٥٠</th><th>A+٢<br>/ ٥٠</th><th>إجمالي الموجب<br>/ ١٠٠</th><th>مصدر الموجب</th><th>A−<br>/ ١٠٠</th><th>حالة السالب</th><th>الصافي<br>/ ١٠٠</th><th>مراجعة</th></tr></thead><tbody>'+visible.map(r=>'<tr><td>'+num(rankings.get(r.student_id))+'</td><th scope="row">'+safe(r.name)+'<small>'+safe(r.class_name)+'</small></th><td>'+num(r.total)+'</td><td>'+num(r.oral)+'</td><td>'+num(r.homework)+'</td><td>'+num(r.recorded_first===null||r.recorded_second===null?null:r.recorded_first+r.recorded_second)+'</td><td class="ap-plus">'+num(r.first)+'</td><td class="ap-plus">'+num(r.second)+'</td><td class="ap-plus"><strong>'+num(r.positive)+'</strong></td><td>'+safe(source[r.source]||'—')+'</td><td class="ap-minus">'+num(r.minus)+'</td><td>'+safe(minusSource[r.minus_source]||'—')+(r.note_count?' <small>'+num(r.note_count)+' ملاحظة محفوظة</small>':'')+'</td><td class="ap-net">'+num(r.net)+'</td><td><button type="button" data-apedit="'+rows.indexOf(r)+'">مراجعة</button></td></tr>').join('')+'</tbody></table>':'<p>لا توجد نتائج مطابقة للبحث أو التصفية .</p>';
 dlg.querySelector('[data-apstatus]').textContent='المعروض : '+num(visible.length)+' من '+num(rows.length)+' طالبًا .';
}
async function list(){
 const n=++seq;dlg.querySelector('[data-apstatus]').textContent='جارٍ جلب السجل المحمي …';
 try{const x=await call('list');if(!allowed()||seq!==n)return;rows=x.rows||[];draw()}catch(e){if(allowed()&&seq===n)dlg.querySelector('[data-apstatus]').textContent=error(e)}
}
async function edit(i){
 if(!allowed()||!rows[i])return;const r=rows[i],n=++seq;editing=r;
 const area=dlg.querySelector('[data-apform]');area.hidden=false;area.innerHTML='<p>جارٍ جلب الملاحظات المحفوظة …</p>';
 area.scrollIntoView({block:'nearest'});
 try{
 const x=await call('notes',{student_id:r.student_id});if(!allowed()||seq!==n||editing!==r)return;
 const notes=x.notes||[];
 area.innerHTML='<form><h3>مراجعة مسودة : '+safe(r.name)+'</h3><p>'+safe(r.class_name)+' — الموجب المحسوب '+num(r.computed)+' / ١٠٠ . التغيير خاص بهذه المسودة ولا ينتقل إلى السجل الدراسي .</p><div class="ap-inputs"><label>موجب إجمالي زوجي / ١٠٠<input type="number" name="positive" min="0" max="100" step="2" placeholder="اترك فارغًا للمرصود أو المحسوب" value="'+safe(r.positive_override??'')+'"></label><label>سالب زوجي / ١٠٠<input type="number" name="negative" min="0" max="100" step="2" placeholder="اترك فارغًا إن لم تراجع" value="'+safe(r.negative_override??r.proposed_minus??'')+'"></label><label>الملاحظة المرتبطة بالخصم<select name="note"><option value="">اختر ملاحظة موثقة</option>'+(x.remarks_eligible?'<option value="remarks"'+(r.remarks_reference||r.proposed_minus!==null?' selected':'')+'>عبارة سلوكية من التقرير الوصفي الأصلي</option>':'')+notes.map(n=>'<option value="'+safe(n.id)+'"'+(n.id===r.note_id?' selected':'')+'>'+safe(n.date)+' — '+safe((n.description||'').slice(0,180))+'</option>').join('')+'</select></label></div><details'+(notes.length?' open':'')+'><summary>الملاحظات الوصفية الأصلية ('+num(notes.length)+')</summary>'+(notes.length?'<ol>'+notes.map(n=>'<li><strong>'+safe(n.date)+' — '+(n.category==='behavior'?'سلوكية':'يومية')+' :</strong> '+safe(n.description||'')+'</li>').join('')+'</ol>':'<p>لا توجد ملاحظة يومية أو سلوكية نشطة في فترة المعاينة ؛ يمكن مراجعة التقرير الوصفي الأصلي أدناه إن كان متاحًا .</p>')+(x.remarks?'<p><strong>ملاحظات السجل :</strong> '+safe(x.remarks)+'</p>':'')+'</details><label class="ap-check"><input type="checkbox" name="confirmed"> راجعت المصدر السلوكي المختار وأقررت قيمة الخصم التقديري بنفسي (إذا كان الخصم أكبر من صفر) .</label><div class="ap-actions"><button type="submit" class="ap-primary">حفظ في المسودة فقط</button><button type="button" data-apcancel>إلغاء</button><strong data-apmsg role="status"></strong></div></form>';
 area.querySelector('form').addEventListener('submit',async e=>{
  e.preventDefault();if(!allowed()||editing!==r)return;const form=e.currentTarget,read=k=>form.elements[k].value.trim()===''?null:Number(form.elements[k].value),msg=form.querySelector('[data-apmsg]'),save=form.querySelector('[type=submit]');save.disabled=true;
  try{await call('save',{student_id:r.student_id,positive_override:read('positive'),negative_override:read('negative'),note_id:form.elements.note.value,confirmed:form.elements.confirmed.checked});if(!allowed()||editing!==r)return;editing=null;area.hidden=true;area.innerHTML='';await list()}catch(err){if(allowed()&&editing===r)msg.textContent=error(err)}finally{save.disabled=false}
 });
 }catch(e){if(allowed()&&seq===n)area.innerHTML='<p>'+safe(error(e))+'</p><button data-apcancel>إغلاق المراجعة</button>'}
}
function open(){
 if(!can()||state.page!=='dashboard'||auth.section!=='official_register')return;
 if(ofState.loading||ofState.savingAll||ofChangedStudents().length){alert('احفظ تعديلات السجل الفعلي قبل فتح المعاينة .');return}
 close();token=auth.token;filter='all';query='';
 dlg=document.createElement('dialog');dlg.id='ap184-dialog';dlg.dir='rtl';
 dlg.innerHTML='<header><div><strong>معاينة نقاط A موجب وسالب</strong><small>الفصل الدراسي الأول ٢٠٢٦ / ٢٠٢٧ — مسودة خاصة للمعلم والمشرف الرئيسي</small></div><button type="button" data-apclose>إغلاق</button></header><main><p class="ap-warning"><b>معاينة تقديرية غير معتمدة :</b> لا تُستعمل لإعلان النتائج أو إصدار الشهادات أو تعديل درجات الطلاب الفعلية . الموجب غير المرصود = ٥٠٪ من التحصيل + ٢٥٪ من الشفوي + ٢٥٪ من الواجب ، مقرّب إلى عدد زوجي وبحد أقصى ٩٢ للقيم الآلية . القيم التي حددها المعلم والمرصودة سابقًا مميزة بمصدرها . السالب لا يُستنتج من التحصيل ؛ يُقترح خصم زوجي بسيط قدره نقطتان فقط عند وجود عبارة صريحة عن كثرة الحديث في التقرير الوصفي . هذا الاقتراح غير معتمد ويحتاج مراجعة المعلم . الصفر هنا يعني عدم افتراض خصم ، وليس رصدًا فعليًا للسلوك .</p><section class="ap-stats" data-apstats></section><div class="ap-tools"><label>عرض الشعب<select data-apfilter><option value="all">جميع الشعب الثلاث</option>'+OF_CLASSES.map(c=>'<option value="'+safe(c)+'">'+safe(c)+'</option>').join('')+'<option value="review">يحتاج مراجعة السالب</option></select></label><label>بحث عن طالب<input type="search" data-apsearch placeholder="اسم الطالب أو رقمه"></label><button type="button" data-aprefresh>تحديث من السجل</button></div><p data-apstatus role="status">جارٍ التحميل …</p><section data-apform hidden></section><div class="ap-scroll" data-aprows></div></main>';
 document.body.appendChild(dlg);dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
 dlg.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-apclose'))return close();if(!allowed())return;if(b.hasAttribute('data-apedit'))return void edit(Number(b.dataset.apedit));if(b.hasAttribute('data-aprefresh')){editing=null;const a=dlg.querySelector('[data-apform]');a.hidden=true;a.innerHTML='';return void list()}if(b.hasAttribute('data-apcancel')){seq++;editing=null;const a=dlg.querySelector('[data-apform]');a.hidden=true;a.innerHTML=''}});
 dlg.querySelector('[data-apfilter]').addEventListener('change',e=>{filter=e.target.value;draw()});dlg.querySelector('[data-apsearch]').addEventListener('input',e=>{query=e.target.value.trim();draw()});
 dlg.showModal();void list();
}
window.AfaqParticipationPreview184={open,can};
document.addEventListener('click',e=>{if(e.target.closest('[data-a-preview184]')){e.preventDefault();open()}if(e.target.closest('#portalLogout'))close()});
const prior=render;render=function(){if(dlg&&(!can()||auth.token!==token||state.page!=='dashboard'||auth.section!=='official_register'))close();return prior.apply(this,arguments)};
})();
