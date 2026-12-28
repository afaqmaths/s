/* V117: first-term results announcement; all scores retrieved only after account authentication. */
(function(){
 'use strict';
 const START={60:0,40:0,100:0};
 const STOP=0;
 const LABEL={60:'الأعمال الفصلية',40:'الاختبار النهائي',100:'المجموع الكلي'};
 const NUMBER={60:'٦٠',40:'٤٠',100:'١٠٠'};
 const NOTE='درجات النهائي من ٤٠ والمجموع من ١٠٠ محجوبة حتى اعتماد مدير المدرسة وإذن النشر . أقرب موعد للاعتماد ٣٠ ديسمبر ٢٠٢٦ .';
 const KEY='afaq_results_entry_v117';
 let modal=null, generation=0, modalToken='', modalRole='';
 function esc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 const num=v=>v===null||v===undefined||v===''?'—':new Intl.NumberFormat('ar-OM',{maximumFractionDigits:2}).format(Number(v));
 function flashing(n,now=Date.now()){return now>=START[n]&&now<STOP;}
 function board(){
  return '<section id="afaq117-results" class="afaq117-results" aria-label="نتائج الفصل الدراسي الأول"><h2>إعلان نتائج الفصل الدراسي الأول</h2><div class="afaq117-result-grid">'+[60,40,100].map(n=>'<button type="button" class="afaq117-result" data-afaq117-result="'+n+'"><span class="afaq117-alert" aria-hidden="true">●</span><span>نتائج الطلاب</span><strong>من '+NUMBER[n]+'</strong><small>'+LABEL[n]+'</small>'+(n===60?'<time datetime="2026-12-28">٢٨ ديسمبر ٢٠٢٦</time>':'<time data-v170-release-label>🔒 بانتظار الاعتماد والنشر</time>')+'</button>').join('')+'</div><p class="afaq117-dates">تُعرض الدرجات الفردية بعد تسجيل الدخول بالحساب المصرح له .</p><button type="button" class="afaq169-summary-btn" data-afaq169-summary>الإحصاءات العامة والمستويات المعرفية</button><p class="afaq117-dates">العام الدراسي ٢٠٢٦ / ٢٠٢٧ • أكاديمية آفاق التعليمية الشاملة</p></section>';
 }
 const previousHome=hubHome;
 hubHome=function(...args){
  const html=previousHome.apply(this,args),mount=document.createElement('div');
  mount.innerHTML=html;
  const center=mount.querySelector('.v10-premium-hero .afaq-center-inner');
  const entry=center?.querySelector('[data-route="academy_math"]')||center?.querySelector('[data-route="afaq_directory"]');
  if(!center||!entry||center.querySelector('#afaq117-results'))return html;
  center.closest('.afaq-hero-content')?.classList.add('afaq117-expanded');
  entry.insertAdjacentHTML('afterend',board());
  return mount.innerHTML;
 };
 function current(role){
  if(role==='parent')return hub.parentToken||'';
  if(role==='student')return auth.user?.role==='student'?auth.token||'':'';
  if(role==='staff')return typeof ofRead==='function'&&ofRead()?auth.token||'':'';
  return '';
 }
 function close(){
  generation++;modalToken='';modalRole='';
  if(modal){if(modal.open)modal.close();modal.remove();modal=null;}
 }
 function shell(n,body,role='',token=''){
  close();modalRole=role;modalToken=token;
  modal=document.createElement('dialog');modal.className='afaq117-dialog';modal.dir='rtl';
  modal.innerHTML='<header><div><h2>نتائج الفصل الدراسي الأول — '+LABEL[n]+' (من '+NUMBER[n]+')</h2><small>الرياضيات • العام الدراسي ٢٠٢٦ / ٢٠٢٧</small></div><button type="button" data-afaq117-close>إغلاق</button></header><main>'+body+'</main>';
  document.body.appendChild(modal);modal.addEventListener('cancel',ev=>{ev.preventDefault();close()});modal.showModal();return modal;
 }
 function valid(seq,role,token){return modal?.open&&seq===generation&&current(role)===token;}
 async function request(action,params,token){
  const r=await fetch('https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-official-math-2026',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action,...params})});
  const data=await r.json();if(!r.ok||!data.ok)throw Error(data.error||'تعذر الاتصال');return data;
 }
 const card=(n,value,detail,selected)=>'<article class="afaq117-score'+(selected?' afaq117-selected':'')+'"><span>'+LABEL[n]+'</span><strong>'+num(value)+' / '+NUMBER[n]+'</strong><small>'+esc(detail)+'</small></article>';
 function personal(d,n,role){
  if(!d.allowed)return '<p>لا يوجد تصريح لعرض نتائج هذا الطالب حاليًا .</p>';
  if(n!==60&&d.final_released!==true)return '<p class="afaq117-notice" role="status">'+NOTE+'</p><button type="button" data-afaq117-result="60">عرض نتيجتي من ٦٠</button>';
  const marks=d.marks||{},c=ofCourse(marks),released=d.final_released===true,level=OF_STAGE_COLORS[d.stage?.level]||OF_STAGE_COLORS.none;
  return '<div class="afaq117-person" style="background:'+level[2]+'"><strong>'+esc(d.student.full_name)+'</strong><span>'+esc(d.student.class_name)+' • رقم '+num(d.student.serial_no)+' • المستوى '+esc(level[0])+'</span></div><div class="afaq117-score-grid">'+
   card(60,c.seen?c.sum:null,c.complete?'مكتملة':c.seen?'رصد جزئي':'لم تُرصد',n===60)+
   (released?card(40,marks.final_exam,marks.final_exam==null?'لم تُرصد':'مرصودة',n===40)+card(100,c.total,c.total===null?'غير مكتملة':'مجموع فعلي',n===100):
    '<article class="afaq117-score"><span>الاختبار النهائي (٤٠)</span><small>'+NOTE+'</small></article><article class="afaq117-score"><span>المجموع الكلي (١٠٠)</span><small>'+NOTE+'</small></article>')+
   '</div><button type="button" data-afaq117-account="'+role+'">عرض سجل النتائج والتقييمات والاختبارات</button>';
 }
 function school(reports,n){
  if(!Array.isArray(reports))return '<p>تعذّر الحصول على كشوف الشعب .</p>';
  return '<p>هذه النتائج من سجل الرصد الفعلي وفق صلاحيات حسابك . الخانة الفارغة تعني عدم الرصد ، ولا تُحتسب صفرًا .</p>'+reports.map(r=>'<section class="afaq117-class"><h3>'+esc(r.class_name)+'</h3><div class="afaq117-scroll"><table><thead><tr><th>م</th><th>اسم الطالب</th><th'+(n===60?' class="afaq117-selected"':'')+'>من ٦٠</th><th'+(n===40?' class="afaq117-selected"':'')+'>من ٤٠</th><th'+(n===100?' class="afaq117-selected"':'')+'>من ١٠٠</th><th>المستوى</th></tr></thead><tbody>'+((r.students||[]).map(s=>{
   const m=s.marks||{},c=ofCourse(m),stage=ofStage(m),color=OF_STAGE_COLORS[stage.level]||OF_STAGE_COLORS.none;
   return '<tr style="background:'+color[2]+'"><td>'+num(s.serial_no)+'</td><th scope="row">'+esc(s.full_name)+'</th><td>'+num(c.seen?c.sum:null)+(c.seen&&!c.complete?' *':'')+'</td><td>'+num(m.final_exam)+'</td><td>'+num(c.total)+'</td><td>'+esc(color[0])+'</td></tr>';
  }).join('')||'<tr><td colspan="6">لا توجد نتائج</td></tr>')+'</tbody></table></div></section>').join('')+'<p>* درجة جزئية من البنود المرصودة .</p>';
 }
 async function open(n,role){
  const t=current(role);if(!t)return guest(n);
  shell(n,'<p role="status">جارٍ تحميل النتائج من سجل الرصد …</p>',role,t);const seq=generation;
  try{
   const r=await request(role==='staff'?'all_reports':'progress_detail',{term:1},t);
   if(!valid(seq,role,t))return;
   modal.querySelector('main').innerHTML=role==='staff'?school(r.reports,n):personal(r,n,role);
  }catch(err){if(valid(seq,role,t))modal.querySelector('main').textContent=typeof ofError==='function'?ofError(err):'تعذّر تحميل النتائج .';}
 }
 function guest(n){
  shell(n,(n!==60&&!window.__afaq170Published?'<p class="afaq117-notice">'+NOTE+'</p>':'')+'<p>سجّل الدخول بحسابك للاطلاع على النتيجة المصرّح بها .</p><div class="afaq117-login"><button type="button" data-afaq117-login="student" data-afaq117-value="'+n+'">دخول الطالب</button><button type="button" data-afaq117-login="parent" data-afaq117-value="'+n+'">دخول ولي الأمر</button><button type="button" data-afaq117-login="teacher" data-afaq117-value="'+n+'">دخول المعلم</button><button type="button" data-afaq117-login="supervision" data-afaq117-value="'+n+'">دخول المشرف</button><button type="button" data-afaq117-login="management" data-afaq117-value="'+n+'">دخول مدير المدرسة</button></div>');
 }
 function choose(n){
  if(auth.user?.role==='director'){route('dashboard');return;}
  if(current('staff'))return open(n,'staff');
  if(current('student'))return open(n,'student');
  if(current('parent'))return open(n,'parent');
  guest(n);
 }
 function remember(n,role){try{window.AFAQ_STORAGE.session.setItem(KEY,JSON.stringify({n,role,at:Date.now()}))}catch{}}
 function forget(){try{window.AFAQ_STORAGE.session.removeItem(KEY)}catch{}}
 function pending(){
  let p;try{p=JSON.parse(window.AFAQ_STORAGE.session.getItem(KEY)||'null')}catch{return}
  if(!p)return;
  if(![60,40,100].includes(p.n)||Date.now()-p.at>600000){forget();return}
  const r=p.role==='parent'?'parent':p.role==='student'?'student':'staff';
  if((r==='parent'?state.page==='parent'&&hub.parentProfile:state.page==='dashboard')&&current(r)){forget();void open(p.n,r);}
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-afaq117-result],[data-afaq117-close],[data-afaq117-login],[data-afaq117-account]');if(!b)return;
  if(b.hasAttribute('data-afaq117-close')){close();return;}
  if(b.dataset.afaq117Result){const n=Number(b.dataset.afaq117Result);if(NUMBER[n])choose(n);return;}
  if(b.dataset.afaq117Account){const role=b.dataset.afaq117Account;close();route(role==='parent'?'parent':'dashboard');setTimeout(()=>document.getElementById('pr75OwnResults')?.scrollIntoView({block:'start',behavior:'smooth'}),150);return;}
  if(b.dataset.afaq117Login){
   const n=Number(b.dataset.afaq117Value),gate=b.dataset.afaq117Login;close();remember(n,gate);
   if(gate==='parent'){route('parent');pending()}else if(gate==='management'){forget();selectEntryGate(gate)}else selectEntryGate(gate);
  }
 });
 const previousRender=render;
 render=function(...args){const result=previousRender.apply(this,args);pending();return result;};
 setInterval(()=>{
  document.querySelectorAll('#afaq117-results [data-afaq117-result]').forEach(b=>b.classList.toggle('afaq117-flash',flashing(Number(b.dataset.afaq117Result))));
  if(modalRole&&current(modalRole)!==modalToken)close();
 },15000);
 window.addEventListener('focus',()=>{document.querySelectorAll('#afaq117-results [data-afaq117-result]').forEach(b=>b.classList.toggle('afaq117-flash',flashing(Number(b.dataset.afaq117Result))));});
 if(state.page==='home')render();else pending();
})();