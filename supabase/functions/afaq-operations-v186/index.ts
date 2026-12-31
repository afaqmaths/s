import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.95.0";
// V186 private operations center; public maintenance status only.
const project=Deno.env.get("SUPABASE_URL")||"";
let key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
try{key=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||key}catch{}
const db=createClient(project,key,{auth:{persistSession:false,autoRefreshToken:false}});
const origin="https://afaqmaths.github.io";
const headers={"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization,content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"private, no-store","Vary":"Origin"};
const response=(value,status=200)=>new Response(JSON.stringify(value),{status,headers});
const fail=(error,status=400)=>response({ok:false,error},status);
async function sha(value){const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)));return [...bytes].map(x=>x.toString(16).padStart(2,"0")).join("")}
async function session(req){
 const token=(req.headers.get("authorization")||"").match(/^Bearer ([A-Za-z0-9_-]+)$/)?.[1];
 if(!token)return null;
 if(/^[a-f0-9]{64}$/.test(token)){
  const t=await db.from("afaq_owner_teacher_sessions").select("username,credential_version").eq("token_hash",await sha(token)).gt("expires_at",new Date().toISOString()).maybeSingle();
  if(t.error)throw t.error;if(t.data?.username!=="1MA4")return null;
  const c=await db.from("afaq_owner_teacher_credentials").select("active,must_change,updated_at").eq("username","1MA4").maybeSingle();
  if(c.error)throw c.error;
  return c.data?.active===true&&!c.data.must_change&&c.data.updated_at===t.data.credential_version?{role:"teacher",username:"1MA4"}:null;
 }
 if(!/^[A-Za-z0-9_-]{43}$/.test(token))return null;
 const q=await db.from("afaq_sessions").select("role,username,expires_at,revoked_at").eq("token_hash",await sha(token)).maybeSingle();
 if(q.error)throw q.error;const s=q.data;
 if(!s||s.revoked_at||!(Date.parse(s.expires_at)>Date.now())||!["supervisor","supervisor_assistant","director"].includes(s.role))return null;
 if(s.role==="supervisor")return {role:s.role,username:s.username};
 if(s.username!==s.role)return null;
 const c=await db.from("afaq_accounts").select("active").eq("role",s.role).eq("username",s.username).is("grade",null).maybeSingle();
 if(c.error)throw c.error;
 return c.data?.active===true?{role:s.role,username:s.username}:null;
}

