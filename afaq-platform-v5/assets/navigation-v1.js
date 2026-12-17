'use strict';
/* V5 navigation: install after every page renderer. Never persist auth tokens or private data. */
(function(){
 const KEY='afaqNavigationV2',SESSION='nav-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 let ready=false,restoring=false,position=0,entries=[],accountEpoch=0,lastToken=auth.token||'',backPending=false;
 const str=v=>String(v??'');
 const safePage=p=>typeof p==='string'&&/^[a-z0-9_-]{1,80}$/i.test(p);
 const signedIn=()=>!!auth.user&&!!auth.token;
 function epoch(){const t=auth.token||'';if(t!==lastToken){lastToken=t;accountEpoch++;}return accountEpoch;}
 function view(){
  const page=str(state.page||'home'),next={page};
  const currentEpoch=epoch();
  if(page==='dashboard'){
   next.section=str(auth.section||'overview');next.accountEpoch=currentEpoch;
   if(next.section==='staff_hub'&&typeof ssState!=='undefined')next.staffTab=str(ssState.tab||'');
   if(next.section==='companion_register'&&typeof cpState!=='undefined')next.companionTab=str(cpState.tab||'');
   if(typeof window.afaqTeacherNavigationView==='function')next.teaching=window.afaqTeacherNavigationView();
  }else if(page==='grade'){next.grade=state.grade;next.unit=state.lessonUnit;}
  else if(page==='library'){next.libraryTab=str(state.libraryTab||'history');if(typeof hub!=='undefined')next.hubLibrary=str(hub.libraryCat||'');}
  else if(page==='fun'&&typeof hub!=='undefined')next.hubFun=str(hub.funCat||'');
  if(typeof window.afaqAcademyNavigationView==='function'){const filter=window.afaqAcademyNavigationView();if(filter)next.academySection=filter;}
  return next;
 }
 const signature=x=>JSON.stringify(x||{});
 const stateFor=(v,i)=>({[KEY]:{session:SESSION,index:i,view:v}});
 const urlFor=v=>'#'+encodeURIComponent(v.page||'home');
 function remember(){
  if(!ready||restoring)return;
  const next=view();
  if(signature(next)===signature(entries[position]))return;
  entries=entries.slice(0,position+1);entries.push(next);position=entries.length-1;
  try{history.pushState(stateFor(next,position),'',urlFor(next))}catch(err){console.warn('Afaq navigation:',err.message)}
 }
 function paint(){
  const app=document.getElementById('app');if(!app)return;
  app.querySelectorAll(':scope > .afaq-nav-toolbar').forEach(n=>n.remove());
  if(state.page==='home'&&position===0)return;
  const bar=document.createElement('nav');bar.className='afaq-nav-toolbar';bar.setAttribute('aria-label','التنقل بين صفحات آفاق');
  const teacherView=state.page==='dashboard'&&(auth.user?.role==='teacher'||window.afaqTeacherNavigationView?.()===true);
  bar.innerHTML='<div class="afaq-nav-actions"><button type="button" id="afaqNavBack" '+(position===0&&state.page==='home'?'disabled':'')+'>❮ الصفحة السابقة</button>'+
   '<button type="button" id="afaqNavDashboard">'+(signedIn()?(teacherView?'⌂ لوحة المعلم الرئيسية':'حسابي'):'⌂ الصفحة الرئيسية')+'</button>'+
   (signedIn()?'<button type="button" id="afaqNavHome">⌂ الصفحة الرئيسية</button>':'')+'</div>'+(teacherView?'':'<small>يمكنك أيضًا الضغط على Backspace خارج حقول الكتابة.</small>');
  app.prepend(bar);
  bar.querySelector('#afaqNavBack')?.addEventListener('click',goBack);
  bar.querySelector('#afaqNavDashboard')?.addEventListener('click',()=>signedIn()?goDashboard():route('home'));
  bar.querySelector('#afaqNavHome')?.addEventListener('click',()=>route('home'));
 }
 function goDashboard(){if(!signedIn()){route('home');return;}auth.section='overview';route('dashboard');}
 function goBack(){
  if(backPending||restoring)return;
  if(position>0){backPending=true;history.back();return;}
  if(state.page==='dashboard'&&signedIn()&&auth.section!=='overview'){goDashboard();return;}
  if(state.page!=='home')route('home');
 }
 function restore(saved,sameSession){
  if(!saved||!safePage(saved.page))saved={page:'home'};
  restoring=true;
  try{
   const currentEpoch=epoch();state.page=saved.page;
   if(saved.page==='dashboard'){
    const authorized=sameSession&&signedIn()&&saved.accountEpoch===currentEpoch;
    if(!signedIn())state.page='home';
    else{
     auth.section=authorized?str(saved.section||'overview'):'overview';
     if(typeof window.afaqRestoreTeacherNavigation==='function')window.afaqRestoreTeacherNavigation(authorized&&saved.teaching===true);
     if(authorized&&saved.section==='staff_hub'&&typeof ssState!=='undefined'&&saved.staffTab)ssState.tab=saved.staffTab;
     if(authorized&&saved.section==='companion_register'&&typeof cpState!=='undefined'&&saved.companionTab)cpState.tab=saved.companionTab;
    }
   }else if(saved.page==='grade'){
    if(Number.isInteger(saved.grade)&&saved.grade>=1&&saved.grade<=12)state.grade=saved.grade;
    if(Number.isInteger(saved.unit)&&saved.unit>=0)state.lessonUnit=saved.unit;
   }else if(saved.page==='library'){
    if(saved.libraryTab)state.libraryTab=saved.libraryTab;
    if(typeof hub!=='undefined'&&saved.hubLibrary)hub.libraryCat=saved.hubLibrary;
   }else if(saved.page==='fun'&&typeof hub!=='undefined'&&saved.hubFun)hub.funCat=saved.hubFun;
   if(typeof window.afaqRestoreAcademyNavigation==='function')window.afaqRestoreAcademyNavigation(saved.academySection);
   render();
   if(state.page==='dashboard'&&signedIn()&&typeof hubLoadForTab==='function')hubLoadForTab(auth.section||'overview');
   window.scrollTo({top:0,behavior:'auto'});
  }finally{restoring=false;backPending=false;}
 }
 function editable(node){
  return !!node&&(node.isContentEditable||['input','textarea','select'].includes(str(node.tagName).toLowerCase())||!!node.closest?.('[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="combobox"],[role="spinbutton"]'));
 }
 window.addEventListener('keydown',event=>{
  if(event.key!=='Backspace'||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.isComposing||event.repeat)return;
  if(editable(event.target)||document.querySelector('dialog[open],[aria-modal="true"]:not([hidden])'))return;
  if(position>0||state.page!=='home'){event.preventDefault();goBack();}
 });
 window.addEventListener('popstate',event=>{
  backPending=false;const nav=event.state?.[KEY];
  if(nav&&safePage(nav.view?.page)&&nav.session===SESSION&&Number.isInteger(nav.index)&&entries[nav.index]){
   position=nav.index;restore(nav.view,true);
   const current=view();entries[position]=current;try{history.replaceState(stateFor(current,position),'',urlFor(current))}catch{};return;
  }
  /* Entries before this document was loaded have no trusted account context.
     Preserve public deep links, but do not restore private dashboard subpages. */
  let page='home';try{const raw=decodeURIComponent(location.hash.slice(1));if(safePage(raw))page=raw;}catch{}
  restore({page},false);entries=[view()];position=0;
  try{history.replaceState(stateFor(entries[0],0),'',urlFor(entries[0]))}catch{};paint();
 });
 const priorRender=render;
 render=function(...args){const result=priorRender.apply(this,args);remember();paint();return result;};
 route=function(page,scroll=true){if(!safePage(page))return;state.page=page;render();if(scroll)window.scrollTo({top:0,behavior:'smooth'});};
 if(typeof v4Navigate==='function')v4Navigate=function(page){route(page)};
 entries=[view()];position=0;
 try{history.replaceState(stateFor(entries[0],0),'',urlFor(entries[0]))}catch{}
 ready=true;paint();
 window.afaqNavigation={goBack,goDashboard,view};
})();