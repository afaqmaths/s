import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.95.0";
// V184: private first-term participation estimates; never writes official grade records.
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

const year="2026/2027",term=1,owner="1MA4",table="afaq_participation_preview_v184";
const classesAllowed=["السادس / ٤","السادس / ٥","السادس / ٦"];
const cols=[["oral_1",5],["oral_2",5],["homework_1",5],["homework_2",5],["question_1",5],["question_2",5],["exam_1",10],["exam_2",10],["project",10],["final_exam",40]];
const checked=q=>{if(q.error)throw q.error;return q.data||[]};
const num=v=>v===null||v===undefined||v===""?null:Number(v);
const even=v=>Math.max(0,Math.min(100,2*Math.round(v/2)));
const valid=v=>v===null||(Number.isInteger(v)&&v>=0&&v<=100&&v%2===0);
const estimate=(total,oral,homework)=>total===null||oral===null||homework===null?null:Math.min(92,even(.5*total+2.5*oral+2.5*homework));
const noteQuery=()=>db.from("afaq_school_daily_notes").select("id,student_id,note_date,category,description").eq("active",true).in("category",["behavior","daily"]).gte("note_date","2026-08-01").lte("note_date","2026-12-28");
async function roster(){
 const classes=checked(await db.from("afaq_owner_teacher_classes").select("class_name").eq("username",owner)).map(x=>x.class_name).filter(x=>classesAllowed.includes(x));
 if(!classes.length)return [];
 return checked(await db.from("competition_students").select("student_id,serial_no,full_name,display_name,class_name").eq("active",true).in("class_name",classes).order("class_name").order("serial_no").limit(500));
}
const talkRemark=v=>/(?:كثير(?:و|ة)?\s*(?:الحديث|الكلام)|كثرة\s*(?:الحديث|الكلام))/.test(v)&&!/(?:ليس|غير|لم يعد|لا يوصف|ليس من)\s*(?:.{0,12})?(?:كثير|كثرة)\s*(?:الحديث|الكلام)/.test(v);
const behavioral=v=>talkRemark(v)||/ثرثار|مشاغب|مقاطعة الحديث|عدم الانضباط|سلوك غير|سلوك سلبي/.test(v);
function makeRow(s,g={},p={},notes=[],remarkValid=false){
 const m=Object.fromEntries(cols.map(([k,max])=>{const v=num(g[k]);return [k,v!==null&&Number.isFinite(v)&&v>=0&&v<=max?v:null]}));
 const total=Object.values(m).some(v=>v===null)?null:Object.values(m).reduce((a,b)=>a+b,0);
 const oral=m.oral_1===null||m.oral_2===null?null:m.oral_1+m.oral_2,homework=m.homework_1===null||m.homework_2===null?null:m.homework_1+m.homework_2;
 const first=num(g.a_plus_points),second=num(g.a_plus_second),minus=num(g.a_minus_points);
 const saved=first!==null&&second!==null?first+second:null;
 const computed=estimate(total,oral,homework);
 const override=num(p.positive_override);
 const positive=override!==null?override:saved!==null?even(saved):computed;
 const source=override!==null?p.source:saved!==null?"recorded":"estimated";
 const remark=String(g.remarks||"").trim();
 const pending=notes.length>0||behavioral(remark);
 const negOverride=num(p.negative_override);
 const noteValid=negOverride===null||negOverride===0||notes.some(x=>x.id===p.note_id)||remarkValid;
 const proposed=negOverride===null&&minus===null&&talkRemark(remark)?2:null;
 const draftMinus=negOverride!==null&&noteValid?negOverride:minus!==null?minus:proposed!==null?proposed:pending?null:0;
 const net=positive===null||draftMinus===null?null:Math.max(0,Math.min(100,positive-draftMinus));
 return {student_id:s.student_id,name:s.full_name||s.display_name,class_name:s.class_name,serial_no:s.serial_no,total,oral,homework,recorded_first:first,recorded_second:second,recorded_minus:minus,computed,positive,source,positive_override:override,first:source==="recorded"&&saved===positive?first:positive===null?null:positive/2,second:source==="recorded"&&saved===positive?second:positive===null?null:positive/2,minus:draftMinus,negative_override:noteValid?negOverride:null,note_id:noteValid?p.note_id||null:null,remarks_reference:remarkValid,proposed_minus:proposed,note_count:notes.length,review:pending&&(draftMinus===null||proposed!==null),minus_source:negOverride!==null&&noteValid?"manual":minus!==null?"recorded":proposed!==null?"suggested":pending?"review":"none",net};
}
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return fail("method",405);
 try{
 const actor=await session(req);
 if(!actor)return fail("unauthorized",401);
 if(!["teacher","supervisor"].includes(actor.role))return fail("forbidden",403);
 const body=await req.json();
 if(!["list","notes","save"].includes(body.action)||body.term!==1)return fail("invalid_request");
 const students=await roster(),ids=students.map(s=>s.student_id);
 if(body.action==="list"){
  if(!ids.length)return response({ok:true,rows:[]});
  const [gs,ps,ns]=await Promise.all([
   db.from("afaq_official_math_grades").select("student_id,remarks,a_plus_points,a_plus_second,a_minus_points,"+cols.map(x=>x[0]).join(",")).eq("academic_year",year).eq("term",term).in("student_id",ids).limit(500),
   db.from(table).select("*").eq("academic_year",year).eq("term",term).in("student_id",ids).limit(500),
   noteQuery().in("student_id",ids).limit(10000)
  ]);
  const grades=new Map(checked(gs).map(x=>[x.student_id,x])),drafts=new Map(checked(ps).map(x=>[x.student_id,x])),notes=new Map();
  for(const x of checked(ns)){if(!notes.has(x.student_id))notes.set(x.student_id,[]);notes.get(x.student_id).push(x)}
  const result=await Promise.all(students.map(async s=>{const g=grades.get(s.student_id)||{},p=drafts.get(s.student_id)||{},remark=String(g.remarks||"").trim();const rv=!!p.remarks_hash&&behavioral(remark)&&await sha(remark)===p.remarks_hash;return makeRow(s,g,p,notes.get(s.student_id),rv)}));
  return response({ok:true,rows:result});
 }
 if(typeof body.student_id!=="string"||!ids.includes(body.student_id))return fail("not_found",404);
 if(body.action==="notes"){
  const ns=checked(await noteQuery().eq("student_id",body.student_id).order("note_date",{ascending:false}).limit(1000));
  const g=checked(await db.from("afaq_official_math_grades").select("remarks").eq("student_id",body.student_id).eq("academic_year",year).eq("term",term).limit(1))[0];
  return response({ok:true,notes:ns.map(x=>({id:x.id,date:x.note_date,category:x.category,description:x.description})),remarks:g?.remarks||"",remarks_eligible:behavioral(String(g?.remarks||"").trim())});
 }
 const pos=body.positive_override,neg=body.negative_override;
 if(!valid(pos)||!valid(neg))return fail("invalid_points");
 let noteId=neg>0?String(body.note_id||""):null,remarksHash=null;
 if(neg>0){
  if(body.confirmed!==true)return fail("note_required");
  if(noteId==="remarks"){
   const g=checked(await db.from("afaq_official_math_grades").select("remarks").eq("student_id",body.student_id).eq("academic_year",year).eq("term",term).limit(1))[0];
   const remark=String(g?.remarks||"").trim();if(!behavioral(remark))return fail("note_required");
   remarksHash=await sha(remark);noteId=null;
  }else{
   if(!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(noteId))return fail("note_required");
   if(!checked(await noteQuery().eq("student_id",body.student_id).eq("id",noteId).limit(1)).length)return fail("note_required");
  }
 }
 const old=checked(await db.from(table).select("positive_override,source").eq("student_id",body.student_id).eq("academic_year",year).eq("term",term).limit(1))[0];
 const source=old?.positive_override===pos&&old?.source==="teacher_supplied"?"teacher_supplied":"manual_review";
 const q=await db.from(table).upsert({student_id:body.student_id,academic_year:year,term,positive_override:pos,negative_override:neg,note_id:noteId,remarks_hash:remarksHash,source,updated_by:actor.role+":"+actor.username,updated_at:new Date().toISOString()},{onConflict:"student_id,academic_year,term"});
 if(q.error)throw q.error;return response({ok:true});
 }catch(err){console.error("participation preview failed",err?.code||"");return fail("unavailable",500)}
});
