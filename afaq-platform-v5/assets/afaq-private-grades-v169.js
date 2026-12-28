/* V169 — private scanned grade registers and communications; no personal data in static assets. */
(function(){
'use strict';
if(typeof auth==='undefined'||typeof staffPanel!=='function')return;
const ROOT='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/';
const classes=['السادس / ٤','السادس / ٥','السادس / ٦'];
const can=()=>!!auth.token&&(auth.user?.role==='supervisor'||(auth.user?.role==='teacher'&&(!auth.user.username||String(auth.user.username).toUpperCase()==='1MA4')));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>new Intl.NumberFormat('ar-OM',{maximumFractionDigits:2}).format(v);
const prev=staffPanel;
staffPanel=function(...args){
 const html=prev.apply(this,args);
 if(!can()||auth.section!=='overview'||typeof html!=='string'||html.includes('id="afaq169-private"'))return html;
 return '<section id="afaq169-private" class="afaq169-panel" dir="rtl"><div><h2>كشوف الدرجات وأرقام التواصل الخاصة</h2><p>الصف السادس • الفصل الأول • الاطلاع للمشرف الرئيسي والمعلم سعيد البريكي فقط .</p></div><div class="afaq169-classes">'+classes.map((c,i)=>'<button type="button" data-afaq169-class="'+i+'"><strong>'+c+'</strong><span>الكشف الأصلي — صفحتان</span><small>فتح الكشف وسجل التواصل</small></button>').join('')+'</div></section>'+html;
};
let dialog=null,token='',activeClass='',viewGeneration=0,pdfUrl='',list=[];
function close(){
 viewGeneration++;if(pdfUrl){URL.revokeObjectURL(pdfUrl);pdfUrl='';}
 list=[];const d=dialog;dialog=null;token='';activeClass='';
 if(d){if(d.open)d.close();d.remove()}
}
function create(title,content,privateView=false){
 close();const d=document.createElement('dialog');d.dir='rtl';d.className='afaq169-dialog';d.innerHTML='<header><h2>'+esc(title)+'</h2><button type="button" data-afaq169-close>إغلاق</button></header><main>'+content+'</main>';
 dialog=d;if(privateView)token=auth.token;document.body.append(d);d.addEventListener('cancel',e=>{e.preventDefault();close()});d.addEventListener('close',()=>{if(dialog===d)close()});d.showModal();return d;
}
const still=(d,t,g)=>dialog===d&&viewGeneration===g&&can()&&auth.token===t;
async function api(action,cls,id,t){
 const response=await fetch(ROOT+'afaq-private-guardian-records',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},cache:'no-store',body:JSON.stringify({action,class_name:cls,student_id:id})});
 if(!response.ok)throw new Error(response.status===403?'forbidden':'unavailable');
 return action==='scan'?response.blob():response.json();
}
function rows(filter=''){
 const body=dialog?.querySelector('[data-afaq169-rows]');if(!body)return;
 const needle=filter.trim().toLowerCase();
 body.innerHTML=list.filter(s=>!needle||String(s.full_name||s.display_name||'').toLowerCase().includes(needle)||String(s.serial_no)===needle||num(s.serial_no)===needle).map((s,i)=>'<tr><td>'+num(s.serial_no)+'</td><th scope="row">'+esc(s.full_name||s.display_name)+'</th><td><button type="button" data-afaq169-phone="'+esc(s.student_id)+'">إظهار رقم التواصل</button><span class="afaq169-phone" dir="ltr" aria-live="polite"></span></td></tr>').join('')||'<tr><td colspan="3">لا توجد نتائج مطابقة .</td></tr>';
}
async function openClass(i){
 if(!can()||!classes[i])return;
 const cls=classes[i],d=create('الأرشيف الخاص — '+cls,'<p role="status">جارٍ التحقق من الصلاحية وتحميل كشف الشعبة …</p>',true),t=token,g=viewGeneration;
 activeClass=cls;
 try{
  const data=await api('roster',cls,null,t);if(!still(d,t,g))return;
  if(!data.ok)throw Error('unavailable');list=data.students||[];
  d.querySelector('main').innerHTML='<section class="afaq169-doc"><h3>كشف الدرجات الأصلي</h3><p>ورقتان • الرياضيات • ٢٨ ديسمبر ٢٠٢٦</p><button type="button" data-afaq169-pdf>فتح ملف PDF</button><div data-afaq169-pdfview></div></section><section><h3>أرقام التواصل مع أولياء الأمور</h3><p>تظهر الأرقام عند الطلب فقط ، ولا يتم إرسال أي رسالة تلقائيًا .</p><label>البحث بالاسم أو الرقم التسلسلي <input type="search" data-afaq169-search placeholder="ابحث عن طالب"></label><div class="afaq169-scroll"><table><thead><tr><th>م</th><th>اسم الطالب</th><th>رقم التواصل الخاص</th></tr></thead><tbody data-afaq169-rows></tbody></table></div></section>';
  rows();
 }catch(e){if(still(d,t,g))d.querySelector('main').textContent=e.message==='forbidden'?'لا يملك هذا الحساب صلاحية الاطلاع .':'تعذر تحميل السجل الخاص ، حاول مرة أخرى .'}
}
async function reveal(b){
 if(!dialog||!can()||!activeClass)return;
 const d=dialog,t=token,g=viewGeneration,out=b.nextElementSibling;
 if(out.textContent){out.textContent='';b.textContent='إظهار رقم التواصل';return;}
 b.disabled=true;
 try{const r=await api('contact',activeClass,b.dataset.afaq169Phone,t);if(!still(d,t,g)||!b.isConnected)return;if(!r.ok||!r.phone)throw Error('unavailable');out.textContent=r.phone;b.textContent='إخفاء الرقم';}
 catch(e){if(still(d,t,g)&&b.isConnected)out.textContent='تعذّر العرض';}
 finally{if(b.isConnected)b.disabled=false}
}
async function showPdf(b){
 if(!dialog||!can()||!activeClass)return;
 const d=dialog,t=token,g=viewGeneration,box=d.querySelector('[data-afaq169-pdfview]');
 if(pdfUrl){URL.revokeObjectURL(pdfUrl);pdfUrl='';box.replaceChildren();b.textContent='فتح ملف PDF';return;}
 b.disabled=true;box.textContent='جارٍ فتح الكشف …';
 try{const file=await api('scan',activeClass,null,t);if(!still(d,t,g))return;if(file.type!=='application/pdf'||file.size<100)throw Error('unavailable');pdfUrl=URL.createObjectURL(file);
  box.replaceChildren();const iframe=document.createElement('iframe');iframe.src=pdfUrl;iframe.title='كشف الدرجات الخاص';const a=document.createElement('a');a.href=pdfUrl;a.download='كشف_درجات_'+activeClass.replace(/\s*\/\s*/g,'_')+'.pdf';a.textContent='تنزيل نسخة PDF الخاصة';box.append(iframe,a);b.textContent='إغلاق الكشف';
 }catch(e){if(still(d,t,g))box.textContent='تعذّر فتح ملف الكشف ، حاول مجددًا .'}
 finally{if(b.isConnected)b.disabled=false}
}
async function summary(){
 const d=create('إحصاءات نتائج الفصل الأول','<p role="status">جارٍ تحميل المؤشرات من سجل الدرجات الفعلي …</p>'),g=viewGeneration;
 try{
  const r=await fetch(ROOT+'afaq-official-math-2026',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({action:'public_term1_summary'})});const data=await r.json();if(dialog!==d||g!==viewGeneration)return;
  if(!r.ok||!data.ok||!data.released)throw Error('unavailable');
  const levels=[['A','أ — لؤلؤي','90–100','#f8fafc'],['B','ب — أزرق','80–89','#dbeafe'],['C','ج — أخضر','65–79','#dcfce7'],['D','د — ذهبي','50–64','#fef3c7'],['E','هـ — وردي','أقل من 50','#fce7f3']];
  const counts=Object.fromEntries(levels.map(([k])=>[k,data.classes.reduce((s,c)=>s+Number(c.levels[k]||0),0)]));const total=data.classes.reduce((s,c)=>s+c.complete,0);
  d.querySelector('main').innerHTML='<p>الرياضيات — الصف السادس — '+num(total)+' طالبًا مكتملة درجاتهم . متوسطات فعلية من السجل دون عرض أسماء الطلاب .</p><div class="afaq169-scroll"><table><thead><tr><th>الشعبة</th><th>العدد</th><th>متوسط ٤٠</th><th>متوسط ٦٠</th><th>متوسط ١٠٠</th></tr></thead><tbody>'+data.classes.map(c=>'<tr><th>'+esc(c.class_name)+'</th><td>'+num(c.complete)+'</td><td>'+num(c.average_40)+'</td><td>'+num(c.average_60)+'</td><td>'+num(c.average_100)+'</td></tr>').join('')+'</tbody></table></div><h3>التوزيع حسب المجموع من ١٠٠</h3><div class="afaq169-levels">'+levels.map(([k,label,range,color])=>'<div style="background:'+color+'"><strong>'+num(counts[k])+'</strong><span>'+label+'</span><small>'+range+'</small><progress max="'+Math.max(total,1)+'" value="'+counts[k]+'"></progress></div>').join('')+'</div><p><strong>التوصيف التعليمي :</strong> المستويان أ وب للإثراء وتنمية التحدي ؛ ج للتثبيت وتعزيز المهارات ؛ د وهـ للدعم والعلاج وفق نتائج كل طالب .</p><p>الأرقام تعكس الرصد الحالي وليست اعتمادًا إداريًا نهائيًا .</p>';
 }catch(e){if(dialog===d)d.querySelector('main').textContent='الإحصاءات غير متاحة حاليًا .'}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-afaq169-class],[data-afaq169-close],[data-afaq169-phone],[data-afaq169-pdf],[data-afaq169-summary]');if(!b)return;
 if(b.hasAttribute('data-afaq169-close'))close();
 else if(b.hasAttribute('data-afaq169-class'))void openClass(Number(b.dataset.afaq169Class));
 else if(b.hasAttribute('data-afaq169-phone'))void reveal(b);
 else if(b.hasAttribute('data-afaq169-pdf'))void showPdf(b);
 else if(b.hasAttribute('data-afaq169-summary'))void summary();
});
document.addEventListener('input',e=>{if(dialog&&e.target.matches('[data-afaq169-search]'))rows(e.target.value)});
const prevRender=render;render=function(...args){if(token&&(!can()||auth.token!==token||state.page!=='dashboard'||auth.section!=='overview'))close();return prevRender.apply(this,args)};
setInterval(()=>{if(token&&(!can()||auth.token!==token||state.page!=='dashboard'||auth.section!=='overview'))close()},1000);
if(state.page==='dashboard'&&can()&&auth.section==='overview')render();
})();
