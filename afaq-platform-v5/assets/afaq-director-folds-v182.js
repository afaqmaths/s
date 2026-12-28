/* V182 — director-only, presentation-only collapsible reports; no access or score changes. */
(function(){
'use strict';
const opened=new Map();
let session=null;
const ready=()=>typeof auth!=='undefined'&&!!auth.token&&auth.user?.role==='director';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>new Intl.NumberFormat('ar-OM').format(v);
function sync(){
 const current=ready()?auth.token:null;
 if(current!==session){opened.clear();session=current}
 return !!current;
}
function fold(key,title,body,count=null){
 if(!sync())return body;
 return '<details class="afaq182-fold" data-afaq182-fold="'+esc(key)+'"'+(opened.get(key)?' open':'')+'><summary><span class="afaq182-title">'+esc(title)+(count==null?'':' <small class="afaq182-count">'+n(count)+'</small>')+'</span><span class="afaq182-state" aria-hidden="true"><span class="afaq182-show">إظهار ▾</span><span class="afaq182-hide">طي ▴</span></span></summary><div class="afaq182-content">'+body+'</div></details>';
}
function byClass(rows,key,table){
 const groups=new Map();
 for(const row of rows){const name=row.class_name||'شعبة غير محددة';if(!groups.has(name))groups.set(name,[]);groups.get(name).push(row)}
 if(!groups.size)return '<p>لا توجد سجلات للعرض .</p>';
 return '<div class="afaq182-group" data-afaq182-group><div class="afaq182-actions"><button type="button" data-afaq182-all="show">إظهار جميع الشعب</button><button type="button" data-afaq182-all="hide">طي جميع الشعب</button></div>'+Array.from(groups,([name,list])=>fold(key+':'+name,name,table(list),list.length)).join('')+'</div>';
}
document.addEventListener('toggle',ev=>{
 const d=ev.target;
 if(!d.matches?.('details[data-afaq182-fold]')||!d.isConnected||!sync())return;
 opened.set(d.dataset.afaq182Fold,d.open);
},true);
document.addEventListener('click',ev=>{
 const b=ev.target.closest?.('[data-afaq182-all]');if(!b||!sync())return;
 const group=b.closest('[data-afaq182-group]');if(!group)return;
 for(const d of group.querySelectorAll(':scope > details[data-afaq182-fold]')){
   d.open=b.dataset.afaq182All==='show';
   opened.set(d.dataset.afaq182Fold,d.open);
 }
});
// Preserve the original filters, contest controls and data in the director's legacy overview.
if(typeof staffOverview==='function'){
 const old=staffOverview;
 staffOverview=function(...args){
  const html=old.apply(this,args);
  if(!sync()||typeof html!=='string')return html;
  const t=document.createElement('template');t.innerHTML=html;
  const panels=Array.from(t.content.querySelectorAll('.panel'));
  for(const p of panels){
   const heading=p.querySelector(':scope > h3');if(!heading)continue;
   const label=heading.textContent.trim();
   let key=null,title=label,count=null;
   if(label==='نتائج الطلاب العامة'){key='overview:summary'}
   else if(p.querySelector('.contest-admin-table')||label.includes('نتائج مسابقة نجوم آفاق')){key='overview:contest';count=p.querySelectorAll('.contest-admin-table tbody tr').length}
   else if(p.querySelector('#rosterRows')){key='overview:roster';title='أسماء الطلاب حسب الشعبة والرقم';count=p.querySelectorAll('[data-roster-row]').length}
   if(!key)continue;
   heading.remove();
   const d=document.createElement('template');d.innerHTML=fold(key,title,p.outerHTML,count);
   p.replaceWith(d.content);
  }
  return t.innerHTML;
 };
}
window.AfaqDirectorFolds182={fold,byClass};
})();
