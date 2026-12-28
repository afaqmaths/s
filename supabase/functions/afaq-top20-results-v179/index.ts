/* V179: specifically authorized preliminary Top 20, no component marks.
 * Separate private snapshot and switch; never changes the term final release.
 * Only authenticated sixth-grade accounts and already-authorized staff. */
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.95.0";
const URL=Deno.env.get("SUPABASE_URL")||"";
let SECRET=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
try{SECRET=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||SECRET}catch{}
const db=createClient(URL,SECRET,{auth:{persistSession:false,autoRefreshToken:false}});
const KEY="term1_preliminary_top20_v179",YEAR="2026/2027";
const CLASSES=["السادس / ٤","السادس / ٥","السادس / ٦"];
const ORIGINS=new Set(["https://afaqmaths.github.io","http://localhost:8000","http://127.0.0.1:8000","http://localhost:5500","http://127.0.0.1:5500"]);
const headers=(o:string)=>({"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":ORIGINS.has(o)?o:"https://afaqmaths.github.io","Access-Control-Allow-Headers":"authorization,content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store",Vary:"Origin"});
const reply=(o:string,d:object,status=200)=>new Response(JSON.stringify(d),{status,headers:headers(o)});
const val=(r:any)=>{if(r.error)throw r.error;return r.data};
const sha=async(t:string)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t)))].map(x=>x.toString(16).padStart(2,"0")).join("");
const alive=(s:any)=>!!s&&!s.revoked_at&&Date.parse(s.expires_at)>Date.now();
async function activeStudent(id:string){
 if(!id)return false;
 const s=val(await db.from("competition_students").select("student_id,class_name").eq("student_id",id).eq("active",true).maybeSingle());
 return !!s&&CLASSES.includes(s.class_name);
}
type Access={role:string;canManage:boolean;canCertificate:boolean;studentId?:string};
async function access(req:Request):Promise<Access|null>{
 const token=(req.headers.get("authorization")||"").match(/^Bearer ([A-Za-z0-9_-]{35,128})$/i)?.[1];
 if(!token)return null;
 const hash=await sha(token);
 const s=val(await db.from("afaq_sessions").select("role,username,student_id,revoked_at,expires_at").eq("token_hash",hash).maybeSingle());
 if(alive(s)){
  if(s.role==="supervisor")return {role:s.role,canManage:true,canCertificate:true};
  if(s.role==="student")return await activeStudent(s.student_id)?{role:s.role,studentId:s.student_id,canManage:false,canCertificate:true}:null;
  if(["director","deputy","supervisor_assistant"].includes(s.role)&&s.username===s.role){
   const a=val(await db.from("afaq_accounts").select("active").eq("role",s.role).eq("username",s.username).is("grade",null).maybeSingle());
   if(!a?.active)return null;
   if(s.role==="director"){
    const g=val(await db.from("afaq_director_permissions").select("scope,enabled,expires_at").eq("owner_username","1MA4").eq("director_username","director").eq("resource_id","*").in("scope",["grades","certificates"]))||[];
    const has=(scope:string)=>g.some((p:any)=>p.scope===scope&&p.enabled===true&&(!p.expires_at||Date.parse(p.expires_at)>Date.now()));
    return has("grades")?{role:s.role,canManage:false,canCertificate:has("certificates")}:null;
   }
   return {role:s.role,canManage:s.role==="supervisor_assistant",canCertificate:true};
  }
  return null;
 }
 if(/^[a-f0-9]{64}$/.test(token)){
  const t=val(await db.from("afaq_owner_teacher_sessions").select("username,credential_version,expires_at").eq("token_hash",hash).maybeSingle());
  if(alive(t)&&t.username==="1MA4"){
   const c=val(await db.from("afaq_owner_teacher_credentials").select("active,must_change,updated_at").eq("username",t.username).maybeSingle());
   if(c?.active===true&&!c.must_change&&c.updated_at===t.credential_version){
    const classes=val(await db.from("afaq_owner_teacher_classes").select("class_name").eq("username",t.username))||[];
    if(CLASSES.every(n=>classes.some((x:any)=>x.class_name===n)))return {role:"teacher",canManage:true,canCertificate:true};
   }
  }
 }
 const p=val(await db.from("afaq_parent_sessions").select("student_id,expires_at").eq("token_hash",hash).maybeSingle());
 if(alive(p)&&await activeStudent(p.student_id)){
  const c=val(await db.from("afaq_parent_codes").select("active").eq("student_id",p.student_id).maybeSingle());
  if(c?.active===true)return {role:"parent",studentId:p.student_id,canManage:false,canCertificate:true};
 }
 return null;
}
async function snapshot(){
 const d=val(await db.from("afaq_settings").select("value").eq("key",KEY).maybeSingle())?.value;
 if(d?.academic_year!==YEAR||d?.term!==1||!Array.isArray(d.rows))return null;
 return d;
}
function level(n:number){return n>=90?"أ":n>=80?"ب":n>=65?"ج":n>=50?"د":"هـ"}
function safeRows(setting:any){
 return (setting?.rows||[]).filter((r:any)=>typeof r.name==="string"&&r.name.trim()&&r.student_id&&Number.isInteger(r.rank)&&r.rank>=1&&r.rank<=20&&typeof r.total==="number"&&Number.isFinite(r.total)&&r.total>=0&&r.total<=100).slice(0,30);
}
Deno.serve(async(req)=>{
 const o=req.headers.get("origin")||"";
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:headers(o)});
 if(req.method!=="POST")return reply(o,{ok:false,error:"method_not_allowed"},405);
 try{
  const body=await req.json();
  if(!["status","list","set_visibility"].includes(body?.action))return reply(o,{ok:false,error:"invalid_action"},400);
  const setting=await snapshot(),enabled=setting?.enabled===true;
  if(body.action==="status")return reply(o,{ok:true,enabled});
  const a=await access(req);
  if(!a)return reply(o,{ok:false,error:"not_authorized"},401);
  if(body.action==="set_visibility"){
   if(!a.canManage)return reply(o,{ok:false,error:"forbidden"},403);
   if(!setting||typeof body.enabled!=="boolean")return reply(o,{ok:false,error:"invalid_setting"},400);
   const next={...setting,enabled:body.enabled,visibility_updated_at:new Date().toISOString()};
   val(await db.from("afaq_settings").update({value:next,updated_at:new Date().toISOString()}).eq("key",KEY));
   return reply(o,{ok:true,enabled:next.enabled});
  }
  const personal=a.role==="student"||a.role==="parent";
  if(personal&&!enabled)return reply(o,{ok:true,enabled:false,can_manage:false,rows:[]});
  let rows=safeRows(setting);
  if(personal&&rows.length){
   // Explicit visibility denials still take precedence; re-check active membership.
   const ids=rows.map((r:any)=>r.student_id);
   const [active,permissions]=await Promise.all([
    db.from("competition_students").select("student_id").in("student_id",ids).eq("active",true).in("class_name",CLASSES),
    db.from("afaq_progress_permissions").select("student_id,student_visible,parent_visible").eq("academic_year",YEAR).eq("term",1).in("student_id",ids)
   ]);
   const activeIds=new Set((val(active)||[]).map((s:any)=>s.student_id));
   const denied=new Set((val(permissions)||[]).filter((p:any)=>a.role==="parent"?p.parent_visible===false:p.student_visible===false).map((p:any)=>p.student_id));
   rows=rows.filter((r:any)=>activeIds.has(r.student_id)&&!denied.has(r.student_id)&&(a.role!=="parent"||r.student_id===a.studentId));
   if(!(await snapshot())?.enabled)return reply(o,{ok:true,enabled:false,can_manage:false,rows:[]});
  }
  return reply(o,{ok:true,enabled,can_manage:a.canManage,personal_only:a.role==="parent",snapshot_at:setting?.snapshot_at||null,rows:rows.map((r:any)=>({rank:r.rank,name:r.name,total:r.total,level:level(r.total),can_certificate:a.canCertificate}))});
 }catch(e){console.error("top20_request_failed",e instanceof Error?e.message:"database_error");return reply(o,{ok:false,error:"request_failed"},500)}
});