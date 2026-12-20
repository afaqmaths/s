/* V135 — retain the grade-entry viewport and active field across dashboard repainting. */
(function(){
 'use strict';
 if(typeof render!=='function'||typeof ofKey!=='function'||typeof ofRead!=='function')return;
 const root=()=>document.querySelector('#app .of-page');
 function context(){
  if(state.page!=='dashboard'||auth.section!=='official_register'||!ofRead()||!auth.token)return null;
  return {token:auth.token,key:ofKey(),sort:typeof ofSortMode==='string'?ofSortMode:''};
 }
 const same=(a,b)=>!!a&&!!b&&a.token===b.token&&a.key===b.key&&a.sort===b.sort;
 const mode=p=>p?.querySelector('.v54-holder')?.dataset.mode||'table';
 const visible=el=>!!el&&el.getClientRects().length>0&&el.getBoundingClientRect().height>0;
 const serial=row=>row?.dataset.ofSerial??row?.querySelector('[data-v54-serial]')?.dataset.v54Serial??row?.querySelector('[data-v54-status]')?.dataset.v54Status??null;
 function rowList(container){return [...container.querySelectorAll('tbody tr')].filter(r=>serial(r)!==null&&visible(r))}
 function fieldDescriptor(page){
  const el=document.activeElement;
  if(!el||!page.contains(el)||!el.matches('input,textarea,select'))return null;
  let desc=null;
  if(el.dataset.v54Field&&el.dataset.v54Serial!=null)desc={kind:'activity',field:el.dataset.v54Field,serial:el.dataset.v54Serial};
  else if(el.dataset.ofField&&el.closest('[data-of-serial]'))desc={kind:'table',field:el.dataset.ofField,serial:el.closest('[data-of-serial]').dataset.ofSerial};
  else if(el.id)desc={kind:'id',id:el.id};
  if(!desc)return null;
  try{if(typeof el.selectionStart==='number'){desc.start=el.selectionStart;desc.end=el.selectionEnd;desc.direction=el.selectionDirection}}catch{}
  return desc;
 }
 function findField(page,d){
  if(!d)return null;
  if(d.kind==='id')return [...page.querySelectorAll('[id]')].find(el=>el.id===d.id)||null;
  if(d.kind==='activity')return [...page.querySelectorAll('[data-v54-field][data-v54-serial]')].find(el=>el.dataset.v54Field===d.field&&el.dataset.v54Serial===d.serial)||null;
  const row=[...page.querySelectorAll('.of-table tr[data-of-serial]')].find(el=>el.dataset.ofSerial===d.serial);
  return row?[...row.querySelectorAll('[data-of-field]')].find(el=>el.dataset.ofField===d.field)||null:null;
 }
 function capture(page){
  const scrolls=[];
  for(const selector of ['.of-table-scroll','.v54-entry-list']){
   const box=page.querySelector(selector);if(!visible(box))continue;
   const bounds=box.getBoundingClientRect(),rows=rowList(box);
   // Use the first actually visible student as anchor, rather than relying only on pixels.
   const upper=bounds.top+Math.min(64,box.clientHeight*.2);
   const anchor=rows.find(row=>{const b=row.getBoundingClientRect();return b.bottom>upper&&b.top<bounds.bottom});
   scrolls.push({selector,top:box.scrollTop,left:box.scrollLeft,anchor:serial(anchor),
    offset:anchor?anchor.getBoundingClientRect().top-bounds.top:null,
    screenTop:bounds.top,onScreen:bounds.bottom>0&&bounds.top<innerHeight});
  }
  return {mode:mode(page),scrolls,focus:fieldDescriptor(page),pageX:window.scrollX,pageY:window.scrollY};
 }
 function restore(page,snapshot){
  if(!page||mode(page)!==snapshot.mode)return;
  let pageAnchor=null;
  for(const saved of snapshot.scrolls){
   const box=page.querySelector(saved.selector);if(!visible(box))continue;
   box.scrollLeft=saved.left;box.scrollTop=saved.top;
   if(saved.anchor!=null&&saved.offset!=null){
    const row=rowList(box).find(r=>serial(r)===saved.anchor);
    if(row){
     const difference=row.getBoundingClientRect().top-box.getBoundingClientRect().top-saved.offset;
     if(Math.abs(difference)>0.5)box.scrollTop+=difference;
    }
   }
   if(saved.onScreen&&!pageAnchor)pageAnchor={box,screenTop:saved.screenTop};
  }
  // Repaint may insert a status message above the table. Re-anchor the viewport to the register.
  let y=snapshot.pageY;
  if(pageAnchor&&snapshot.pageY>0)y=window.scrollY+pageAnchor.box.getBoundingClientRect().top-pageAnchor.screenTop;
  window.scrollTo({left:snapshot.pageX,top:Math.max(0,y),behavior:'instant'});
  const field=findField(page,snapshot.focus);
  if(field&&visible(field)&&!field.disabled){
   try{
    field.focus({preventScroll:true});
    if(typeof snapshot.focus.start==='number'&&typeof field.setSelectionRange==='function')field.setSelectionRange(snapshot.focus.start,snapshot.focus.end,snapshot.focus.direction||'none');
   }catch{}
  }
 }
 let renderedContext=root()?context():null,depth=0;
 const previousRender=render;
 render=function(...args){
  if(depth>0)return previousRender.apply(this,args);
  const start=context(),page=root(),snap=same(renderedContext,start)&&page?capture(page):null;
  depth++;
  try{return previousRender.apply(this,args)}
  finally{
   depth--;
   const end=context(),next=root();
   // Never carry a position/focus into another class, term, sort, account or display mode.
   if(snap&&same(start,end)&&next)restore(next,snap);
   renderedContext=next?end:null;
  }
 };
})();