const settings="afaq_ops_settings_v186",events="afaq_ops_events_v186";
const kinds=["login","visit","permission_request","permission_decision","credential","update","maintenance"];
const roles=["student","parent","teacher","supervisor","supervisor_assistant","director","deputy","it_viewer","demo","guest","jana","other"];
const safeRole=v=>roles.includes(String(v))?String(v):"other";
const cfg=()=>({token:Deno.env.get("AFAQ_WA_ACCESS_TOKEN")||"",phone:Deno.env.get("AFAQ_WA_PHONE_NUMBER_ID")||"",template:Deno.env.get("AFAQ_WA_TEMPLATE_NAME")||"",lang:Deno.env.get("AFAQ_WA_TEMPLATE_LANGUAGE")||"ar",version:Deno.env.get("AFAQ_WA_API_VERSION")||""});
const configured=c=>!!c.token&&/^\d+$/.test(c.phone)&&/^[a-z0-9_]+$/.test(c.template)&&/^[a-z]{2}(_[A-Z]{2})?$/.test(c.lang)&&/^v\d+\.\d+$/.test(c.version);
const check=q=>{if(q.error)throw q.error;return q.data};
async function state(){return check(await db.from(settings).select("*").eq("id",1).single())}
const validPhone=v=>typeof v==="string"&&/^[1-9]\d{7,14}$/.test(v);
const cleanMessage=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=500?v.trim():null;
const counts=rows=>Object.fromEntries(kinds.map(k=>[k,rows.filter(r=>r.kind===k).length]));
async function recentCounts(){
 const iso=new Date(Date.now()-86400000).toISOString();
 const out=await Promise.all(kinds.map(k=>db.from(events).select("id",{count:"exact",head:true}).eq("kind",k).gte("created_at",iso)));
 return Object.fromEntries(kinds.map((k,i)=>{if(out[i].error)throw out[i].error;return [k,out[i].count||0]}))
}
async function live(){
 const rs=check(await db.from("afaq_presence_tabs").select("actor_hash,role,display_name,class_name,last_seen").gte("last_seen",new Date(Date.now()-100000).toISOString()).order("last_seen",{ascending:false}).limit(500))||[];
 const m=new Map();for(const r of rs){if(!r.actor_hash||m.has(r.actor_hash))continue;m.set(r.actor_hash,{role:safeRole(r.role),name:r.role==="guest"?"زائر مجهول":String(r.display_name||"حساب مسجّل").slice(0,160),class_name:r.role==="guest"?"":String(r.class_name||"").slice(0,100),last_seen:r.last_seen})}
 return [...m.values()];
}
async function latestId(){const a=check(await db.from(events).select("id").order("id",{ascending:false}).limit(1))||[];return a[0]?.id||0}
function safeView(s){return {maintenance:s.maintenance,maintenance_message:s.maintenance_message,recipient:s.recipient,whatsapp_enabled:s.whatsapp_enabled,configured:configured(cfg()),last_delivery:s.last_delivery,provider_status:s.provider_status,updated_at:s.updated_at}}
function secretEqual(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
async function send(s,c,totals){
 if(!configured(c)||!validPhone(s.recipient))return {ok:false,status:"not_configured"};
 const values=[totals.login||0,totals.visit||0,totals.permission_request||0,totals.permission_decision||0,totals.credential||0,totals.update||0,s.maintenance?"صيانة":"متاح"];
 const body={messaging_product:"whatsapp",to:s.recipient,type:"template",template:{name:c.template,language:{code:c.lang},components:[{type:"body",parameters:values.map(v=>({type:"text",text:String(v)}))}]}};
 try{const res=await fetch("https://graph.facebook.com/"+c.version+"/"+c.phone+"/messages",{method:"POST",headers:{"Authorization":"Bearer "+c.token,"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});const result=await res.json();return res.ok&&Array.isArray(result.messages)&&result.messages.length?{ok:true,status:"accepted_by_provider"}:{ok:false,status:"provider_rejected"}}
 catch{return {ok:false,status:"provider_unavailable"}}
}
async function dispatch(s){
 if(!s.whatsapp_enabled||!configured(cfg())||!validPhone(s.recipient))return response({ok:true,dispatched:false,reason:"disabled_or_unconfigured"});
 const now=new Date().toISOString(),until=new Date(Date.now()+120000).toISOString();
 const claim=await db.from(settings).update({dispatch_until:until}).eq("id",1).eq("whatsapp_enabled",true).lt("dispatch_until",now).select("*").maybeSingle();
 if(claim.error)throw claim.error;if(!claim.data)return response({ok:true,dispatched:false,reason:"busy"});
 let patch={dispatch_until:new Date(0).toISOString()};
 try{
  const current=claim.data;
  const pending=check(await db.from(events).select("id,kind").gt("id",current.last_sent_id).order("id").limit(1000))||[];
  if(!pending.length)return response({ok:true,dispatched:false,reason:"no_events"});
  const sent=await send(current,cfg(),counts(pending));
  patch.provider_status=sent.status;
  if(sent.ok){patch.last_sent_id=pending[pending.length-1].id;patch.last_delivery=new Date().toISOString()}
  return response({ok:sent.ok,dispatched:sent.ok,status:sent.status},sent.ok?200:502)
 }finally{const u=await db.from(settings).update(patch).eq("id",1).eq("dispatch_until",until);if(u.error)throw u.error}
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return fail("method",405);
 try{
  const b=await req.json(),action=String(b.action||"");const s=await state();
  if(action==="public_status"){
   // No destination number, scheduler secrets or event details are ever returned here.
   const actor=req.headers.get("authorization")?await session(req):null;
   return response({ok:true,maintenance:s.maintenance,message:s.maintenance_message,manager:actor?.role==="supervisor",updated_at:s.updated_at})
  }
  if(action==="dispatch"){
   const token=(req.headers.get("authorization")||"").match(/^Bearer ([0-9a-f]{64})$/)?.[1];
   if(!secretEqual(token,s.scheduler_token))return fail("forbidden",403);
   return dispatch(s)
  }
  const actor=await session(req);if(actor?.role!=="supervisor")return fail("forbidden",403);
  const updated_by="supervisor:"+String(actor.username||"main"),updated_at=new Date().toISOString();
  if(action==="admin"){
   const [recent,active,totals,requestCount]=await Promise.all([db.from(events).select("kind,role,detail,created_at").order("id",{ascending:false}).limit(80),live(),recentCounts(),db.from("afaq_initiative_access_requests").select("id",{head:true,count:"exact"}).eq("status","pending")]);
   if(recent.error||requestCount.error)throw recent.error||requestCount.error;
   return response({ok:true,settings:safeView(s),events:recent.data||[],active,totals,pending_requests:requestCount.count||0,server_now:updated_at})
  }
  if(action==="maintenance"){
   if(typeof b.enabled!=="boolean")return fail("invalid_request");const message=cleanMessage(b.message);if(!message)return fail("invalid_message");
   check(await db.from(settings).update({maintenance:b.enabled,maintenance_message:message,updated_by,updated_at}).eq("id",1));
   if(s.maintenance!==b.enabled)check(await db.from(events).insert({kind:"maintenance",role:"supervisor",detail:b.enabled?"تفعيل وضع الصيانة":"إعادة فتح الموقع"}));
   return response({ok:true,maintenance:b.enabled,message})
  }
  if(action==="recipient"){
   const recipient=String(b.recipient||"").replace(/^\+/,"").replace(/^00/,"").replace(/[\s-]/g,"");if(!validPhone(recipient))return fail("invalid_phone");
   check(await db.from(settings).update({recipient,whatsapp_enabled:false,provider_status:configured(cfg())?"ready":"not_configured",updated_at,updated_by}).eq("id",1));
   return response({ok:true})
  }
  if(action==="notifications"){
   if(typeof b.enabled!=="boolean")return fail("invalid_request");
   if(b.enabled&&(!configured(cfg())||!validPhone(s.recipient)))return fail("not_configured",409);
   const patch={whatsapp_enabled:b.enabled,updated_at,updated_by,provider_status:configured(cfg())?"ready":"not_configured"};
   if(b.enabled&&!s.whatsapp_enabled)patch.last_sent_id=await latestId(); // no unsolicited historical backlog.
   check(await db.from(settings).update(patch).eq("id",1));return response({ok:true})
  }
  if(action==="test"){
   if(!configured(cfg())||!validPhone(s.recipient))return fail("not_configured",409);
   // One explicit supervisor-initiated template submission; do not claim actual delivery.
   const sent=await send(s,cfg(),await recentCounts());
   check(await db.from(settings).update({provider_status:sent.status,...(sent.ok?{last_delivery:new Date().toISOString()}:{}),updated_at,updated_by}).eq("id",1));
   return response({ok:sent.ok,status:sent.status},sent.ok?200:502)
  }
  return fail("invalid_request");
 }catch(err){console.error("afaq operations error",err?.code||"");return fail("ops_unavailable",503)}
});
