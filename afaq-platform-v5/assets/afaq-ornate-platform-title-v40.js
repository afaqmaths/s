/* Afaq Comprehensive Educational Academy — ornamental bilingual platform title between Oman flag and login access. */
(function(){
'use strict';
if(typeof hubHome!=='function'||typeof staffPanel!=='function'||typeof hubCall!=='function')return;
const ST={title:{arabic_title:'أكاديمية آفاق التعليمية الشاملة للتميز الرقمي والتعليم الذكي',english_title:'Afaq Comprehensive Educational Academy for Digital Excellence and Smart Education'},error:'',notice:'',busy:false,adminLoaded:false,loading:false};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isSupervisor=()=>auth.user?.role==='supervisor'&&!!auth.token;
const arabicChars=x=>String(x??'').trim().length;
function normalizeLegacyTitle(value){const t={...value};if(['أكاديمية آفاق التعليمية الشاملة','منصة آفاق الرياضيات','منصة آفاق ماث','آفاق ماث','آفاق ماثس','أكاديمية آفاق التعليمية وآفاق ماثس الرياضية','أكاديمية آفاق التعليمية','أكاديمية آفاق','آفاق ماثس الرياضية'].includes(String(t.arabic_title||'').trim()))t.arabic_title='أكاديمية آفاق التعليمية الشاملة للتميز الرقمي والتعليم الذكي';if(['Afaq Comprehensive Educational Academy','Afaq Comprehensive Education Academy','Afaq Math','AFAQMATHS','Afaq Maths','Afaq Educational Academy & Afaq Maths','Afaq Educational Academy','Afaq Academy'].includes(String(t.english_title||'').trim()))t.english_title='Afaq Comprehensive Educational Academy for Digital Excellence and Smart Education';return t;}
function headingMarkup(){
 const titleAr=ST.title.arabic_title||'أكاديمية آفاق التعليمية الشاملة للتميز الرقمي والتعليم الذكي';
 const titleEn=ST.title.english_title||'Afaq Comprehensive Educational Academy for Digital Excellence and Smart Education';
 const animatedTitle=titleAr==='أكاديمية آفاق التعليمية الشاملة للتميز الرقمي والتعليم الذكي'?'أكاديمية آفاق التعليمية الشاملة':titleAr;
 return '<section class="afaq-gilded-platform-title afaq-gilded-collision" dir="rtl" aria-label="عنوان أكاديمية آفاق التعليمية الشاملة">'+
 '<div class="afaq-gilded-frame">'+
 '<span class="afaq-gilded-ornament afaq-gilded-ornament--tr" aria-hidden="true">❧</span>'+
 '<span class="afaq-gilded-ornament afaq-gilded-ornament--tl" aria-hidden="true">❧</span>'+
 '<span class="afaq-gilded-ornament afaq-gilded-ornament--br" aria-hidden="true">❧</span>'+
 '<span class="afaq-gilded-ornament afaq-gilded-ornament--bl" aria-hidden="true">❧</span>'+
 '<div class="afaq-gilded-celestial" aria-hidden="true">'+
 '<svg viewBox="0 0 1200 230" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">'+
 '<path d="M0 55 C270 12 408 152 600 115 S955 12 1200 55"/>'+
 '<path d="M0 184 C270 220 415 73 600 115 S948 220 1200 184"/>'+
 '<ellipse cx="600" cy="115" rx="250" ry="66"/>'+
 '<ellipse cx="600" cy="115" rx="120" ry="38"/>'+
 '</svg><span class="afaq-gilded-star star-one">✦</span>'+
 '<span class="afaq-gilded-star star-two">❖</span>'+
 '<span class="afaq-gilded-star star-three">✧</span>'+
 '<span class="afaq-gilded-star star-four">✦</span>'+
 '</div>'+
 '<div class="afaq-gilded-blackhole" aria-hidden="true"><span></span></div>'+
 '<div class="afaq-gilded-impact" aria-hidden="true"></div>'+
 '<div class="afaq-gilded-motion" aria-label="'+esc(titleAr)+' — '+esc(titleEn)+'">'+
 '<h2 class="afaq-gilded-ar">'+esc(animatedTitle)+'</h2>'+
 '<span class="afaq-gilded-english acea-animated-mark" lang="en" dir="ltr" title="'+esc(titleEn)+'">ACEA-DESE</span>'+
 '</div>'+
 '<div class="afaq-gilded-bottom-label acea-full-identity'+(titleAr==='أكاديمية آفاق التعليمية الشاملة للتميز الرقمي والتعليم الذكي'?' acea-official-identity':'')+'"><span class="acea-identity-mark" lang="en" dir="ltr" translate="no">ACEA-DESE</span><h1 class="acea-full-title">'+esc(titleAr)+'</h1><span class="acea-original-ar" lang="ar" dir="rtl" translate="no">'+esc(titleAr)+'</span><span class="acea-full-english" lang="en" dir="ltr" translate="no">'+esc(titleEn)+'</span><p class="acea-motto">تعليم شامل، ابتكار مستدام، مستقبل ذكي</p><p class="acea-motto-original-ar" lang="ar" dir="rtl" translate="no">تعليم شامل، ابتكار مستدام، مستقبل ذكي</p><p class="acea-motto-en" lang="en" dir="ltr" translate="no">Comprehensive Education, Sustainable Innovation, Smart Future</p></div>'+
 '</div>'+
 (isSupervisor()?'<button type="button" class="afaq-gilded-edit-shortcut" data-afaq-platform-title-manage>⚙️ تعديل العنوان من حساب المشرف</button>':'')+
 '</section>';
}
const earlierHome=hubHome;
hubHome=function(...args){
 const html=earlierHome.apply(this,args);
 if(typeof html!=='string')return html;
 const temp=document.createElement('div');temp.innerHTML=html;
 const home=temp.querySelector('.hub-home');if(!home)return html;
 // Explicitly place the bilingual collision panel between the EXISTING Oman flag and
 // the functioning login gates. Do not replace or duplicate either of those.
 const flag=home.querySelector('.v9-oman-horizon[data-national-ribbon="true"]');
 const nationalRow=home.querySelector('.afaq-national-top-row');
 const access=home.querySelector('.afaq-home-access.afaq-entry-between-flag-hero')||
              home.querySelector('.afaq-home-access');
 let title=home.querySelector('.afaq-gilded-platform-title');
 if(!title){
  const fragment=document.createElement('div');
  fragment.innerHTML=headingMarkup();title=fragment.firstElementChild;
 }
 // Place the title after BOTH national pictures, not inside the flag grid column.
 if(nationalRow)nationalRow.insertAdjacentElement('afterend',title);
 else if(flag)flag.insertAdjacentElement('afterend',title);
 else if(access)access.insertAdjacentElement('beforebegin',title);
 else {
  const first=home.querySelector('.hub-banner.afaq-animated-hero');
  if(first)first.insertAdjacentElement('beforebegin',title);
  else home.prepend(title);
 }
 return temp.innerHTML;
};
function ensureTitleVisible(){
 const home=document.querySelector('#app .hub-home');
 if(!home)return;
 const flag=home.querySelector('.v9-oman-horizon[data-national-ribbon="true"]');
 const nationalRow=home.querySelector('.afaq-national-top-row');
 const access=home.querySelector('.afaq-home-access.afaq-entry-between-flag-hero')||
              home.querySelector('.afaq-home-access');
 let title=home.querySelector('.afaq-gilded-platform-title');
 if(!title){
  const wrap=document.createElement('div');wrap.innerHTML=headingMarkup();title=wrap.firstElementChild;
 }
 // Extra post-render safeguard: ensure the title spans BELOW BOTH national pictures,
 // instead of becoming a third cell of the shared two-image row.
 if(nationalRow&&nationalRow.nextElementSibling!==title)
  nationalRow.insertAdjacentElement('afterend',title);
 else if(!nationalRow&&flag&&flag.nextElementSibling!==title)
  flag.insertAdjacentElement('afterend',title);
 else if(!nationalRow&&!flag&&access&&access.previousElementSibling!==title)
  access.insertAdjacentElement('beforebegin',title);
 else if(!nationalRow&&!flag&&!access&&title.parentElement!==home)
  home.prepend(title);
 const edit=title.querySelector('[data-afaq-platform-title-manage]');
 if(edit&&!edit.dataset.afaqBound){
  edit.dataset.afaqBound='1';
  edit.addEventListener('click',openAdmin);
 }
}
function adminPage(){
 if(!isSupervisor())return '<div class="notice">تعديل اسم المنصة متاح للمشرف الرئيسي فقط.</div>';
 const ar=ST.title.arabic_title||'أكاديمية آفاق التعليمية الشاملة للتميز الرقمي والتعليم الذكي',en=ST.title.english_title||'Afaq Comprehensive Educational Academy for Digital Excellence and Smart Education';
 return '<div class="container afaq-gilded-title-admin" dir="rtl">'+
 (typeof hubStaffNav==='function'?hubStaffNav():'')+
 '<section class="afaq-gilded-title-admin-panel">'+
 '<header><span>✦ إعدادات هوية المنصة ✦</span><h2>تعديل عنوان الأكاديمية</h2>'+
 '<p>تظهر اللوحة أسفل صورة العلم العُماني مباشرة وقبل خيارات الدخول. يمكنك تغيير الاسم بالعربية والإنجليزية مستقلين، وسيتم تحديثهما في الصفحة الرئيسية دون تغيير بقية النصوص أو وظائف المنصة.</p></header>'+
 (ST.notice?'<p class="afaq-gilded-admin-success" role="status">'+esc(ST.notice)+'</p>':'')+
 (ST.error?'<p class="afaq-gilded-admin-error" role="alert">'+esc(ST.error)+'</p>':'')+
 (ST.adminLoaded?'<form id="afaqGildedTitleForm">'+
 '<label>العنوان بالعربية<input type="text" name="arabic_title" maxlength="90" minlength="2" required value="'+esc(ar)+'" placeholder="أكاديمية آفاق التعليمية الشاملة للتميز الرقمي والتعليم الذكي"></label>'+
 '<label>العنوان بالإنجليزية<input type="text" name="english_title" maxlength="90" minlength="2" required dir="ltr" value="'+esc(en)+'" placeholder="Afaq Comprehensive Educational Academy for Digital Excellence and Smart Education"></label>'+
 '<p class="afaq-gilded-admin-hint">يُحفظ العنوانان كبيانات منفصلة. أحجام الخط والألوان والزخارف ثابتة للحفاظ على التصميم.</p>'+
 '<div class="afaq-gilded-admin-actions">'+
 '<button type="submit" class="afaq-gilded-admin-save"'+(ST.busy?' disabled':'')+'>💾 حفظ عنوان المنصة</button>'+
 '<button type="button" data-afaq-platform-title-refresh>تحديث من قاعدة البيانات</button>'+
 '<button type="button" data-afaq-platform-title-home>العودة إلى الصفحة الرئيسية</button>'+
 '</div></form>':
 '<div class="afaq-gilded-admin-loading">جارٍ استرجاع العنوان الحالي من قاعدة بيانات المنصة...</div>')+
 '</section></div>';
}
const earlierPanel=staffPanel;
staffPanel=function(...args){
 if(auth.section==='platform_title')return adminPage();
 return earlierPanel.apply(this,args);
};
async function fetchPublic(){
 try{
  const result=await hubCall('platform_title_public');
  if(result.title)ST.title={...ST.title,...normalizeLegacyTitle(result.title)};
  if(state.page==='home')render();
 }catch(err){console.warn('platform title public load:',err?.message||err)}
}
async function fetchAdmin(){
 if(!isSupervisor()||ST.loading)return;
 ST.loading=true;ST.error='';
 try{
  const result=await hubCall('platform_title_admin',{},auth.token);
  if(result.title)ST.title={...ST.title,...normalizeLegacyTitle(result.title)};
  ST.adminLoaded=true;
 }catch(err){ST.error='تعذر تحميل العنوان: '+(err.message||'خطأ غير معروف')}
 finally{
  ST.loading=false;
  if(state.page==='dashboard'&&auth.section==='platform_title')render();
 }
}
async function saveTitle(form){
 if(!isSupervisor()||ST.busy)return;
 const values=new FormData(form);
 const arabic_title=String(values.get('arabic_title')||'').trim();
 const english_title=String(values.get('english_title')||'').trim();
 if(arabicChars(arabic_title)<2||arabicChars(english_title)<2)
  return window.alert('الاسم بالعربية والإنجليزية مطلوب، وبحد أدنى حرفين لكل منهما.');
 if(arabic_title.length>90||english_title.length>90)
  return window.alert('الحد الأقصى لكل عنوان هو 90 حرفًا.');
 ST.busy=true;ST.error='';ST.notice='';
 try{
  const response=await hubCall('platform_title_save',{arabic_title,english_title},auth.token);
  ST.title={...ST.title,...response.title};
  ST.notice='✓ حُفظ الاسم العربي والإنجليزي. سيظهر التعديل في الصفحة الرئيسية فور الانتقال إليها.';
 }catch(err){ST.error='تعذر حفظ العنوان: '+(err.message||'خطأ غير معروف')}
 finally{
  ST.busy=false;
  if(state.page==='dashboard'&&auth.section==='platform_title')render();
 }
}
function openAdmin(){
 if(!isSupervisor())return;
 auth.section='platform_title';route('dashboard');
 if(!ST.adminLoaded)fetchAdmin();
}
function bind(){
 document.querySelectorAll('[data-afaq-platform-title-manage]').forEach(n=>n.addEventListener('click',openAdmin));
 document.getElementById('afaqGildedTitleForm')?.addEventListener('submit',ev=>{ev.preventDefault();saveTitle(ev.currentTarget)});
 document.querySelectorAll('[data-afaq-platform-title-refresh]').forEach(n=>n.addEventListener('click',fetchAdmin));
 document.querySelectorAll('[data-afaq-platform-title-home]').forEach(n=>n.addEventListener('click',()=>route('home')));
}
const earlierAttach=attach;
attach=function(...args){earlierAttach.apply(this,args);ensureTitleVisible();bind()};
const earlierLoad=hubLoadForTab;
hubLoadForTab=function(id,...args){
 if(id==='platform_title'){if(isSupervisor()&&!ST.adminLoaded)fetchAdmin();return}
 return earlierLoad.call(this,id,...args);
};
fetchPublic();
})();