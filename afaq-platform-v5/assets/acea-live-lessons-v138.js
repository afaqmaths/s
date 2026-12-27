/* V138 — ACEA-DESE public live lessons and additional-class requests.
   Uses the established supervisor content API and private support-ticket service.
   It never modifies the authenticated school-class schedule. */
(function(){
'use strict';
const PUBLIC='acea_live_lessons',ADMIN='acea_live_admin',UNIT='afaq:live:session:v1';
const eligible=()=>!!auth.token&&auth.user?.role==='supervisor'&&!window.afaqTeacherNavigationView?.();
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const platforms={teams:'Microsoft Teams',meet:'Google Meet',zoom:'Zoom',webex:'Webex',other:'أخرى',inperson:'حضوري'};
const validLink=v=>{try{let u=new URL(String(v));return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
const parseDate=v=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v+'+04:00'))?Date.parse(v+'+04:00'):NaN;
const timeText=t=>Number.isFinite(t)?new Intl.DateTimeFormat('ar-OM',{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'Asia/Muscat'}).format(t):'يحدد لاحقًا';
function decode(row){
 if(row.kind!=='library'||row.unit!==UNIT)return null;
 try{const x=JSON.parse(row.body);if(!['public','extra'].includes(x.type)||!platforms[x.platform]||!Number.isFinite(parseDate(x.start)))return null;
 return {id:String(row.id),title:String(row.title||''),published:!!row.published,type:x.type,platform:x.platform,start:x.start,minutes:Math.min(180,Math.max(10,Number(x.minutes)||60)),subject:String(x.subject||''),grade:String(x.grade||''),teacher:String(x.teacher||''),details:String(x.details||''),fee:x.type==='extra'?String(x.fee||''):'',url:x.type==='public'?validLink(row.resource_url):''};
 }catch{return null}
}
const ordered=rows=>rows.map(decode).filter(Boolean).sort((a,b)=>parseDate(a.start)-parseDate(b.start));
let publicRows=[],publicReady=false,publicBusy=false,publicError='',adminRows=[],adminReady=false,adminBusy=false,adminToken='',adminError='',editId='',notice='',requestBusy=false,requestTicket='',requestNotice='',selectedLesson='';
const icon='<span class="acea-live-icon" aria-hidden="true">◉</span>';
function gate(compact=false){
 return '<section class="acea-live-gate'+(compact?' acea-live-gate-compact':'')+'" aria-labelledby="acea-live-gate-title"><div class="acea-live-gate-copy">'+icon+'<div><h2 id="acea-live-gate-title">بوابة البث الحي والحصص الإضافية</h2><p>دروس مباشرة عبر الإنترنت • Teams وGoogle Meet وZoom • طلب الاشتراك في حصص إضافية</p></div></div><div class="acea-live-actions"><button type="button" class="acea-live-primary" data-route="'+PUBLIC+'">دخول بوابة البث الحي <span aria-hidden="true">←</span></button><button type="button" class="acea-live-secondary" data-acea-register>الاشتراك في الحصص الإضافية</button>'+(eligible()?'<button type="button" class="acea-live-secondary" data-route="'+ADMIN+'">إدارة البث الحي</button>':'')+'</div></section>';
}
const priorHome=hubHome;
hubHome=function(...args){
 const html=priorHome.apply(this,args);if(typeof html!=='string')return html;
 const template=document.createElement('template');template.innerHTML=html;const home=template.content.querySelector('.hub-home');if(!home||home.querySelector('.acea-live-gate'))return html;
 const hero=home.querySelector('.hub-banner.afaq-animated-hero')||home.querySelector('.v10-premium-hero')||home.querySelector('.afaq-home-access');
 if(hero)hero.insertAdjacentHTML('afterend',gate());else home.insertAdjacentHTML('afterbegin',gate());
 return template.innerHTML;
};
const priorLearning=learning;
learning=function(...args){return priorLearning.apply(this,args)+'<div class="container">'+gate(true)+'</div>'};
const priorStaff=hubStaffDashboard;
hubStaffDashboard=function(...args){const html=priorStaff.apply(this,args);if(!eligible())return html;return html+'<section class="container panel acea-live-staff"><h2>إدارة البث الحي والحصص الإضافية</h2><p>اعتماد المواعيد العامة وروابط اللقاءات ومراجعة طلبات الاشتراك .</p><button type="button" class="primary" data-route="'+ADMIN+'">إدارة البث الحي</button> <button type="button" class="outline" data-acea-inbox>طلبات الاشتراك والرسائل</button></section>'};
const priorNav=hubStaffNav;
hubStaffNav=function(...args){const html=priorNav.apply(this,args);return eligible()?html.replace(/<\/div>\s*$/, '<button type="button" data-route="'+ADMIN+'">البث الحي والحصص الإضافية</button></div>'):html};
function card(r,now){
 const start=parseDate(r.start),end=start+r.minutes*60000;
 const live=r.type==='public'&&now>=start&&now<end,open=r.type==='public'&&now>=start-10*60000&&now<end&&r.url;
 const stage=r.type==='extra'?'حصص إضافية':live?'مباشر الآن':'حصة قادمة';
 const action=r.type==='extra'?'<button type="button" class="acea-live-primary" data-acea-lesson="'+esc(r.id)+'">طلب الاشتراك</button>':open?'<a class="acea-live-primary" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">الانضمام إلى البث ↗</a>':'<span class="acea-live-muted">'+(r.url?'يتاح زر الانضمام قبل البدء بـ 10 دقائق .':'سيُعلن رابط الحصة قريبًا .')+'</span>';
 return '<article class="acea-live-card"><div class="acea-live-card-top"><span class="acea-live-status'+(live?' acea-live-on':'')+'">'+esc(stage)+'</span><span class="acea-live-platform">'+esc(platforms[r.platform])+'</span></div><h3>'+esc(r.title)+'</h3><div class="acea-live-meta"><span>◷ '+esc(timeText(start))+' (عُمان)</span><span>'+esc(r.minutes)+' دقيقة</span></div><p>'+esc([r.subject,r.grade&&'الصف '+r.grade,r.teacher&&'المعلم: '+r.teacher].filter(Boolean).join(' • '))+'</p>'+(r.details?'<p class="acea-live-details">'+esc(r.details)+'</p>':'')+(r.type==='extra'?'<p class="acea-live-fee">'+esc(r.fee?'الرسوم: '+r.fee:'تُحدد التفاصيل عند تأكيد الطلب .')+'</p>':'')+'<div class="acea-live-actions">'+action+'</div></article>';
}
function publicList(){
 if(publicError)return '<p class="acea-live-empty" role="alert">'+esc(publicError)+' <button class="outline" type="button" data-acea-refresh>إعادة المحاولة</button></p>';
 if(!publicReady)return '<p class="acea-live-empty" role="status">جارٍ تحميل مواعيد الحصص…</p>';
 const now=Date.now(),up=publicRows.filter(r=>r.published&&parseDate(r.start)+r.minutes*60000>now);
 const live=up.filter(r=>r.type==='public'),extra=up.filter(r=>r.type==='extra');
 return '<h2>الدروس المباشرة القادمة</h2><div class="acea-live-cards">'+(live.length?live.map(x=>card(x,now)).join(''):'<p class="acea-live-empty">لم تُعلن مواعيد للبث العام بعد . ستظهر الدروس هنا عند اعتمادها من المشرف .</p>')+'</div><h2>الحصص الإضافية المتاحة للاشتراك</h2><div class="acea-live-cards">'+(extra.length?extra.map(x=>card(x,now)).join(''):'<p class="acea-live-empty">لا توجد حصص إضافية معلنة حاليًا . يمكنك إرسال طلب للحصة التي تحتاجها أدناه .</p>')+'</div>';
}
function paintPublic(){const el=document.getElementById('acea-live-list');if(el)el.innerHTML=publicList()}
async function loadPublic(force=false){
 if(publicBusy||publicReady&&!force)return;publicBusy=true;publicError='';
 try{const d=await api('public_content');publicRows=ordered(d.items||[]);publicReady=true}
 catch(e){publicError='تعذر تحميل المواعيد الآن . يرجى المحاولة مرة أخرى .';publicReady=false}
 finally{publicBusy=false;paintPublic()}
}
function registration(){
 const select=selectedLesson?publicRows.find(x=>x.id===selectedLesson):null;
 return '<section class="acea-live-panel" id="acea-live-registration"><h2>طلب الاشتراك في الحصص الإضافية</h2><p>أرسل طلبًا إلى مشرف الأكاديمية ، وسيُراجع لتنسيق الموعد والرسوم - إن وجدت - قبل تأكيد الاشتراك . يفضل أن يرسل الطلب ولي الأمر .</p>'+
 '<form id="acea-live-request"><div class="acea-live-form-grid"><label>اسم مقدم الطلب أو ولي الأمر<input name="sender" maxlength="100" minlength="2" required autocomplete="name"></label><label>الصف الدراسي<select name="grade" required><option value="">اختر الصف</option>'+Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'">الصف '+(i+1)+'</option>').join('')+'<option value="آخر">آخر</option></select></label><label>المادة أو عنوان الحصة<input name="subject" maxlength="150" required value="'+esc(select?.title||'')+'" placeholder="مثل: الرياضيات"></label><label>البريد الإلكتروني (اختياري)<input name="contact_email" type="email" maxlength="200" autocomplete="email"></label></div><label>الموعد المفضل أو احتياجك التعليمي<textarea rows="3" name="details" maxlength="750"></textarea></label><label class="acea-live-consent"><input type="checkbox" required>أوافق على إرسال الطلب إلى المشرف ، ولن أشارك كلمات مرور أو بيانات خاصة بالطلاب .</label><button type="submit" class="acea-live-primary">إرسال طلب الاشتراك</button></form><div id="acea-live-request-result" role="status">'+resultMarkup()+'</div>'+
 '<details class="acea-live-follow"><summary>متابعة حالة طلب سابق</summary><form id="acea-live-check"><label>رمز المتابعة الخاص<input name="ticket" required minlength="20" maxlength="28" autocomplete="off"></label><button class="outline" type="submit">عرض حالة الطلب والرد</button></form><div id="acea-live-check-result" role="status"></div></details></section>';
}
function resultMarkup(){return requestTicket?'<div class="acea-live-success"><strong>تم إرسال طلبك إلى صندوق المشرف .</strong><p>احتفظ برمز المتابعة الخاص بك لمراجعة الرد . هذا ليس تأكيدًا للاشتراك بعد .</p><code dir="ltr">'+esc(requestTicket)+'</code> <button class="outline" type="button" data-acea-copy>نسخ الرمز</button></div>':requestNotice?'<p role="alert">'+esc(requestNotice)+'</p>':''}
function publicPage(){
 queueMicrotask(()=>loadPublic());
 return '<div class="container acea-live-page"><header class="acea-live-hero"><div>'+icon+'<h1>بوابة البث الحي والحصص الإضافية</h1><p>تعلّم مع المعلم مباشرةً عبر الإنترنت ، أو اطلب حصة إضافية للمراجعة والعلاج والإثراء .</p><div class="acea-live-actions"><button type="button" class="acea-live-primary" data-acea-register>الاشتراك في الحصص الإضافية</button><button type="button" class="acea-live-secondary" data-route="home">الصفحة الرئيسية</button>'+(eligible()?'<button type="button" class="acea-live-secondary" data-route="'+ADMIN+'">إدارة البث الحي</button>':'')+'</div></div><div class="acea-live-apps"><span>Microsoft Teams</span><span>Google Meet</span><span>Zoom</span><span>Webex</span></div></header><section class="acea-live-panel"><div class="acea-live-section-row"><p>جميع المواعيد بتوقيت سلطنة عُمان (UTC+4) .</p><button type="button" class="outline" data-acea-refresh>تحديث المواعيد</button></div><div id="acea-live-list">'+publicList()+'</div></section>'+registration()+'<section class="acea-live-panel acea-live-school"><h2>الحصص المدرسية الخاصة بالشُّعب</h2><p>تظهر مواعيد الدروس المدرسية المخصصة لك وروابطها الآمنة في حسابك الدراسي ، وتبقى مستقلة عن الحصص الإضافية .</p><button type="button" class="outline" data-acea-account>الدخول إلى حسابي</button></section></div>';
}
function adminList(){return adminRows.length?adminRows.map(r=>'<article class="acea-live-admin-row"><div><strong>'+esc(r.title)+'</strong><small>'+esc(r.type==='extra'?'حصص إضافية':'بث عام')+' • '+esc(timeText(parseDate(r.start)))+' • '+(r.published?'منشور':'مسودة')+'</small></div><button type="button" class="outline" data-acea-edit="'+esc(r.id)+'">تعديل / إخفاء</button></article>').join(''):'<p class="acea-live-empty">لا توجد حصص محفوظة بعد .</p>'}
function resetAdmin(){if(adminToken!==auth.token){adminToken=auth.token||'';adminRows=[];adminReady=false;adminBusy=false;adminError='';editId='';notice=''}}
function adminForm(){
 const r=adminRows.find(x=>x.id===editId)||{};
 const type=r.type||'public';
 return '<form id="acea-live-save"><div class="acea-live-form-grid"><label>نوع الحصة<select name="type"><option value="public"'+(type==='public'?' selected':'')+'>درس مباشر عام</option><option value="extra"'+(type==='extra'?' selected':'')+'>حصة إضافية بالاشتراك</option></select></label><label>عنوان الحصة<input name="title" minlength="2" maxlength="140" required value="'+esc(r.title||'')+'"></label><label>المادة<input name="subject" maxlength="100" required value="'+esc(r.subject||'')+'"></label><label>الصف المستهدف<input name="grade" maxlength="40" value="'+esc(r.grade||'')+'" placeholder="جميع الصفوف"></label><label>اسم المعلم<input name="teacher" maxlength="100" value="'+esc(r.teacher||'')+'"></label><label>طريقة تقديم الحصة<select name="platform">'+Object.entries(platforms).map(([k,v])=>'<option value="'+k+'"'+((r.platform||'teams')===k?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label><label>التاريخ والوقت (عُمان)<input name="start" type="datetime-local" required value="'+esc(r.start||'')+'"></label><label>المدة بالدقائق<input name="minutes" type="number" min="10" max="180" required value="'+esc(r.minutes||60)+'"></label><label data-acea-public-field'+(type==='extra'?' hidden':'')+'>رابط البث العام (HTTPS)<input name="url" type="url" maxlength="1000" value="'+esc(r.url||'')+'" placeholder="https://..." '+(type==='extra'?'disabled':'')+'></label><label data-acea-extra-field'+(type==='public'?' hidden':'')+'>الرسوم (اختياري)<input name="fee" maxlength="80" value="'+esc(r.fee||'')+'" placeholder="مثلاً: مجانية أو قيمة الرسوم" '+(type==='public'?'disabled':'')+'></label></div><label>التفاصيل والتعليمات<textarea name="details" rows="3" maxlength="450">'+esc(r.details||'')+'</textarea></label><p class="acea-live-muted">روابط البث العام متاحة للزوار . لا تضع رابطًا خاصًا أو بيانات دخول هنا . للحصص الإضافية أرسل الرابط للمتقدمين بعد الموافقة عبر الرد الخاص .</p><label class="acea-live-consent"><input name="published" type="checkbox"'+(r.published?' checked':'')+'> نشر الحصة للزوار</label><div class="acea-live-actions"><button type="submit" class="acea-live-primary">'+(editId?'حفظ التعديلات':'حفظ الحصة')+'</button><button type="button" class="outline" data-acea-new>حصة جديدة</button></div></form>';
}
function adminInner(){
 return '<p id="acea-live-admin-message" role="status">'+esc(notice||adminError||'')+'</p>'+(adminReady?adminForm()+'<h2>المواعيد المحفوظة</h2>'+adminList():'<p class="acea-live-empty">'+(adminError?'تعذر تحميل المواعيد .':'جارٍ تحميل المواعيد المحفوظة…')+'</p><button type="button" class="outline" data-acea-admin-refresh>تحديث</button>');
}
function paintAdmin(){const root=document.getElementById('acea-live-admin-inner');if(root&&eligible())root.innerHTML=adminInner()}
async function loadAdmin(force=false){
 resetAdmin();if(!eligible()||adminBusy||adminReady&&!force)return;
 const k=auth.token;adminBusy=true;adminError='';
 try{const d=await api('content_list');if(auth.token!==k||!eligible())return;adminRows=ordered(d.items||[]);adminReady=true}
 catch(e){if(auth.token===k){adminError='تعذر تحميل المواعيد: '+e.message;adminReady=false}}
 finally{if(auth.token===k){adminBusy=false;paintAdmin()}}
}
function adminPage(){
 resetAdmin();if(!eligible())return '<div class="container acea-live-page"><section class="acea-live-panel"><h1>إدارة البث الحي</h1><p>هذه اللوحة متاحة للمشرف الرئيسي فقط . سجّل الدخول إلى حساب المشرف أولًا .</p><button type="button" class="outline" data-route="home">الصفحة الرئيسية</button></section></div>';
 queueMicrotask(()=>loadAdmin());
 return '<div class="container acea-live-page"><header class="acea-live-hero"><div><h1>إدارة البث الحي والحصص الإضافية</h1><p>أضف موعدًا أو عدّله وانشره ، وتابع طلبات التسجيل عبر الرسائل الخاصة في صندوق المشرف .</p><div class="acea-live-actions"><button class="acea-live-secondary" type="button" data-route="'+PUBLIC+'">معاينة البوابة</button><button class="acea-live-secondary" type="button" data-acea-inbox>طلبات الاشتراك والرسائل</button><button class="acea-live-secondary" type="button" data-acea-dashboard>لوحة المشرف</button></div></div></header><section class="acea-live-panel" id="acea-live-admin-inner">'+adminInner()+'</section></div>';
}
const priorGeneric=genericSection;
genericSection=function(p,...rest){return p===PUBLIC?publicPage():p===ADMIN?adminPage():priorGeneric.call(this,p,...rest)};
function scrollRegistration(id=''){
 selectedLesson=id;const root=document.getElementById('acea-live-registration');if(root){const r=publicRows.find(x=>x.id===id);if(r){root.querySelector('[name="subject"]').value=r.title;const sel=root.querySelector('[name="grade"]');if([...sel.options].some(o=>o.value===r.grade))sel.value=r.grade}root.scrollIntoView({behavior:'smooth',block:'start'})}
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el)return;
 if(el.hasAttribute('data-acea-register')){if(state.page!==PUBLIC)route(PUBLIC,false);requestAnimationFrame(()=>scrollRegistration());return}
 if(el.hasAttribute('data-acea-lesson')){scrollRegistration(el.dataset.aceaLesson);return}
 if(el.hasAttribute('data-acea-refresh')){void loadPublic(true);return}
 if(el.hasAttribute('data-acea-account')){if(auth.token&&auth.user){auth.section='overview';route('dashboard')}else document.getElementById('accountBtn')?.click();return}
 if(el.hasAttribute('data-acea-copy')&&requestTicket){navigator.clipboard?.writeText(requestTicket).catch(()=>{});return}
 if(el.hasAttribute('data-acea-inbox')&&eligible()){auth.section='hub_inbox';route('dashboard');if(typeof hubLoadForTab==='function')hubLoadForTab('hub_inbox');return}
 if(el.hasAttribute('data-acea-dashboard')&&eligible()){auth.section='overview';route('dashboard');return}
 if(!eligible()||state.page!==ADMIN)return;
 if(el.hasAttribute('data-acea-edit')){editId=el.dataset.aceaEdit;notice='';paintAdmin();document.getElementById('acea-live-save')?.scrollIntoView({behavior:'smooth',block:'start'})}
 if(el.hasAttribute('data-acea-new')){editId='';notice='';paintAdmin()}
 if(el.hasAttribute('data-acea-admin-refresh'))void loadAdmin(true);
});
document.addEventListener('change',e=>{
 if(e.target.name!=='type'||e.target.form?.id!=='acea-live-save')return;
 const extra=e.target.value==='extra';const platform=e.target.form.querySelector('[name="platform"]');const inperson=platform.querySelector('[value="inperson"]');if(inperson){inperson.disabled=!extra;if(!extra&&platform.value==='inperson')platform.value='teams'}for(const [selector,hidden] of [['[data-acea-public-field]',extra],['[data-acea-extra-field]',!extra]]){const el=e.target.form.querySelector(selector);el.hidden=hidden;el.querySelector('input').disabled=hidden}
});
document.addEventListener('submit',async e=>{
 const f=e.target;if(!['acea-live-request','acea-live-check','acea-live-save'].includes(f.id))return;e.preventDefault();
 const data=Object.fromEntries(new FormData(f));const submit=f.querySelector('[type="submit"]');if(submit)submit.disabled=true;
 try{
  if(f.id==='acea-live-request'){
   if(requestBusy)return;requestBusy=true;requestTicket='';requestNotice='';
   const message=['طلب الاشتراك في الحصص الإضافية (ACEA-DESE)','الصف: '+data.grade,'المادة / الحصة: '+data.subject,'الموعد المفضل / التفاصيل: '+(data.details||'يُنسق لاحقًا')].join('\n');
   const r=await hubCall('support_submit',{kind:'support',sender:data.sender,contact_email:data.contact_email||'',message,visitor_id:hubVisitorKey()});
   if(!r.ticket)throw Error('تعذر تأكيد استلام الطلب . حاول مرة أخرى لاحقًا .');
   requestTicket=String(r.ticket);f.reset();selectedLesson='';
   document.getElementById('acea-live-request-result')?.replaceChildren(document.createRange().createContextualFragment(resultMarkup()));
  }else if(f.id==='acea-live-check'){
   const response=await hubCall('support_check',{ticket:data.ticket.trim()});const ticket=response.ticket;
   const target=document.getElementById('acea-live-check-result');if(target)target.textContent=ticket?.response?'رد المشرف: '+ticket.response:'الطلب قيد المراجعة .';
  }else{
   if(!eligible()||state.page!==ADMIN||!adminReady||adminBusy)return;
   const token=auth.token,r=adminRows.find(x=>x.id===editId),extra=data.type==='extra',url=extra?'':validLink(data.url);
   if(!Number.isFinite(parseDate(data.start))||!platforms[data.platform]||!['public','extra'].includes(data.type))throw Error('تحقق من بيانات الموعد والمنصة .');
   if(!extra&&data.platform==='inperson')throw Error('الحصة الحضورية تُدرج ضمن الحصص الإضافية .');
   if(!extra&&data.url&&!url)throw Error('أدخل رابط HTTPS صالحًا للبث العام .');
   const body=JSON.stringify({type:data.type,platform:data.platform,start:data.start,minutes:Number(data.minutes),subject:data.subject.trim(),grade:data.grade.trim(),teacher:data.teacher.trim(),details:data.details.trim(),fee:extra?(data.fee||'').trim():''});
   await api('save_content',{id:r?.id,kind:'library',unit:UNIT,title:data.title.trim(),body,resource_url:url,published:!!data.published});
   if(auth.token!==token||!eligible())return;notice='تم حفظ الحصة وتحديث حالة النشر .';editId='';await loadAdmin(true);await loadPublic(true);
  }
 }catch(err){
  const message=String(err.message||'تعذر تنفيذ الطلب .');
  if(f.id==='acea-live-request'){requestNotice=message;const target=document.getElementById('acea-live-request-result');if(target)target.innerHTML=resultMarkup()}
  else if(f.id==='acea-live-check'){const target=document.getElementById('acea-live-check-result');if(target)target.textContent=message}
  else {const target=document.getElementById('acea-live-admin-message');if(target)target.textContent=message}
 }finally{if(f.id==='acea-live-request')requestBusy=false;if(submit)submit.disabled=false}
});
/* Update the public join window without rebuilding the registration form. */
setInterval(()=>{if(state.page===PUBLIC&&publicReady&&!document.hidden)paintPublic()},60000);
const initial=window.AFAQ_REQUESTED_HASH||location.hash.slice(1);if(initial===PUBLIC||initial===ADMIN){state.page=initial;render()}
window.AceaLive138Test=Object.freeze({decode,parseDate,validLink,ordered,card});
})();