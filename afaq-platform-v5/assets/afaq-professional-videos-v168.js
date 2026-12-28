/* V168 — private professional video library, authorized per request on server. */
(function(){
'use strict';
if(typeof auth==='undefined'||typeof staffPanel!=='function')return;
const allowed=['teacher','supervisor','supervisor_assistant','director'];
const allowedRole=()=>!!auth.token&&allowed.includes(auth.user?.role);
const owner=()=>allowedRole()&&auth.user.role==='teacher';
const origin='https://xcwuwflggiwkehzquugz.supabase.co';
const API=origin+'/functions/v1/afaq-professional-videos';
const videos=[
 {id:1,title:'أكاديمية آفاق التعليمية الشاملة',desc:'منظومة الأكاديمية ومسارات التعلّم والإدارة.',duration:'٠:٥٧',file:'01_أكاديمية_آفاق_التعليمية_الشاملة.mp4'},
 {id:2,title:'رصد الدرجات والمستويات المعرفية',desc:'آلية الرصد والتصنيف بالألوان والمنحنيات الوصفية.',duration:'١:٠١',file:'02_رصد_الدرجات_والمستويات_المعرفية.mp4'},
 {id:3,title:'الملف المهني وأهداف إجادة',desc:'الخطط والشواهد والأعمال المهنية وربطها بإجادة.',duration:'١:٠٠',file:'03_الملف_المهني_وأهداف_إجادة.mp4'},
 {id:4,title:'مبادرات الأستاذ سعيد البريكي',desc:'نماذج من المبادرات التعليمية والعلمية للأكاديمية.',duration:'١:٠٠',file:'04_مبادرات_الأستاذ_سعيد_البريكي.mp4'}
];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function markup(){
 if(!allowedRole())return '';
 return '<section class="av168-panel" id="afaq-professional-videos" dir="rtl" aria-labelledby="av168-title"><header class="av168-header"><img src="assets/afaq-math-mark.svg?v=153" alt="شعار الأكاديمية" width="64" height="64"><div><h2 id="av168-title">الفيديوهات التعريفية لأكاديمية آفاق</h2><p>الإعداد والإشراف : الأستاذ سعيد بن جمعة بن عبدالله البريكي</p></div><span class="av168-access">'+(owner()?'مشاهدة وتنزيل':'اطلاع ومشاهدة')+'</span></header><div class="av168-grid">'+videos.map(v=>'<article class="av168-card"><button class="av168-thumb" type="button" data-av168-play="'+v.id+'" aria-label="تشغيل '+esc(v.title)+'"><span class="av168-play" aria-hidden="true">▶</span><span class="av168-duration">'+esc(v.duration)+'</span></button><div class="av168-content"><h3>'+esc(v.title)+'</h3><p>'+esc(v.desc)+'</p><div class="av168-actions"><button class="av168-main" type="button" data-av168-play="'+v.id+'">مشاهدة الفيديو</button>'+(owner()?'<button class="av168-secondary" type="button" data-av168-download="'+v.id+'">تنزيل MP4</button>':'')+'</div></div></article>').join('')+'</div><p class="av168-status" aria-live="polite"></p></section>';
}
const previous=staffPanel;
staffPanel=function(...args){const base=previous.apply(this,args);return allowedRole()&&auth.section==='overview'&&typeof base==='string'&&!base.includes('id="afaq-professional-videos"')?markup()+base:base;};
function status(message){const el=document.querySelector('#afaq-professional-videos .av168-status');if(el)el.textContent=message}
async function signed(id,action,token){
 const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({id,action}),cache:'no-store'});
 const data=await r.json().catch(()=>({}));if(token!==auth.token||!allowedRole())throw Error('session_changed');
 if(!r.ok||!data.ok||data.id!==id)throw Error(r.status===403?'forbidden':'unavailable');
 const u=new URL(data.url);if(u.protocol!=='https:'||u.origin!==origin||!u.pathname.startsWith('/storage/v1/object/sign/afaq-professional-videos/'))throw Error('invalid_url');
 return u.href;
}
const msg=e=>e.message==='forbidden'?'انتهت صلاحية الجلسة أو لا تملك الإذن . سجّل الدخول مجددًا .':e.message==='session_changed'?'تغيّرت جلسة الدخول .':'تعذّر فتح الفيديو ؛ تحقّق من الاتصال وحاول مرة أخرى .';
let dlg=null,viewerToken=null;
function close(){
 const el=dlg;dlg=null;viewerToken=null;
 if(el){const v=el.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load()}if(el.open&&typeof el.close==='function')el.close();el.remove()}
}
async function play(id){
 if(!allowedRole())return;const v=videos.find(x=>x.id===id);if(!v)return;
 close();const token=auth.token;viewerToken=token;
 const box=document.createElement('dialog');box.className='av168-dialog';box.setAttribute('dir','rtl');box.setAttribute('aria-label',v.title);
 box.innerHTML='<div class="av168-dialog-head"><h3>'+esc(v.title)+'</h3><button class="av168-close" type="button" aria-label="إغلاق الفيديو">×</button></div><video playsinline controls preload="none" controlslist="nodownload noremoteplayback" disablepictureinpicture aria-label="'+esc(v.title)+'"></video><p class="av168-player-info" role="status">جارٍ التحقق من الصلاحية وفتح الفيديو …</p>';
 dlg=box;document.body.append(box);box.querySelector('.av168-close').addEventListener('click',close);box.addEventListener('cancel',ev=>{ev.preventDefault();close()});box.addEventListener('close',()=>{if(dlg===box)close()});
 if(typeof box.showModal==='function')box.showModal();else box.setAttribute('open','');
 const info=box.querySelector('.av168-player-info'),player=box.querySelector('video');
 try{const url=await signed(id,'play',token);if(dlg!==box||token!==auth.token)return;player.src=url;player.addEventListener('error',()=>{if(dlg===box)info.textContent='تعذّر تشغيل الفيديو . أغلق المشغّل وحاول مجددًا للحصول على رابط جديد .'});info.textContent='شغّل الفيديو من زر التشغيل . الرابط مؤقت ويُجدّد عند إعادة فتح المشغّل .';player.play().catch(()=>{});}
 catch(e){if(dlg===box)info.textContent=msg(e)}
}
async function download(id,b){
 if(!owner())return;const v=videos.find(x=>x.id===id);if(!v)return;const token=auth.token;b.disabled=true;status('جارٍ تجهيز نسخة MP4 للتنزيل …');
 try{const url=await signed(id,'download',token);if(!owner()||auth.token!==token)return;const a=document.createElement('a');a.href=url;a.download=v.file;a.rel='noopener noreferrer';document.body.append(a);a.click();a.remove();status('تم تجهيز طلب التنزيل . راجع قائمة التنزيلات في المتصفح .')}
 catch(e){status(msg(e))}finally{if(b.isConnected)b.disabled=false}
}
document.addEventListener('click',ev=>{const b=ev.target.closest?.('#afaq-professional-videos [data-av168-play],#afaq-professional-videos [data-av168-download]');if(!b||!allowedRole())return;if(b.hasAttribute('data-av168-play'))void play(Number(b.dataset.av168Play));else void download(Number(b.dataset.av168Download),b);});
const prevRender=typeof render==='function'?render:null;
if(prevRender){render=function(...args){if(dlg&&(!allowedRole()||auth.token!==viewerToken||state.page!=='dashboard'||auth.section!=='overview'))close();return prevRender.apply(this,args)}}
if(typeof state!=='undefined'&&state.page==='dashboard'&&allowedRole()&&auth.section==='overview'&&typeof render==='function')render();
})();