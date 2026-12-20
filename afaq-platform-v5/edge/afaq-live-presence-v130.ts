import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.95.0";
const url=Deno.env.get("SUPABASE_URL")||"";
let secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
try{secret=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||secret}catch{}
const db=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
const origins=new Set(["https://afaqmaths.github.io","http://localhost:8000","http://localhost:5500","http://127.0.0.1:8000","http://127.0.0.1:5500"]);
const enc=new TextEncoder();
async function sha(s:string){return [...new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(s)))].map(x=>x.toString(16).padStart(2,"0")).join("")}
const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
async function actorHash(s:string){return [...new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode("afaq-presence-v130:"+s)))].map(x=>x.toString(16).padStart(2,"0")).join("")}
const labels:Record<string,string>={supervisor:"المشرف الرئيسي",supervisor_assistant:"المشرف المساعد",teacher:"المعلم",director:"مدير المدرسة",deputy:"مساعد المدير",it_viewer:"مشرف تقنية المعلومات",demo:"حساب تجريبي",student:"طالب",parent:"ولي أمر",jana:"مشارك في تحدي جنى"};
type Actor={role:string,id:string,name:string,className:string|null};
async function student(id:string){
 const {data,error}=await db.from("competition_students").select("student_id,full_name,display_name,class_name").eq("student_id",id).eq("active",true).maybeSingle();if(error)throw error;return data;
}
async function lookup(token:string):Promise<Actor|null>{
 if(!/^[A-Za-z0-9_-]{32,128}$/.test(token))return null;
 const hash=await sha(token),now=new Date().toISOString();
 const ss=await db.from("afaq_sessions").select("role,username,student_id,grade").eq("token_hash",hash).gt("expires_at",now).is("revoked_at",null).maybeSingle();if(ss.error)throw ss.error;
 const s=ss.data;
 if(s){
  if(s.role==="student"&&s.student_id){
   const row=await student(s.student_id);if(!row)return null;
   return {role:"student",id:"student:"+row.student_id,name:row.full_name||row.display_name||"طالب مسجل",className:row.class_name};
  }
  if(!labels[s.role]||!["supervisor","supervisor_assistant","director","deputy","teacher","it_viewer","demo"].includes(s.role))return null;
  if(["supervisor_assistant","director","deputy","it_viewer","demo"].includes(s.role)){
   let q=db.from("afaq_accounts").select("id").eq("role",s.role).eq("username",s.username).eq("active",true);q=s.role==="demo"?q.eq("grade",s.grade):q.is("grade",null);
   const a=await q.maybeSingle();if(a.error)throw a.error;if(!a.data)return null;
  }
  const name=s.role==="supervisor"?"المشرف الرئيسي":s.role==="teacher"&&s.username==="1MA4"?"الأستاذ سعيد بن جمعة البريكي":s.role==="demo"?"حساب تجريبي "+s.username+" — الصف "+s.grade:([s.role,labels[s.role]].includes(s.username)?labels[s.role]:s.username||labels[s.role]);
  return {role:s.role,id:s.role+":"+String(s.username)+":"+String(s.grade??""),name,className:s.grade?"الصف "+s.grade:null};
 }
 if(/^[a-f0-9]{64}$/.test(token)){
  const t=await db.from("afaq_owner_teacher_sessions").select("username,credential_version").eq("token_hash",hash).gt("expires_at",now).maybeSingle();if(t.error)throw t.error;
  if(t.data?.username==="1MA4"){
   const c=await db.from("afaq_owner_teacher_credentials").select("active,must_change,updated_at").eq("username","1MA4").maybeSingle();if(c.error)throw c.error;
   if(c.data?.active&&!c.data.must_change&&c.data.updated_at===t.data.credential_version)return {role:"teacher",id:"teacher:1MA4:6",name:"الأستاذ سعيد بن جمعة البريكي",className:"الصف السادس"};
  }
 }
 const p=await db.from("afaq_parent_sessions").select("student_id").eq("token_hash",hash).gt("expires_at",now).maybeSingle();if(p.error)throw p.error;
 if(p.data){
  const c=await db.from("afaq_parent_codes").select("active").eq("student_id",p.data.student_id).maybeSingle();if(c.error)throw c.error;
  if(!c.data?.active)return null;
  const row=await student(p.data.student_id);if(!row)return null;
  return {role:"parent",id:"parent:"+row.student_id,name:"ولي أمر "+(row.full_name||row.display_name||"طالب"),className:row.class_name};
 }
 const j=await db.from("afaq_jana_sessions").select("player_id").eq("token_hash",hash).gt("expires_at",now).maybeSingle();if(j.error)throw j.error;
 if(j.data){const r=await db.from("afaq_jana_players").select("nickname").eq("id",j.data.player_id).maybeSingle();if(r.error)throw r.error;if(r.data)return {role:"jana",id:"jana:"+j.data.player_id,name:r.data.nickname||"مشارك مسجل",className:null};}
 return null;
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":origins.has(origin)?origin:"https://afaqmaths.github.io","Access-Control-Allow-Headers":"authorization,content-type","Access-Control-Allow-Methods":"POST,OPTIONS","Cache-Control":"no-store","Vary":"Origin"};
 const send=(body:object,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return send({ok:false,error:"method_not_allowed"},405);
 if(origin&&!origins.has(origin))return send({ok:false,error:"origin_not_allowed"},403);
 try{
  if(Number(req.headers.get("content-length")||0)>2048)return send({ok:false,error:"request_too_large"},413);
  const raw=await req.text();if(raw.length>2048)return send({ok:false,error:"request_too_large"},413);
  const b=JSON.parse(raw||"{}");
  if(!uuid.test(String(b.tab_id||""))||!uuid.test(String(b.browser_id||"")))return send({ok:false,error:"invalid_presence_id"},400);
  const token=(req.headers.get("authorization")||"").replace(/^Bearer /i,"");
  const actor=token?await lookup(token):null;
  const browserHash=await actorHash("browser:"+b.browser_id);
  const tabHash=await actorHash("tab:"+b.tab_id);
  const id=actor?await actorHash("actor:"+actor.id):await actorHash("guest:"+b.browser_id);
  const {error:tick}=await db.rpc("afaq_presence_tick_v130",{p_tab:tabHash,p_browser:browserHash,p_actor:id,p_role:actor?.role||"guest",p_name:actor?.name||("زائر غير مسجّل "+id.slice(0,6).toUpperCase()),p_class:actor?.className||null});if(tick)throw tick;
  // Never trust any role or identity sent from the browser: the server-side session determines visibility.
  const privileged=actor?.role==="supervisor"||actor?.role==="supervisor_assistant";
  const period=["today","week","all"].includes(b.period)?b.period:"today";
  const {data,error}=await db.rpc("afaq_presence_snapshot_v130",{p_details:privileged&&b.details===true,p_period:period});if(error)throw error;
  return send({ok:true,can_view_details:privileged,...data});
 }catch(err){console.error("presence request failed",err?.code||err?.name||"unknown");return send({ok:false,error:"presence_unavailable"},500);}
});
