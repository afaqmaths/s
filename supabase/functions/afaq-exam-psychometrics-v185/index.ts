import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.95.0";
// V185: final-exam aggregate analysis, no individual grade data returned.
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

const owner="1MA4",year="2026/2027",director="director",allowedClasses=["السادس / ٤","السادس / ٥","السادس / ٦"];
const checked=q=>{if(q.error)throw q.error;return q.data||[]};
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return fail("method_not_allowed",405);
 try{
  const actor=await session(req);
  if(!actor||!["teacher","supervisor","director"].includes(actor.role))return fail("forbidden",403);
  let permission=null;
  if(actor.role==="director"){
   if(actor.username!==director)return fail("forbidden",403);
   const p=await db.from("afaq_director_permissions").select("enabled,expires_at").eq("owner_username",owner).eq("director_username",director).eq("scope","analytics").eq("resource_id","*").maybeSingle();
   if(p.error)throw p.error;permission=p.data;
   if(!permission?.enabled||(permission.expires_at&&!(Date.parse(permission.expires_at)>Date.now())))return fail("forbidden",403);
  }
  const b=await req.json();if(b.action!=="analyse"||![1,2].includes(b.term))return fail("invalid_request");
  const classes=checked(await db.from("afaq_owner_teacher_classes").select("class_name").eq("username",owner)).map(x=>x.class_name).filter(x=>allowedClasses.includes(x));
  const unique=allowedClasses.filter(x=>classes.includes(x));
  const roster=unique.length?checked(await db.from("competition_students").select("student_id,class_name").eq("active",true).in("class_name",unique).limit(500)):[];
  const ids=roster.map(x=>x.student_id);
  const grades=ids.length?checked(await db.from("afaq_official_math_grades").select("student_id,final_exam,status,updated_at").eq("academic_year",year).eq("term",b.term).in("student_id",ids).limit(500)):[];
  const byId=new Map(grades.map(g=>[g.student_id,g]));
  const groups=unique.map(class_name=>{
   const members=roster.filter(s=>s.class_name===class_name),frequency=Array(41).fill(0);let recorded=0,invalid=0,approved=0,updated_at=null;
   for(const s of members){const g=byId.get(s.student_id);if(!g||g.final_exam===null||g.final_exam===undefined)continue;
    const v=Number(g.final_exam);if(!Number.isInteger(v)||v<0||v>40){invalid++;continue}
    frequency[v]++;recorded++;if(g.status==="approved")approved++;
    if(g.updated_at&&(!updated_at||g.updated_at>updated_at))updated_at=g.updated_at;
   }
   return {class_name,roster:members.length,recorded,missing:members.length-recorded-invalid,invalid,approved,frequency,updated_at};
  });
  // Only frequency counts and group totals are returned; student identifiers and individual records never leave the function.
  return response({ok:true,academic_year:year,term:b.term,groups,server_now:new Date().toISOString(),expires_at:permission?.expires_at||null});
 }catch(err){console.error("psychometrics unavailable",err?.code||"");return fail("analysis_unavailable",503)}
});
