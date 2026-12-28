/* V170 — server-enforced final examination release, independent approval and publication. */
(function(){
'use strict';
if(typeof auth==='undefined'||typeof staffPanel!=='function')return;
const api='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/';
const isDirector=()=>auth.user?.role==='director'&&auth.user?.username==='director';
const isManager=()=>auth.user?.role==='supervisor'||(auth.user?.role==='teacher'&&String(auth.user?.username||'').toUpperCase()==='1MA4');
const eligible=()=>!!auth.token&&(isDirector()||isManager());
let ctx='',current=null,busy=false,message='',requestId=0,last=0,publicBusy=false,publicLast=0;
const escap=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function reset(){if(ctx!==auth.token){ctx=auth.token||'';current=null;busy=false;message='';requestId++;last=0}}
function panel(){return '<section class="v170-release" id="afaq170-release" dir="rtl"><h2>اعتماد نتائج الفصل الدراسي الأول والتحكم في ظهورها</h2><p>رياضيات السادس / ٤ ، ٥ ، ٦ — العام ٢٠٢٦ / ٢٠٢٧</p><div data-v170-content aria-live="polite">جارٍ التحقق من حالة النشر …</div></section>'}
function paint(){
 const el=document.querySelector('[data-v170-content]');if(!el||!eligible())return;
 if(!current){el.innerHTML='<p>'+escap(message||'جارٍ التحقق من حالة النشر …')+'</p><button type="button" data-v170-refresh '+(busy?'disabled':'')+'>تحديث الحالة</button>';return}
 const s=current,approved=s.director_approved===true,released=s.released===true,after=Date.parse(s.server_now)>=Date.parse(s.approval_not_before);
 const status=released?'النتائج ظاهرة للطلاب وأولياء الأمور':approved?'معتمدة — محجوبة حتى تفعيل النشر':'محجوبة — بانتظار اعتماد مدير المدرسة';
 el.innerHTML='<div class="v170-state '+(released?'v170-open':'v170-closed')+'"><strong>'+status+'</strong><span>الاختبار النهائي من ٤٠ والمجموع من ١٠٠</span></div><p>نتائج الأعمال الفصلية من ٦٠ تبقى متاحة حسب صلاحيات الطالب وولي الأمر . لا يتم النشر تلقائيًا عند حلول ٣٠ ديسمبر ٢٠٢٦ .</p>'+
 '<div class="v170-steps"><div><b>اعتماد المدير</b><span>'+ (approved?'تم الاعتماد':'غير معتمدة')+'</span></div><div><b>ظهور النتائج</b><span>'+ (released?'مفعّل':'متوقف')+'</span></div></div>'+
 (isDirector()?'<p>'+(!s.can_approve?'يلزم إذن الاطلاع على الدرجات من المعلم أو المشرف .':!after?'يمكن الاعتماد اعتبارًا من ٣٠ ديسمبر ٢٠٢٦ بتوقيت عُمان .':approved?'تم اعتماد الإتاحة ؛ يختار المعلم أو المشرف وقت النشر .':'اعتماد الإتاحة لا ينشر النتائج بنفسه .')+'</p><button type="button" data-v170-approve '+(busy||!s.can_approve||!after||approved?'disabled':'')+'>اعتماد إتاحة نتائج النهائي</button>':
 '<p>يمكنك إخفاء النتائج في أي وقت ، ولا يمكن إظهارها قبل اعتماد المدير .</p><div class="v170-buttons"><button type="button" data-v170-visibility="true" '+(busy||!s.can_change||!approved||released?'disabled':'')+'>إظهار النتائج للطلاب وأولياء الأمور</button><button type="button" class="v170-hide" data-v170-visibility="false" '+(busy||!s.can_change||!released?'disabled':'')+'>إخفاء النتائج</button></div>')+
 '<button type="button" class="v170-refresh" data-v170-refresh '+(busy?'disabled':'')+'>تحديث الحالة</button>'+(message?'<p role="status">'+escap(message)+'</p>':'');
}
async function run(action='final_release_status',extra={}){
 reset();if(!eligible()||busy)return;
 busy=true;message='';paint();const id=++requestId,t=ctx;
 try{
 const r=await fetch(api+'afaq-director-access',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({action,...extra})});
 const j=await r.json();if(t!==auth.token||id!==requestId)return;
 if(!r.ok||!j.ok)throw Error(j.error||'unavailable');
 current=j;last=Date.now();if(action!=='final_release_status'){message='تم حفظ الحالة في الخادم .';publicLast=0;void refreshPublic()}
 }catch(e){if(t!==auth.token||id!==requestId)return;message=({approval_too_early:'لم يحل موعد الاعتماد بعد .',director_approval_required:'يتطلب النشر اعتماد مدير المدرسة أولًا .',release_state_changed:'تغيرت الحالة ؛ اضغط تحديث الحالة .',forbidden:'لا يملك هذا الحساب الإذن المطلوب .'})[e.message]||'تعذّر التحقق من الحالة ، لم يتم تأكيد أي تغيير .' ;if(action==='final_release_status')current=null;}
 finally{if(t===auth.token&&id===requestId){busy=false;paint();}}
}
async function refreshPublic(){
 const labels=document.querySelectorAll('[data-v170-release-label]');if(!labels.length||publicBusy||Date.now()-publicLast<15000)return;
 publicBusy=true;publicLast=Date.now();
 try{const r=await fetch(api+'afaq-official-math-2026',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'public_term1_summary'})});const j=await r.json();window.__afaq170Published=r.ok&&j.ok&&j.released===true}
 catch{window.__afaq170Published=false}
 finally{publicBusy=false;updateLabels()}
}
function updateLabels(){document.querySelectorAll('[data-v170-release-label]').forEach(el=>{el.textContent=window.__afaq170Published?'متاحة للحسابات المصرّح لها':'🔒 بانتظار الاعتماد والنشر';el.closest('button')?.classList.toggle('v170-result-locked',!window.__afaq170Published)})}
const old=staffPanel;
staffPanel=function(...args){reset();const html=old.apply(this,args);return eligible()&&auth.section==='overview'&&typeof html==='string'&&!html.includes('id="afaq170-release"')?panel()+html:html};
const oldRender=render;render=function(...args){reset();const result=oldRender.apply(this,args);if(document.querySelector('#afaq170-release')){paint();if(!busy&&(!last||Date.now()-last>15000))void run();if(new URLSearchParams(location.search).get('final_release')==='1'&&!window.__afaq170Jump){window.__afaq170Jump=true;setTimeout(()=>document.querySelector('#afaq170-release')?.scrollIntoView({block:'start'}),100)}}updateLabels();void refreshPublic();return result};
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-v170-approve],[data-v170-visibility],[data-v170-refresh]');if(!b||!b.closest('#afaq170-release')||!eligible()||busy)return;
 if(b.hasAttribute('data-v170-refresh'))void run();
 else if(b.hasAttribute('data-v170-approve')&&isDirector()&&confirm('اعتماد إتاحة درجات النهائي لهذه الشعب ؟ ستظل محجوبة حتى يختار المعلم أو المشرف النشر .'))void run('final_release_approve');
 else if(b.hasAttribute('data-v170-visibility')&&isManager()){const visible=b.dataset.v170Visibility==='true';if(!visible||confirm('إظهار درجات النهائي من ٤٠ والمجموع من ١٠٠ لأصحاب الحسابات المصرح لهم ؟'))void run('final_release_visibility',{visible})}
});
setInterval(()=>{reset();if(!document.hidden){if(document.querySelector('#afaq170-release')&&!busy)void run();void refreshPublic()}},20000);
if(typeof state!=='undefined')render();
})();