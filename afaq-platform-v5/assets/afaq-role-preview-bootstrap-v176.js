/* Runs before the actual academy scripts only inside a supervisor-created preview frame. */
(function(){
'use strict';
if(new URLSearchParams(location.search).get('role_preview')!=='1')return;
let ctx=null;try{if(window.parent!==window)ctx=window.parent.afaqRolePreviewContext?.()}catch{}
if(!ctx?.id){location.replace('./');return}
window.AFAQ_ROLE_PREVIEW=Object.freeze(ctx);
const token='afaq_preview_read_only_session';
function memory(seed={}){
 const map=new Map(Object.entries(seed));return {get length(){return map.size},key(i){return [...map.keys()][i]??null},getItem(k){return map.get(String(k))??null},setItem(k,v){map.set(String(k),String(v));return true},removeItem(k){map.delete(String(k))},clear(){map.clear()}};
}
const initial=ctx.role==='parent'?{'afaq_parent_access_v6':token}:ctx.role==='visitor'?{}:ctx.role==='teacher'?{'afaq_teacher_v79_token':token}:{'afaq_access_token_v2':token};
const session=memory(initial),local=memory();
window.AFAQ_STORAGE=Object.freeze({session,local});
// Deny actual storage access to scripts that use the native storage globals directly.
try{Object.defineProperty(window,'sessionStorage',{configurable:true,get:()=>session})}catch{}
try{Object.defineProperty(window,'localStorage',{configurable:true,get:()=>local})}catch{}
const originalFetch=window.fetch.bind(window);
const jsonResponse=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
const blocked=()=>jsonResponse({ok:false,error:'preview_read_only'},403);
const project='xcwuwflggiwkehzquugz.supabase.co';
window.fetch=async function(input,init={}){
 let u,method,request;try{request=input instanceof Request?input:null;u=new URL(request?request.url:String(input),location.href);method=String(init.method||request?.method||'GET').toUpperCase()}catch{return blocked()}
 const match=u.hostname===project&&u.pathname.match(/^\/functions\/v1\/([a-z0-9-]+)\/?$/);
 if(match){
  const endpoint=match[1];
  if(endpoint==='afaq-header-audio-v175'&&method==='GET'&&(u.searchParams.get('action')||'list')==='list')return originalFetch(u.href,{method:'GET',cache:'no-store'});
  if(endpoint==='afaq-live-presence-v130')return jsonResponse({ok:false,error:'preview_read_only'},403);
  let payload={};
  try{
   const body=init.body;
   if(typeof body==='string')payload=JSON.parse(body||'{}');
   else if(body!=null)return blocked();
   else if(request&&method==='POST')payload=JSON.parse(await request.clone().text()||'{}');
  }catch{return blocked()}
  const action=String(payload?.action||u.searchParams.get('action')||'');
  if(!action)return blocked();
  // Preview never records an actual visit, authenticates another account, or logs a member out.
  if(['visitor_ping','contest_visit','logout','parent_logout','login','parent_login','jana_login'].includes(action))return blocked();
  try{const result=await window.parent.afaqRolePreviewRead(ctx.id,endpoint,action,payload);
   return jsonResponse(result.body,result.status)
  }catch{return jsonResponse({ok:false,error:'preview_unavailable'},503)}
 }
 // Static resources and permitted signed file URLs are read-only; all other project endpoints and external writes are blocked.
 if(method!=='GET'&&method!=='HEAD')return blocked();
 if(u.hostname===project&&!u.pathname.startsWith('/storage/v1/object/sign/')&&!u.pathname.startsWith('/storage/v1/object/public/'))return blocked();
 return originalFetch(input,{...init,credentials:request?.credentials||init.credentials||'omit'});
};
try{navigator.sendBeacon=()=>false}catch{}
// Prevent native cross-account forms and XHR from bypassing the fetch gateway.
try{const open=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(method,u,...args){const target=new URL(u,location.href);if(!['GET','HEAD'].includes(String(method).toUpperCase())||target.hostname===project)throw Error('preview_read_only');return open.call(this,method,u,...args)}}catch{}
document.addEventListener('submit',ev=>{const f=ev.target;if(f instanceof HTMLFormElement&&f.hasAttribute('action'))ev.preventDefault()},true);
document.addEventListener('click',ev=>{
 const a=ev.target.closest?.('a[href]');if(a){const path=a.getAttribute('href');if(path&&!path.startsWith('#')){ev.preventDefault();window.AFAQ_PREVIEW_TOAST?.('المعاينة للقراءة داخل الأكاديمية ؛ لا تفتح روابط تنقل إلى حساب حقيقي.');}}
 const logout=ev.target.closest?.('#portalLogout,#hubParentLogout');if(logout){ev.preventDefault();ev.stopImmediatePropagation();window.parent.afaqRolePreviewClose(ctx.id)}
},true);
})();
