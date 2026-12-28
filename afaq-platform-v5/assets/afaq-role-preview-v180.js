/* Actual role-specific academy screens in an isolated, read-only supervisor preview. */
(function(){
'use strict';
const roles=[
 ['supervisor','المشرف الرئيسي','⚙','واجهتك الإشرافية'],
 ['director','مدير مدرسة الحسين','🏫','لوحة المدير وصلاحيات الاطلاع'],
 ['deputy','مساعد مدير المدرسة','🏫','واجهة مساعد المدير'],
 ['supervisor_assistant','المشرف المساعد','🛠','اختصاصات الإشراف المساعد'],
 ['teacher','المعلم سعيد البريكي','📚','حساب المعلم 1MA4'],
 ['it_viewer','مشرف تقنية المعلومات','💻','لوحة المتابعة التقنية'],
 ['student','طالب الصف السادس','🎓','حساب طالب فعلي أو عضو في الجماعة'],
 ['parent','ولي الأمر','🤝','واجهة ولي أمر الطالب'],
 ['demo','طالب من صف آخر','📘','حساب تدريبي رمزي'],
 ['visitor','زائر','🌐','الواجهة العامة دون تسجيل دخول']
];
const labels=Object.fromEntries(roles.map(x=>[x[0],x[1]]));
const clubRoles={president:'الرئيس',vice_president:'نائب الرئيس',secretary:'أمين السر',relations:'مسؤول العلاقات',admin_one:'إداري (١)',admin_two:'إداري (٢)',member:'عضو'};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isPreview=!!window.AFAQ_ROLE_PREVIEW;
if(isPreview){
 const ctx=window.AFAQ_ROLE_PREVIEW;
 document.documentElement.classList.add('afaq176-child');
 let noticeTimer;
 window.AFAQ_PREVIEW_TOAST=function(message){let n=document.getElementById('afaq176-child-notice');if(!n){n=document.createElement('div');n.id='afaq176-child-notice';n.setAttribute('role','status');document.body.append(n)}n.textContent=message;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.remove(),3500)};
 function enter(){
  const end=Date.now()+22000;
  const timer=setInterval(()=>{
   if(ctx.role==='visitor'||ctx.role==='parent'||(typeof auth!=='undefined'&&auth.user?.role===ctx.role)){
    clearInterval(timer);
    if(ctx.role==='visitor'){route('visitor')}
    else if(ctx.role==='parent'){route('parent');if(typeof hubLoadParent==='function'&&!hub.parentProfile)void hubLoadParent()}
    else if(ctx.role==='teacher'&&typeof window.afaqEnterTeacherWorkspace==='function'){window.afaqEnterTeacherWorkspace('overview')}
    else{auth.section='overview';route('dashboard')}
    if(ctx.entry==='club'&&typeof ac24Open==='function'){route('home');ac24Open()}
    if(ctx.entry==='results'&&ctx.role==='student'){
     route('home');
     const badge=document.createElement('aside');badge.className='afaq180-preview-notice';badge.setAttribute('role','status');badge.textContent='محاكاة اطلاع الطالب بعد النشر — لا تُغيّر حالة النتائج الفعلية';document.body.append(badge);
     const openResult=()=>{const b=document.querySelector('[data-afaq117-result="100"]');if(b){b.click();return true}return false};
     if(!openResult()){let tries=0;const wait=setInterval(()=>{if(openResult()||++tries>40)clearInterval(wait)},100)}
    }
    return;
   }
   if(Date.now()>end){clearInterval(timer);window.AFAQ_PREVIEW_TOAST('لم تكتمل معاينة الحساب ؛ أغلق المعاينة وحاول مرة أخرى.')}
  },100);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',enter,{once:true});else enter();
 return;
}
const endpoint='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-role-preview-v176';
const can=()=>typeof auth!=='undefined'&&!!auth.token&&auth.user?.role==='supervisor';
let dlg=null,active=null,data=null,entry='account',selected='',sourceClub=false,loadId=0,previewJump=false;
const $=id=>document.getElementById(id);
async function request(payload){
 if(!can())return {status:403,body:{ok:false,error:'supervisor_only'}};
 const token=auth.token;
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(payload),cache:'no-store'});
 let body;try{body=await response.json()}catch{body={ok:false,error:'preview_unavailable'}}
 if(!can()||auth.token!==token)return {status:403,body:{ok:false,error:'supervisor_only'}};
 return {status:response.status,body};
}
const no=()=>({status:403,body:{ok:false,error:'preview_read_only'}});
window.afaqRolePreviewContext=()=>can()&&active?{id:active.id,role:active.target.role,entry:active.entry}:null;
window.afaqRolePreviewRead=async(id,slug,action,params)=>{
 const a=active;if(!can()||!a||a.id!==id)return no();
 try{
  const r=await request({action:'read',endpoint:slug,read_action:action,target:a.target,params,simulate_results:a.entry==='results'&&a.target.role==='student'});
  if(!active||active.id!==id)return no();return r;
 }catch{return {status:503,body:{ok:false,error:'preview_unavailable'}}}
};
window.afaqRolePreviewClose=id=>{if(active?.id===id)close()};
function chooseRole(role){
 if(!can()||!data)return;
 selected=role;
 if(role==='supervisor'||role==='visitor'){start({role},labels[role]);return}
 if(role==='teacher'){if(data.teacher_available)start({role},'المعلم سعيد البريكي — 1MA4');return}
 if(role==='student'||role==='parent'||role==='demo'||role==='it_viewer'){showTargets(role);return}
 const rows=data.accounts.filter(x=>x.role===role);
 if(rows.length===1){start({role,username:rows[0].username,grade:rows[0].grade},labels[role]);return}
 showTargets(role);
}
function showTargets(role){
 const el=$('afaq176-targets');if(!el)return;
 const students=role==='student'||role==='parent';
 let rows=students?data.students.slice():data.accounts.filter(x=>x.role===role);
 if(students&&entry==='club')rows.sort((a,b)=>Number(!!b.club_role)-Number(!!a.club_role));
 const option=(x,i)=>students?'<option value="'+i+'">'+esc((x.club_role?'['+(clubRoles[x.club_role]||x.club_role)+'] ':'')+x.name+' — '+x.class_name+' / '+x.serial_no)+'</option>':'<option value="'+i+'">'+esc((role==='demo'?'الصف '+x.grade+' — ':'')+x.username)+'</option>';
 el.hidden=false;el.innerHTML='<h3>اختر الحساب — '+esc(labels[role])+'</h3>'+
 (students?'<input type="search" id="afaq176-search" placeholder="ابحث عن اسم الطالب أو الشعبة أو منصبه في الجماعة" aria-label="بحث عن الطالب">':'')+
 '<div class="afaq176-target-row"><select id="afaq176-select" aria-label="اختر الحساب">'+rows.map(option).join('')+'</select><button type="button" id="afaq176-launch" '+(!rows.length?'disabled':'')+'>فتح المعاينة</button></div><small>لا تحتاج إلى الرقم السري لهذا الحساب ؛ ستظل في حساب المشرف الرئيسي.</small>';
 const select=$('afaq176-select'),launch=$('afaq176-launch'),search=$('afaq176-search');
 if(search)search.addEventListener('input',()=>{const q=search.value.trim().toLocaleLowerCase('ar');select.innerHTML=rows.map((x,i)=>[x,i]).filter(([x])=>[x.name,x.class_name,x.serial_no,clubRoles[x.club_role]].some(v=>String(v||'').toLocaleLowerCase('ar').includes(q))).map(([x,i])=>option(x,i)).join('');launch.disabled=!select.options.length});
 launch.addEventListener('click',()=>{const row=rows[Number(select.value)];if(!row)return;
  if(students)start({role,student_id:row.student_id},labels[role]+' — '+row.name+(row.club_role?' • '+(clubRoles[row.club_role]||row.club_role):''));
  else start({role,username:row.username,grade:row.grade},labels[role]+' — '+(row.grade?'الصف '+row.grade+' • ':'')+row.username)
 });
 el.scrollIntoView({block:'nearest',behavior:'smooth'});
}
function displayRoles(){
 const grid=$('afaq176-roles');if(!grid||!data)return;
 const has=role=>role==='supervisor'||role==='visitor'||(role==='teacher'&&data.teacher_available)||(['student','parent'].includes(role)&&data.students.length>0)||data.accounts.some(x=>x.role===role);
 grid.innerHTML=roles.filter(x=>entry!=='results'||x[0]==='student').map(([role,label,icon,desc])=>'<button type="button" data-afaq176-role="'+role+'" '+(!has(role)?'disabled':'')+'><span aria-hidden="true">'+icon+'</span><strong>'+esc(label)+'</strong><small>'+esc(desc)+(!has(role)?' — غير مفعّل':'')+'</small></button>').join('');
}
function setEntry(value){
 entry=value==='club'?'club':value==='results'?'results':'account';
 $('afaq176-mode').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.afaq176Mode===entry)));
 if(data){displayRoles();if(entry==='results')chooseRole('student');else{selected='';$('afaq176-targets').hidden=true;}}
}
function start(target,title){
 if(!can()||!dlg?.open)return;
 active=null;const old=$('afaq176-frame');if(old)old.remove();
 const chosen={...target};active={id:crypto.randomUUID(),target:chosen,title,entry};
 $('afaq176-picker').hidden=true;$('afaq176-view').hidden=false;$('afaq176-view-title').textContent=title;
 $('afaq176-view-mode').textContent=entry==='club'?'معاينة بوابة الجماعة':entry==='results'?'محاكاة إتاحة النتائج — لم تُنشر فعليًا':'معاينة واجهة الحساب';
 const frame=document.createElement('iframe');frame.id='afaq176-frame';frame.title='معاينة '+title;
 frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-modals');
 frame.src='index.html?role_preview=1'+(chosen.role==='teacher'?'&teacher=1':'')+'&v=180#home';
 $('afaq176-frame-host').replaceChildren(frame);
}
function back(){
 active=null;$('afaq176-frame')?.remove();$('afaq176-view').hidden=true;$('afaq176-picker').hidden=false;$('afaq176-targets').hidden=true;selected='';displayRoles()
}
function close(){
 active=null;loadId++;$('afaq176-frame')?.remove();if(dlg?.open)dlg.close();
 if(sourceClub&&can()){sourceClub=false;try{ac24Open()}catch{}}
}
function ensureDialog(){
 if(dlg)return;
 dlg=document.createElement('dialog');dlg.id='afaq176-dialog';dlg.dir='rtl';dlg.setAttribute('aria-labelledby','afaq176-dialog-title');
 dlg.innerHTML='<header class="afaq176-head"><div><h2 id="afaq176-dialog-title">معاينة الأدوار والحسابات</h2><p>اطّلع على الأكاديمية بالصفة التي تختارها دون تسجيل خروجك من حساب المشرف.</p></div><button type="button" data-afaq176-close aria-label="إغلاق المعاينة">×</button></header>'+
 '<section id="afaq176-picker"><div id="afaq176-mode" class="afaq176-mode"><button type="button" data-afaq176-mode="account" aria-pressed="true">واجهة الحساب</button><button type="button" data-afaq176-mode="club" aria-pressed="false">بوابة جماعة آفاق</button><button type="button" data-afaq176-mode="results" aria-pressed="false">معاينة نتائج الطالب بعد النشر</button></div>'+
 '<p class="afaq176-read-note">معاينة للقراءة فقط : لا تُحفظ التعديلات ولا تعتمد الدرجات نيابةً عن الحساب المعروض.</p><p id="afaq176-load" role="status"></p><div id="afaq176-roles"></div><section id="afaq176-targets" hidden></section></section>'+
 '<section id="afaq176-view" hidden><div class="afaq176-viewbar"><div><span id="afaq176-view-mode"></span><strong id="afaq176-view-title"></strong></div><span class="afaq176-read-badge">معاينة فقط</span><button type="button" data-afaq176-back>اختيار دور آخر</button><button type="button" data-afaq176-close>العودة إلى حساب المشرف</button></div><div id="afaq176-frame-host"></div></section>';
 document.body.append(dlg);
 dlg.addEventListener('click',ev=>{
  const closeBtn=ev.target.closest('[data-afaq176-close]');if(closeBtn){close();return}
  if(ev.target.closest('[data-afaq176-back]')){back();return}
  const mode=ev.target.closest('[data-afaq176-mode]');if(mode){setEntry(mode.dataset.afaq176Mode);return}
  const role=ev.target.closest('[data-afaq176-role]');if(role)chooseRole(role.dataset.afaq176Role);
 });
 dlg.addEventListener('cancel',ev=>{ev.preventDefault();close()});
 dlg.addEventListener('close',()=>{active=null;$('afaq176-frame')?.remove()});
}
async function open(from='account'){
 if(!can())return;ensureDialog();if(dlg.open)return;
 sourceClub=from==='club'&&!!$('afaqClubDialog')?.open;if(sourceClub)$('afaqClubDialog').close();
 active=null;selected='';data=null;$('afaq176-picker').hidden=false;$('afaq176-view').hidden=true;$('afaq176-targets').hidden=true;$('afaq176-roles').innerHTML='';$('afaq176-load').textContent='جاري تحميل الأدوار والحسابات المفعّلة…';
 setEntry(from);dlg.showModal();const n=++loadId;
 try{const r=await request({action:'options'});if(n!==loadId||!dlg.open)return;if(!r.body.ok)throw Error('تعذر جلب الحسابات المفعّلة. تأكد من تسجيل دخول المشرف الرئيسي.');data=r.body;$('afaq176-load').textContent=entry==='results'?'اختر طالبًا لمشاهدة نتائجه الفعلية كما ستظهر بعد النشر ، دون إتاحتها للطلاب .':'اختر الدور الذي تريد رؤية واجهته.';displayRoles();if(entry==='results')chooseRole('student')}
 catch(e){if(n===loadId&&dlg.open)$('afaq176-load').textContent=e.message||'تعذّر تحميل الأدوار ؛ أغلق النافذة وحاول مجددًا.'}
}
function button(){return '<button type="button" class="afaq176-open" data-afaq176-open="account">🎭 معاينة الأدوار</button>'}
function resultButton(){return '<button type="button" class="afaq176-open afaq180-preview-button" data-afaq176-open="results">🏅 معاينة نتائج طالب بعد النشر</button>'}
function mount(){
 const actions=document.querySelector('header.topbar .header-actions');
 if(actions){let b=actions.querySelector('[data-afaq176-open]');if(can()&&!b)actions.insertAdjacentHTML('afterbegin',button());else if(!can()&&b)b.remove()}
 if(!can()&&dlg?.open)close();
 if(can()&&!previewJump&&new URLSearchParams(location.search).get('student_results_preview')==='1'){previewJump=true;setTimeout(()=>void open('results'),0);}
}
if(typeof render==='function'){const previous=render;render=function(...args){const r=previous.apply(this,args);mount();return r}}
if(typeof ac24ModalContent==='function'){const old=ac24ModalContent;ac24ModalContent=function(...args){const html=old.apply(this,args);return can()?html.replace('<button type="button" data-ac24-admin>فتح إدارة الجماعة الطلابية</button>','<button type="button" data-ac24-admin>فتح إدارة الجماعة الطلابية</button><button class="afaq176-open" type="button" data-afaq176-open="club">معاينة الجماعة بأي دور</button>'):html}}
if(typeof staffPanel==='function'){const old=staffPanel;staffPanel=function(...args){const html=old.apply(this,args);return can()&&auth.section==='overview'?'<section class="afaq176-supervisor-card"><div><strong>معاينة الأدوار والحسابات</strong><p>شاهد الواجهة الفعلية للمدير والمعلم والمشرف المساعد والطلاب دون تغيير حسابك.</p></div>'+'<div class="afaq180-role-buttons">'+button()+resultButton()+'</div></section>'+html:html}}
document.addEventListener('click',ev=>{const b=ev.target.closest?.('[data-afaq176-open]');if(b&&can()){ev.preventDefault();void open(b.dataset.afaq176Open)}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
