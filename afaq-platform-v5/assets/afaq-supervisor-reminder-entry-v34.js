/* Afaq Math • supervisor dashboard reminder preview on signed-in homepage.
   The dedicated competition dashboard provides full add/delete controls. */
(function(){
 'use strict';
 if(typeof staffPanel!=='function')return;
 const originalStaffPanel=staffPanel;
 let cache=null,lastToken='',lastAt=0,loading=false,fetchError='',refreshTimer=null;
 const encode=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 function eligible(){return typeof auth!=='undefined'&&auth.user?.role==='supervisor'&&Boolean(auth.token)}
 async function fetchPreview(force=false){
  if(!eligible()||loading)return;
  const token=auth.token;
  if(token!==lastToken){cache=null;lastToken=token;lastAt=0}
  if(!force&&Date.now()-lastAt<45000)return;
  loading=true;
  try{
   const target=typeof COMPETITION_API==='string'?COMPETITION_API:
    'https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-contest-v2';
   const response=await fetch(target,{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
    body:JSON.stringify({action:'supervisor_reminders'}),cache:'no-store'
   });
   const data=await response.json();
   if(!response.ok||!data.ok)throw Error('تعذر استرجاع تذكيرات المسابقة');
   if(!eligible()||auth.token!==token)return;
   cache={reminders:data.reminders||[],pending:data.pending_approvals||0};
   fetchError='';
  }catch(err){fetchError=err.message||'تعذر اتصال التذكيرات'}finally{
   loading=false;lastAt=Date.now();
   if(eligible()&&auth.token===token&&typeof state!=='undefined'&&state.page==='dashboard')paintPreview();
  }
 }
 function previewMarkup(){
  const count=cache?.reminders?.length??null;
  const stage=cache?.reminders?.filter(x=>x.kind==='stage').length||0;
  const review=cache?.pending||0;
  const latest=(cache?.reminders||[]).slice(0,3);
  return '<section class="afaq-supervisor-entry-reminders" aria-label="تذكيرات مسابقة نجوم آفاق" dir="rtl">'+
   '<div class="afaq-supervisor-entry-header"><div><span>🔔 منبه المشرف</span>'+
   '<h3>تذكيرات مسابقة نجوم آفاق الرياضيات</h3>'+
   '<p>'+(count===null?'جارٍ تحميل تذكيراتك المحفوظة من النظام...':
     'لديك '+count+' تذكير معلّق، منها '+stage+' تنبيهًا عن إكمال الطلاب لجولات المسابقة.')+
   (review?' • توجد '+review+' نماذج تنتظر المراجعة والاعتماد.':'')+'</p></div>'+
   '<a class="afaq-supervisor-reminders-link" href="competition.html">مراجعة التذكيرات • إضافة أو حذف</a></div>'+
   (latest.length?'<div class="afaq-supervisor-entry-items">'+latest.map(x=>'<div><b>'+encode(x.kind==='stage'?'🏅':x.kind==='review'?'📋':'📝')+'</b>'+
   '<strong>'+encode(x.title)+'</strong></div>').join('')+'</div>':'')+
   (fetchError?'<small class="afaq-supervisor-entry-error">'+encode(fetchError)+'</small>':'')+
   '</section>';
 }
 // Background reminders must never replace the grade register, its inputs or its scroll containers.
 function paintPreview(){
  const panel=document.querySelector('#app .afaq-supervisor-entry-reminders');if(!panel)return;
  const template=document.createElement('template');template.innerHTML=previewMarkup();const next=template.content.firstElementChild;
  if(!next||panel.innerHTML===next.innerHTML)return;
  const register=document.querySelector('#app .of-page');
  const top=register?.getBoundingClientRect().top;
  panel.replaceChildren(...next.childNodes);
  // If new reminder cards alter the height above the visible register, keep it at the same screen position.
  if(register&&register.isConnected&&top<innerHeight){const delta=register.getBoundingClientRect().top-top;if(Math.abs(delta)>0.5)window.scrollBy({top:delta,left:0,behavior:'instant'})}
 }
 staffPanel=function(...args){
  const base=originalStaffPanel.apply(this,args);
  if(!eligible())return base;
  if(!cache||Date.now()-lastAt>=45000)fetchPreview();
  return previewMarkup()+base;
 };
 if(!refreshTimer)refreshTimer=setInterval(()=>{
  if(eligible()&&typeof state!=='undefined'&&state.page==='dashboard')fetchPreview();
 },60000);
})();
