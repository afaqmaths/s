import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.95.0";

const URL=Deno.env.get("SUPABASE_URL")||"";
let SECRET=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
try{SECRET=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||SECRET}catch{}
const db=createClient(URL,SECRET,{auth:{persistSession:false,autoRefreshToken:false}});
const ORIGINS=new Set(["https://afaqmaths.github.io","http://localhost:8000","http://127.0.0.1:8000","http://localhost:5500","http://127.0.0.1:5500"]);
const CLASSES=["السادس / ٤","السادس / ٥","السادس / ٦"] as const;
const YEAR="2026/2027";
// V117: Term 1 final marks remain unpublished to students until explicit release.
// The dates printed on the home announcement are notification dates, not publication authorization.
async function v170FinalReleased(){const q=await db.from("afaq_settings").select("value").eq("key","term1_final_results_release_v169").maybeSingle();if(q.error)throw q.error;const v=q.data?.value;return v?.released===true&&v?.director_approved===true&&Date.parse(v.approved_at)>=Date.parse("2026-12-30T00:00:00+04:00")&&Date.now()>=Date.parse("2026-12-30T00:00:00+04:00");}
async function studentFinalReleased(term:number){return term!==1||await v170FinalReleased();}
const withoutFinal=(r:any)=>r?{...r,final_exam:null}:r;
const FIELDS=[["oral_1",5,"الأعمال الشفوية ١"],["oral_2",5,"الأعمال الشفوية ٢"],
 ["homework_1",5,"الواجبات المنزلية ١"],["homework_2",5,"الواجبات المنزلية ٢"],
 ["question_1",5,"السؤال القصير الأول"],["question_2",5,"السؤال القصير الثاني"],
 ["exam_1",10,"الاختبار القصير الأول"],["exam_2",10,"الاختبار القصير الثاني"],
 ["project",10,"المشروع"],["final_exam",40,"الاختبار النهائي"]] as const;
type Session={role:string;username:string;student_id:string|null;token_hash:string};
const esc=(s:unknown,n=100)=>String(s??"").trim().slice(0,n);
const digits=(v:unknown)=>esc(v,150).replace(/[٠-٩۰-۹]/g,x=>{
 const i="٠١٢٣٤٥٦٧٨٩".indexOf(x);return String(i>=0?i:"۰۱۲۳۴۵۶۷۸۹".indexOf(x))
});
const sum=(values:number[])=>values.reduce((a,b)=>a+b,0);
const roleRead=(r:string)=>["supervisor","supervisor_assistant","director","deputy","teacher"].includes(r);
const roleEdit=(r:string)=>["supervisor","supervisor_assistant","teacher"].includes(r);
const header=(origin:string)=>({
 "Content-Type":"application/json; charset=utf-8",
 "Access-Control-Allow-Origin":ORIGINS.has(origin)?origin:"https://afaqmaths.github.io",
 "Access-Control-Allow-Headers":"authorization,content-type,x-client-info",
 "Access-Control-Allow-Methods":"POST, OPTIONS",
 "Cache-Control":"no-store",Vary:"Origin"
});
const ok=(o:string,data:Record<string,unknown>,status=200)=>new Response(JSON.stringify({ok:true,...data}),{status,headers:header(o)});
const fail=(o:string,error:string,status=400)=>new Response(JSON.stringify({ok:false,error}),{status,headers:header(o)});
async function hash(s:string){const out=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));
 return [...new Uint8Array(out)].map(x=>x.toString(16).padStart(2,"0")).join("");
}
async function authenticate(req:Request):Promise<Session|null>{
 const bearer=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
 if(bearer.length<35||bearer.length>128)return null;
 const {data,error}=await db.from("afaq_sessions").select("role,username,student_id,token_hash,revoked_at,expires_at")
 .eq("token_hash",await hash(bearer)).maybeSingle();
 if(error)throw error;
 if(!data||data.revoked_at||new Date(data.expires_at).getTime()<=Date.now())return null;
 return data as Session;
}
async function authenticateTeacher(req:Request):Promise<Session|null>{
 const bearer=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
 if(!/^[a-f0-9]{64}$/.test(bearer))return null;
 const q=await db.from("afaq_owner_teacher_sessions").select("username,credential_version,token_hash").eq("token_hash",await hash(bearer)).gt("expires_at",new Date().toISOString()).maybeSingle();
 if(q.error)throw q.error;if(!q.data||q.data.username!=="1MA4")return null;
 const c=await db.from("afaq_owner_teacher_credentials").select("active,must_change,updated_at").eq("username",q.data.username).maybeSingle();
 if(c.error)throw c.error;if(!c.data?.active||c.data.must_change||c.data.updated_at!==q.data.credential_version)return null;
 return {role:"teacher",username:q.data.username,student_id:null,token_hash:q.data.token_hash};
}
function getTerm(raw:unknown){const n=Number(digits(raw));return n===1||n===2?n:null}
function parseScore(v:unknown,max:number):number|null|undefined{
 if(v===null||v===undefined||v==="")return null;
 const text=digits(v);
 if(!/^\d+$/.test(text))return undefined;
 const n=Number(text);
 return Number.isInteger(n)&&n>=0&&n<=max?n:undefined;
}
const scoreLevel=(v:number)=>v>=90?{ar:"أ",latin:"A"}:
 v>=80?{ar:"ب",latin:"B"}:
 v>=65?{ar:"ج",latin:"C"}:
 v>=50?{ar:"د",latin:"D"}:{ar:"هـ",latin:"E"};
function calculated(row:Record<string,any>|null){
 const data:Record<string,number|null>={};for(const [field] of FIELDS)data[field]=row?.[field]??null;
 const coursework=FIELDS.slice(0,9);
 const observed=coursework.filter(([field])=>data[field]!==null);
 const coursework_total=observed.length?sum(observed.map(([field])=>Number(data[field]))):null;
 const coursework_complete=observed.length===9;
 const final_present=data.final_exam!==null;
 const complete=coursework_complete&&final_present;
 const total=complete?Number(coursework_total)+Number(data.final_exam):null;
 return {...data,coursework_total,coursework_complete,coursework_recorded:observed.length,
  final_present,complete,total,level:total===null?null:scoreLevel(total),
  diagnostic_score:row?.diagnostic_score??null,diagnostic_max:Number(row?.diagnostic_max??10),
  remarks:row?.remarks||"",
  a_plus_points:row?.a_plus_points??null,a_plus_second:row?.a_plus_second??null,a_minus_points:row?.a_minus_points??null,
  status:row?.status||"not_started",revision:row?.revision||0,
  updated_at:row?.updated_at||null,approved_at:row?.approved_at||null,recorded_by:row?.recorded_by||null};
}
const dataColumns="student_id,academic_year,term,diagnostic_score,diagnostic_max,remarks,a_plus_points,a_plus_second,a_minus_points,oral_1,oral_2,homework_1,homework_2,question_1,question_2,exam_1,exam_2,project,final_exam,status,revision,created_at,updated_at,approved_at,recorded_by";

// An official assessment is written into two legacy signal keys; count it once.
function signalIdentity(key:string){
 const p=key.split(":");
 if(p[0]==="official"){
  if(p.length===3&&/^\d+$/.test(p[1]))return "official:"+p[1]+":"+p[2];
  if(p.length===4&&/^t\d+$/.test(p[2]))return "official:"+p[2].slice(1)+":"+p[3];
 }
 return key;
}
type Differentiation={enrichment_count:number;remedial_count:number;band:string};
const emptyDifferentiation=():Differentiation=>({enrichment_count:0,remedial_count:0,band:"standard"});
async function studentDifferentiation(studentIds:string[]):Promise<Map<string,Differentiation>>{
 const output=new Map<string,Differentiation>();
 if(!studentIds.length)return output;
 const {data,error}=await db.from("afaq_learning_signals")
  .select("student_id,source_key,track,percentage")
  .eq("active",true).in("student_id",studentIds).in("track",["remedial","enrichment"]).limit(5000);
 if(error)throw error;
 const grouped=new Map<string,{enrichment:Set<string>;remedial:Set<string>}>();
 for(const signal of data||[]){
  const track=signal.track;
  if(track==="enrichment"&&Number(signal.percentage)<85)continue;
  if(!grouped.has(signal.student_id))grouped.set(signal.student_id,{enrichment:new Set(),remedial:new Set()});
  const group=grouped.get(signal.student_id)!;
  const key=signalIdentity(String(signal.source_key||""));
  if(track==="remedial")group.remedial.add(key);
  else if(track==="enrichment")group.enrichment.add(key);
 }
 for(const [id,group] of grouped){
  const enrichment_count=group.enrichment.size,remedial_count=group.remedial.size;
  output.set(id,{enrichment_count,remedial_count,
   band:remedial_count>0?"remedial":enrichment_count>3?"enrichment_high":
    enrichment_count>0?"enrichment_low":"standard"});
 }
 return output;
}
async function classReport(className:string,term:number){
 const r=await db.from("competition_students")
  .select("student_id,serial_no,class_name,full_name,display_name")
  .eq("active",true).eq("class_name",className).order("serial_no");
 if(r.error)throw r.error;
 const roster=r.data||[];
 const ids=roster.map(x=>x.student_id);
 let registers:any[]=[];
 if(ids.length){
  const rows=await db.from("afaq_official_math_grades").select(dataColumns)
   .eq("academic_year",YEAR).eq("term",term).in("student_id",ids);
  if(rows.error)throw rows.error;registers=rows.data||[];
 }
 const byId=new Map(registers.map(x=>[x.student_id,x]));
 const differentiation=await studentDifferentiation(ids);
 const students=roster.map(s=>{
  const marks=calculated(byId.get(s.student_id)||null);
  const plus=marks.a_plus_points,second=marks.a_plus_second,minus=marks.a_minus_points;
  // Do not import previous assessments. Blank until newly entered for this term.
  const indicator100=(plus===null&&second===null&&minus===null)?null:Math.min(100,Math.max(0,Number(plus||0)+Number(second||0)-Number(minus||0)));
  const indicator20=indicator100===null?null:indicator100/5; // compatibility field only; V5 uses indicator100
  return {student_id:s.student_id,serial_no:s.serial_no,class_name:s.class_name,
   full_name:s.full_name||s.display_name,marks,a_indicator100:indicator100,a_indicator20:indicator20,
   a_plus_points:plus,a_plus_second:second,a_minus_points:minus,
   differentiation:differentiation.get(s.student_id)||emptyDifferentiation()};
 });
 const timestamps=registers.map(x=>x.updated_at).filter(Boolean).sort();
 return {academic_year:YEAR,term,class_name:className,students,count:students.length,
  updated_at:timestamps.length?timestamps[timestamps.length-1]:null,
  generated_at:new Date().toISOString(),
  approved_count:registers.filter(x=>x.status==="approved").length,
  complete_count:registers.filter(x=>calculated(x).complete).length,
  coursework_full_count:registers.filter(x=>calculated(x).coursework_complete).length};
}
async function ensureRoster(serial:unknown,cls:string){
 const n=Number(digits(serial));
 if(!Number.isInteger(n)||n<1||n>100||!CLASSES.includes(cls as any))return null;
 const r=await db.from("competition_students").select("student_id,serial_no,class_name,full_name,display_name")
 .eq("active",true).eq("class_name",cls).eq("serial_no",n).maybeSingle();
 if(r.error)throw r.error;return r.data;
}
async function existing(studentId:string,term:number){
 const r=await db.from("afaq_official_math_grades").select(dataColumns)
 .eq("student_id",studentId).eq("academic_year",YEAR).eq("term",term).maybeSingle();
 if(r.error)throw r.error;return r.data;
}

const PROGRESS_BUCKET="afaq-private-assessments";
const PROGRESS_FIELDS=["diagnostic_score",...FIELDS.map(x=>x[0]),"remedial","enrichment"];
function stage(row:any){
 let earned=0,max=0;for(const [k,m] of FIELDS){const v=row?.[k];if(v!=null&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=m){earned+=Number(v);max+=m}}
 let diagnostic=false;if(!max&&row?.diagnostic_score!=null&&Number(row.diagnostic_score)>=0&&Number(row.diagnostic_score)<=Number(row.diagnostic_max||10)){earned=Number(row.diagnostic_score);max=Number(row.diagnostic_max||10);diagnostic=true}
 const ratio=max?earned/max*100:null,level=ratio===null?"none":ratio>=90?"a":ratio>=80?"b":ratio>=65?"c":ratio>=50?"d":"e";
 return {earned,max,percent:ratio,level,diagnostic,track:["a","b"].includes(level)?"enrichment":["d","e"].includes(level)?"remedial":"standard"};
}
async function progressParent(req:Request):Promise<Session|null>{
 const bearer=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
 if(bearer.length<35||bearer.length>128)return null;
 const q=await db.from("afaq_parent_sessions").select("student_id,expires_at,token_hash").eq("token_hash",await hash(bearer)).maybeSingle();
 if(q.error)throw q.error;if(!q.data||Date.parse(q.data.expires_at)<=Date.now())return null;
 const c=await db.from("afaq_parent_codes").select("active").eq("student_id",q.data.student_id).maybeSingle();if(c.error)throw c.error;if(c.data?.active!==true)return null;
 return {role:"parent",student_id:q.data.student_id,username:"parent",token_hash:q.data.token_hash};
}
async function progressPermission(id:string,term:number){
 const r=await db.from("afaq_progress_permissions").select("student_visible,parent_visible,notes_visible").eq("student_id",id).eq("academic_year",YEAR).eq("term",term).maybeSingle();
 if(r.error)throw r.error;// A student and their authenticated guardian can read saved marks by default. Explicit denials and private notes are retained.
 return r.data||{student_visible:true,parent_visible:true,notes_visible:false};
}
function progressHistory(audit:any[],current:any,term:number){
 const history:any[]=[];const records=audit.flatMap(a=>[{row:a.before_record,time:a.changed_at},{row:a.after_record,time:a.changed_at}]);
 const first=[...records.map(a=>a.row),current].find(r=>r?.diagnostic_score!=null);
 if(term===1&&first){const m=Number(first.diagnostic_max||10),v=Number(first.diagnostic_score);if(m>0&&v>=0&&v<=m)history.push({at:"2026-09-07T00:00:00+04:00",...stage({diagnostic_score:v,diagnostic_max:m}),kind:"diagnostic"})}
 // Use after_record timestamps only, never fabricate dates for earlier marks.
 for(const a of [...audit.map(a=>({row:a.after_record,time:a.changed_at})),{row:current,time:current?.updated_at}]){
  if(!a.row||!a.time)continue;const v=stage(a.row);if(v.percent===null||v.diagnostic)continue;
  const last=history.at(-1);if(last&&last.kind!=="diagnostic"&&last.earned===v.earned&&last.max===v.max)continue;
  history.push({at:a.time,...v,kind:"saved"});
 }
 return history;
}
async function progressData(origin:string,b:any,u:Session,previewRelease=false){
 const action=esc(b.action,50),term=getTerm(b.term);if(!term)return fail(origin,"invalid_term");
 const staff=roleEdit(u.role),own=u.role==="student"||u.role==="parent";
 const finalReleased=staff||previewRelease||await studentFinalReleased(term);
 if(!staff&&!own)return fail(origin,"forbidden",403);
 const id=staff?esc(b.student_id,100):u.student_id;if(!id)return fail(origin,"student_not_found",404);
 const stu=await db.from("competition_students").select("student_id,full_name,serial_no,class_name,active").eq("student_id",id).maybeSingle();if(stu.error)throw stu.error;if(!stu.data?.active)return fail(origin,"student_not_found",404);
 const perm=await progressPermission(id,term);
 if(!staff&&!(u.role==="student"?perm.student_visible:perm.parent_visible))return action==="progress_detail"?ok(origin,{allowed:false}):fail(origin,"forbidden",403);
 const actor=u.role+":"+u.username;
 if(action==="progress_permission"){
  if(u.role!=="supervisor")return fail(origin,"forbidden",403);
  if(["student_visible","parent_visible","notes_visible"].some(k=>typeof b[k]!=="boolean"))return fail(origin,"invalid_permission");
  const r=await db.from("afaq_progress_permissions").upsert({student_id:id,academic_year:YEAR,term,student_visible:b.student_visible,parent_visible:b.parent_visible,notes_visible:b.notes_visible,updated_at:new Date().toISOString(),updated_by:actor});if(r.error)throw r.error;return ok(origin,{saved:true});
 }
 if(action==="progress_detail"){
  const [r,a,d,n,lp]=await Promise.all([
   existing(id,term),
   db.from("afaq_official_math_audit").select("before_record,after_record,changed_at,id").eq("student_id",id).eq("academic_year",YEAR).eq("term",term).order("changed_at").order("id").limit(1000),
   db.from("afaq_progress_documents").select("id,field,title,mime_type,size_bytes,visible,created_at").eq("student_id",id).eq("academic_year",YEAR).eq("term",term).order("created_at",{ascending:false}),
   db.from("afaq_school_daily_notes").select("id,note_date,category,description,action_taken,visible_to_student").eq("student_id",id).eq("active",true).in("category",["daily","behavior"]).order("note_date",{ascending:false}).limit(100),
   db.from("afaq_learning_progress_summary").select("track,completed_questions,total_attempts,initially_correct,currently_correct").eq("student_id",id)
  ]);if(a.error||d.error||n.error||lp.error)throw a.error||d.error||n.error||lp.error;
  const visibleRecord=finalReleased?r:withoutFinal(r);
  const visibleAudit=finalReleased?(a.data||[]):(a.data||[]).map(x=>({...x,before_record:withoutFinal(x.before_record),after_record:withoutFinal(x.after_record)}));
  const marks=calculated(visibleRecord);const current=stage(visibleRecord);const safeMarks:any={};for(const k of ["diagnostic_score","diagnostic_max",...FIELDS.map(x=>x[0]),"a_plus_points","a_plus_second","a_minus_points"])safeMarks[k]=(marks as any)[k];
  return ok(origin,{allowed:true,student:{student_id:id,full_name:stu.data.full_name,class_name:stu.data.class_name,serial_no:stu.data.serial_no},term,academic_year:YEAR,final_released:finalReleased,assessment_status:marks.status,updated_at:marks.updated_at,stage:current,marks:safeMarks,history:progressHistory(visibleAudit,visibleRecord,term),documents:(d.data||[]).filter(x=>(staff||x.visible===true)&&(finalReleased||x.field!=="final_exam")),notes:staff?(n.data||[]):perm.notes_visible?(n.data||[]).filter(x=>x.visible_to_student===true):[],remarks:staff||perm.notes_visible?marks.remarks:"",progress:lp.data||[],...(staff?{permissions:perm}: {})});
 }
 if(action==="progress_upload"){
  if(!staff)return fail(origin,"forbidden",403);
  const field=esc(b.field,40),title=esc(b.title,160),mime=esc(b.mime_type,80),encoded=String(b.base64||"");
  const ext:any={"application/pdf":"pdf","image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
  if(!PROGRESS_FIELDS.includes(field as any)||title.length<2||!ext[mime]||encoded.length>7200000||!/^[A-Za-z0-9+/=]+$/.test(encoded))return fail(origin,"invalid_attachment");
  let bytes:Uint8Array;try{bytes=Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))}catch{return fail(origin,"invalid_attachment")}
  const valid=mime==="application/pdf"?bytes[0]===37&&bytes[1]===80&&bytes[2]===68&&bytes[3]===70:mime==="image/jpeg"?bytes[0]===255&&bytes[1]===216:mime==="image/png"?bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71:bytes[0]===82&&bytes[1]===73&&bytes[2]===70&&bytes[3]===70&&bytes[8]===87&&bytes[9]===69&&bytes[10]===66&&bytes[11]===80;
  if(!valid||bytes.length<10||bytes.length>5242880)return fail(origin,"invalid_attachment");
  const path="progress/"+crypto.randomUUID()+"."+ext[mime];const upload=await db.storage.from(PROGRESS_BUCKET).upload(path,bytes,{contentType:mime,upsert:false});if(upload.error)throw upload.error;
  const r=await db.from("afaq_progress_documents").insert({student_id:id,academic_year:YEAR,term,field,title,file_path:path,mime_type:mime,size_bytes:bytes.length,visible:field!=="remedial"&&field!=="enrichment"&&b.visible!==false,updated_by:actor}).select("id").single();if(r.error){await db.storage.from(PROGRESS_BUCKET).remove([path]);throw r.error}return ok(origin,{saved:true,id:r.data.id});
 }
 if(["progress_file","progress_edit_file","progress_delete_file"].includes(action)){
  const doc=esc(b.id,50);if(!/^[a-f0-9-]{36}$/i.test(doc))return fail(origin,"invalid_attachment");
  const r=await db.from("afaq_progress_documents").select("*").eq("id",doc).eq("student_id",id).eq("academic_year",YEAR).eq("term",term).maybeSingle();if(r.error)throw r.error;if(!r.data||(!staff&&!r.data.visible)||(!finalReleased&&r.data.field==="final_exam"))return fail(origin,"forbidden",403);
  if(action==="progress_file"){const q=await db.storage.from(PROGRESS_BUCKET).createSignedUrl(r.data.file_path,60);if(q.error)throw q.error;return ok(origin,{url:q.data.signedUrl})}
  if(!staff)return fail(origin,"forbidden",403);
  if(action==="progress_edit_file"){const title=esc(b.title,160);if(title.length<2||typeof b.visible!=="boolean")return fail(origin,"invalid_attachment");if(b.visible!==r.data.visible&&u.role!=="supervisor")return fail(origin,"forbidden",403);const q=await db.from("afaq_progress_documents").update({title,visible:b.visible,updated_at:new Date().toISOString(),updated_by:actor}).eq("id",doc);if(q.error)throw q.error;return ok(origin,{saved:true})}
  const q=await db.from("afaq_progress_documents").delete().eq("id",doc);if(q.error)throw q.error;await db.storage.from(PROGRESS_BUCKET).remove([r.data.file_path]);return ok(origin,{deleted:true});
 }
 return fail(origin,"unknown_action",404);
}

async function publicTerm1Summary(origin:string,previewRelease=false){
 if(!previewRelease&&!await studentFinalReleased(1))return ok(origin,{released:false});
 const classes=await Promise.all(CLASSES.map(async class_name=>{
  const roster=await db.from("competition_students").select("student_id").eq("active",true).eq("class_name",class_name);if(roster.error)throw roster.error;
  const ids=(roster.data||[]).map(r=>r.student_id);
  const q=await db.from("afaq_official_math_grades").select("student_id,"+FIELDS.map(x=>x[0]).join(",")).eq("academic_year",YEAR).eq("term",1).in("student_id",ids);if(q.error)throw q.error;
  const rows=(q.data||[]).map(calculated).filter(m=>m.complete);
  const levels={A:0,B:0,C:0,D:0,E:0};for(const x of rows)levels[x.level.latin]++;
  const average=(k:string)=>rows.length?Math.round(rows.reduce((s,x)=>s+Number(x[k]),0)/rows.length*100)/100:null;
  return {class_name,count:ids.length,complete:rows.length,average_40:average("final_exam"),average_60:average("coursework_total"),average_100:average("total"),levels};
 }));
 return ok(origin,{released:true,academic_year:YEAR,term:1,classes});
}

// V180: shared ordinary student result read, with a supervisor-only internal simulation flag.
async function studentApproved(origin:string,u:Session,previewRelease=false){
 if(u.role!=="student"||!u.student_id)return fail(origin,"forbidden",403);
 const q=await db.from("afaq_official_math_grades").select(dataColumns)
  .eq("student_id",u.student_id).eq("academic_year",YEAR).eq("status","approved").order("term");
 if(q.error)throw q.error;
 const released=previewRelease||await studentFinalReleased(1);
 return ok(origin,{terms:(q.data||[]).map(x=>({term:x.term,final_released:x.term!==1||released,...calculated(x.term!==1||released?x:withoutFinal(x))}))});
}
const simulationActions=new Set(["supervisor_preview_progress","supervisor_preview_approved","supervisor_preview_summary","supervisor_preview_file"]);
async function supervisorPreviewResults(origin:string,body:any,session:Session){
 // Never allow a student/parent token, or a client-provided release flag, to lift the genuine gate.
 if(session.role!=="supervisor")return fail(origin,"forbidden",403);
 const id=esc(body.student_id,100);
 if(!id)return fail(origin,"student_not_found",404);
 const student=await db.from("competition_students").select("student_id,class_name,active").eq("student_id",id).eq("active",true).maybeSingle();
 if(student.error)throw student.error;
 if(!student.data||!CLASSES.includes(student.data.class_name as any))return fail(origin,"student_not_found",404);
 const selected:Session={role:"student",student_id:student.data.student_id,username:"preview",token_hash:session.token_hash};
 if(body.action==="supervisor_preview_summary")return await publicTerm1Summary(origin,true);
 if(body.action==="supervisor_preview_approved")return await studentApproved(origin,selected,true);
 // Reuse the real student response shape, including explicit permissions and filtering of private notes/documents.
 return await progressData(origin,{action:body.action==="supervisor_preview_file"?"progress_file":"progress_detail",term:body.term,id:body.id},selected,true);
}

Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 if(req.method==="OPTIONS")return new Response("ok",{headers:header(origin)});
 if(req.method!=="POST")return fail(origin,"method_not_allowed",405);
 if(origin&&!ORIGINS.has(origin))return fail(origin,"origin_not_allowed",403);
 try{
  let body:any;try{body=await req.json()}catch{return fail(origin,"invalid_json")}
  const action=esc(body?.action,50);
  if(action==="public_term1_summary")return await publicTerm1Summary(origin);
  const isProgress=action.startsWith("progress_");
  const session=await authenticate(req)||await authenticateTeacher(req)||(isProgress?await progressParent(req):null);
  if(!session)return fail(origin,"unauthorized",401);
  if(simulationActions.has(action))return await supervisorPreviewResults(origin,{...body,action},session);
  // Director access is exclusively through the individually revocable V166 read-only service.
  if(session.role==="director")return fail(origin,"director_access_center",403);
  if(session.role==="teacher"){
   const allowed=["class_report","all_reports","save_row","save_batch","row_audit","lesson_participation","lesson_participation_list","progress_detail","progress_upload","progress_file","progress_edit_file","progress_delete_file"];
   if(!allowed.includes(action))return fail(origin,"forbidden",403);
   const scope=await db.from("afaq_owner_teacher_classes").select("class_name").eq("username",session.username);
   if(scope.error)throw scope.error;
   const classes=new Set((scope.data||[]).map(r=>r.class_name));
   if(action==="all_reports"){if(!CLASSES.every(c=>classes.has(c)))return fail(origin,"forbidden",403);}
   else if(isProgress){
    const person=await db.from("competition_students").select("class_name").eq("student_id",esc(body.student_id,100)).eq("active",true).maybeSingle();
    if(person.error)throw person.error;if(!person.data||!classes.has(person.data.class_name))return fail(origin,"forbidden",403);
   }else if(!classes.has(esc(body.class_name,40)))return fail(origin,"forbidden",403);
   if(action.startsWith("lesson_participation")){
    const record=await db.from("afaq_owner_teacher_records").select("record_id").eq("username",session.username).eq("record_id",Number(body.lesson_id)).maybeSingle();
    if(record.error)throw record.error;if(!record.data)return fail(origin,"forbidden",403);
   }
  }
  if(isProgress)return await progressData(origin,body,session);
  if(action==="student_approved")return await studentApproved(origin,session);
  if(!roleRead(session.role))return fail(origin,"forbidden",403);
  if(action==="class_report"){
   const cls=esc(body.class_name,40),term=getTerm(body.term);
   if(!CLASSES.includes(cls as any)||!term)return fail(origin,"invalid_class_or_term");
   return ok(origin,{report:await classReport(cls,term)});
  }
  if(action==="all_reports"){
   const term=getTerm(body.term);
   if(!term)return fail(origin,"invalid_term");
   const reports=await Promise.all(CLASSES.map(c=>classReport(c,term)));
   return ok(origin,{academic_year:YEAR,term,reports,generated_at:new Date().toISOString()});
  }
  if(action==="lesson_participation"||action==="lesson_participation_list"){
   if(!roleEdit(session.role))return fail(origin,"forbidden",403);
   const lesson=Number(body.lesson_id),cls=esc(body.class_name,40);
   if(!Number.isSafeInteger(lesson)||lesson<1||!CLASSES.includes(cls as any))return fail(origin,"invalid_lesson_or_class");
   const l=await db.from("afaq_teacher_records").select("id,academic_year,semester,body").eq("id",lesson).eq("record_type","lesson_plan").eq("archived",false).eq("academic_year",YEAR).maybeSingle();
   if(l.error)throw l.error;if(!l.data)return fail(origin,"lesson_not_found",404);
   const term=Number(l.data.semester);if(!getTerm(term))return fail(origin,"invalid_term");
   if(action==="lesson_participation_list"){
    const r=await db.from("afaq_lesson_participation_v56").select("student_id,lesson_date,activity,kind,points,after_a,created_at").eq("lesson_id",lesson).eq("class_name",cls).order("created_at",{ascending:false}).limit(200);
    if(r.error)throw r.error;
    return ok(origin,{events:r.data||[],report:await classReport(cls,term)});
   }
   const batch=esc(body.batch_id,36),date=esc(body.lesson_date,10),activity=esc(body.activity,120),kind=esc(body.kind,10),points=Number(body.points),students=body.students;
   if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(batch)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!activity||!["plus","minus"].includes(kind)||!Number.isInteger(points)||points<1||points>100||!Array.isArray(students)||students.length<1||students.length>40||students.some((x:unknown)=>!Number.isInteger(x)||Number(x)<1||Number(x)>100))return fail(origin,"invalid_participation");
   const r=await db.rpc("afaq_apply_lesson_participation_v56",{p_batch:batch,p_lesson:lesson,p_class:cls,p_date:date,p_activity:activity,p_kind:kind,p_points:points,p_students:students,p_actor:session.role+":"+session.username});
   if(r.error){const msg=String(r.error.message);return fail(origin,/^(invalid_participation|invalid_student:|approved_reopen_first:|positive_cap:|negative_cap:|class_not_selected|lesson_not_found|batch_conflict)/.test(msg)?msg:"participation_save_failed",409)}
   return ok(origin,{result:r.data});
  }
  if(action==="save_batch"){
   if(!roleEdit(session.role))return fail(origin,"forbidden",403);
   const cls=esc(body.class_name,40),term=getTerm(body.term);
   if(!CLASSES.includes(cls as any)||!term)return fail(origin,"invalid_class_or_term");
   const incoming=body.rows;
   if(!Array.isArray(incoming)||incoming.length<1||incoming.length>100)return fail(origin,"invalid_batch_size");
   const rosterResult=await db.from("competition_students")
     .select("student_id,serial_no").eq("active",true).eq("class_name",cls);
   if(rosterResult.error)throw rosterResult.error;
   const bySerial=new Map((rosterResult.data||[]).map(s=>[s.serial_no,s.student_id]));
   const ids=(rosterResult.data||[]).map(s=>s.student_id);
   let existingRows:any[]=[];
   if(ids.length){
    const current=await db.from("afaq_official_math_grades").select(dataColumns)
      .eq("academic_year",YEAR).eq("term",term).in("student_id",ids);
    if(current.error)throw current.error;existingRows=current.data||[];
   }
   const byId=new Map(existingRows.map(s=>[s.student_id,s]));
   const seenSerials=new Set<number>();
   const prepared:{serial_no:number;student_id:string;expected:number;prev:any;patch:Record<string,unknown>}[]=[];
   // Verify every row and revision before any writes.
   for(const raw of incoming){
    if(!raw||typeof raw!=="object")return fail(origin,"invalid_batch_row");
    const serial=Number(digits(raw.serial_no));
    const id=bySerial.get(serial);
    if(!Number.isInteger(serial)||!id||seenSerials.has(serial))
      return fail(origin,"invalid_student_or_duplicate:"+String(serial),400);
    seenSerials.add(serial);
    const prev=byId.get(id)||null;
    if(prev?.status==="approved")return fail(origin,"approved_reopen_first:"+String(serial),409);
    const expected=Number(raw.expected_revision);
    if(!Number.isInteger(expected)||expected!==(prev?.revision||0))
      return fail(origin,"grade_changed_reload:"+String(serial),409);
    if(raw.diagnostic_max!==undefined&&raw.diagnostic_max!==null&&Number(digits(raw.diagnostic_max))!==10)
      return fail(origin,"invalid_diagnostic_max:"+String(serial),400);
    const diag=raw.diagnostic_score===null||raw.diagnostic_score===undefined||raw.diagnostic_score===""?
      null:Number(digits(raw.diagnostic_score));
    if(diag!==null&&(!Number.isFinite(diag)||diag<0||diag>10))
      return fail(origin,"invalid_diagnostic_score:"+String(serial),400);
    const patch:Record<string,unknown>={diagnostic_max:10,diagnostic_score:diag,remarks:esc(raw.remarks,500)};
    for(const field of ["a_plus_points","a_plus_second","a_minus_points"]){
     if(field==="a_plus_second"&&!Object.hasOwn(raw,field))continue;
     const points=parseScore(raw[field],field==="a_minus_points"?100:50);
     if(points===undefined)return fail(origin,"invalid_mark:"+field+":"+String(serial),400);
     patch[field]=points;
    }
    for(const [field,max] of FIELDS){
     const points=parseScore(raw[field],max);
     if(points===undefined)return fail(origin,"invalid_mark:"+field+":"+String(serial),400);
     patch[field]=points;
    }
    prepared.push({serial_no:serial,student_id:id,expected,prev,patch});
   }
   const actor=session.role+":"+session.username;
   const saved:{serial_no:number;marks:ReturnType<typeof calculated>}[]=[];
   const failed:{serial_no:number;error:string}[]=[];
   let next=0;
   const worker=async()=>{
    while(next<prepared.length){
     const row=prepared[next++];
     try{
      let result:any;
      if(row.prev){
       const response=await db.from("afaq_official_math_grades")
         .update({...row.patch,status:"draft",recorded_by:actor})
         .eq("student_id",row.student_id).eq("academic_year",YEAR).eq("term",term)
         .eq("revision",row.expected).eq("status","draft")
         .select(dataColumns).maybeSingle();
       if(response.error)throw response.error;
       if(!response.data){failed.push({serial_no:row.serial_no,error:"grade_changed_reload"});continue}
       result=response.data;
      }else{
       const response=await db.from("afaq_official_math_grades")
         .insert({student_id:row.student_id,academic_year:YEAR,term,
           ...row.patch,status:"draft",recorded_by:actor})
         .select(dataColumns).single();
       if(response.error){
        if(response.error.code==="23505"){
         failed.push({serial_no:row.serial_no,error:"grade_changed_reload"});continue;
        }
        throw response.error;
       }
       result=response.data;
      }
      saved.push({serial_no:row.serial_no,marks:calculated(result)});
     }catch(err){
      console.error("official_grade_batch_row:",row.serial_no,err instanceof Error?err.message:String(err));
      failed.push({serial_no:row.serial_no,error:"server_error"});
     }
    }
   };
   await Promise.all(Array.from({length:Math.min(prepared.length,4)},()=>worker()));
   const differentiated=await studentDifferentiation(prepared.filter(p=>saved.some(s=>s.serial_no===p.serial_no)).map(p=>p.student_id));
   for(const row of saved){
    const record=prepared.find(p=>p.serial_no===row.serial_no);
    if(record)Object.assign(row,{differentiation:differentiated.get(record.student_id)||emptyDifferentiation()});
   }
   saved.sort((a,b)=>a.serial_no-b.serial_no);
   failed.sort((a,b)=>a.serial_no-b.serial_no);
   return ok(origin,{saved,failed,total_requested:prepared.length});
  }
  if(action==="save_row"){
   if(!roleEdit(session.role))return fail(origin,"forbidden",403);
   const cls=esc(body.class_name,40),term=getTerm(body.term);
   if(!CLASSES.includes(cls as any)||!term)return fail(origin,"invalid_class_or_term");
   const person=await ensureRoster(body.serial_no,cls);
   if(!person)return fail(origin,"student_not_found",404);
   const prev=await existing(person.student_id,term);
   if(prev?.status==="approved")return fail(origin,"approved_reopen_first",409);
   const expected=Number(body.expected_revision);
   if(!Number.isInteger(expected)||expected!==(prev?.revision||0))return fail(origin,"grade_changed_reload",409);
   const patch:Record<string,unknown>={};
   const diagnostic_max=10;
   if(body.diagnostic_max!==undefined&&body.diagnostic_max!==null&&Number(digits(body.diagnostic_max))!==10)return fail(origin,"invalid_diagnostic_max",400);
   const diag=body.diagnostic_score===null||body.diagnostic_score===undefined||body.diagnostic_score===""?
    null:Number(digits(body.diagnostic_score));
   if(diag!==null&&(!Number.isFinite(diag)||diag<0||diag>diagnostic_max))
     return fail(origin,"invalid_diagnostic_score",400);
   const remarks=esc(body.remarks,500);
   patch.diagnostic_score=diag;
   patch.diagnostic_max=diagnostic_max;
   patch.remarks=remarks;
   for(const key of ["a_plus_points","a_plus_second","a_minus_points"]){
    if(key==="a_plus_second"&&!Object.hasOwn(body,key))continue;
    const points=parseScore(body[key],key==="a_minus_points"?100:50);
    if(points===undefined)return fail(origin,"invalid_mark:"+key,400);
    patch[key]=points;
   }
   for(const [key,max] of FIELDS){
    const value=parseScore(body[key],max);
    if(value===undefined)return fail(origin,"invalid_mark:"+key,400);
    patch[key]=value;
   }
   const actor=session.role+":"+session.username;
   let result:any;
   if(prev){
    const update=await db.from("afaq_official_math_grades")
     .update({...patch,status:"draft",recorded_by:actor})
     .eq("student_id",person.student_id).eq("academic_year",YEAR).eq("term",term)
     .eq("revision",prev.revision).select(dataColumns).maybeSingle();
    if(update.error)throw update.error;
    if(!update.data)return fail(origin,"grade_changed_reload",409);result=update.data;
   }else{
    const save=await db.from("afaq_official_math_grades").insert({
     student_id:person.student_id,academic_year:YEAR,term,
     ...patch,status:"draft",recorded_by:actor
    }).select(dataColumns).single();
    if(save.error){
     if(save.error.code==="23505")return fail(origin,"grade_changed_reload",409);
     throw save.error;
    }
    result=save.data;
   }
   return ok(origin,{serial_no:person.serial_no,class_name:cls,marks:calculated(result)});
  }
  if(action==="approve_row"||action==="reopen_row"){
   if(session.role!=="supervisor")return fail(origin,"supervisor_only",403);
   const cls=esc(body.class_name,40),term=getTerm(body.term);
   if(!CLASSES.includes(cls as any)||!term)return fail(origin,"invalid_class_or_term");
   const person=await ensureRoster(body.serial_no,cls);
   if(!person)return fail(origin,"student_not_found",404);
   const prev=await existing(person.student_id,term);
   if(!prev)return fail(origin,"no_grades_to_approve",404);
   const expected=Number(body.expected_revision);
   if(!Number.isInteger(expected)||expected!==prev.revision)return fail(origin,"grade_changed_reload",409);
   if(action==="approve_row"){
    if(prev.status!=="draft")return fail(origin,"already_approved",409);
    if(!calculated(prev).complete)return fail(origin,"incomplete_official_grade",409);
   }else if(prev.status!=="approved")return fail(origin,"not_approved",409);
   const approving=action==="approve_row";
   const patch=approving?{status:"approved",approved_by:session.username,approved_at:new Date().toISOString(),
    recorded_by:session.role+":"+session.username}:
    {status:"draft",approved_by:null,approved_at:null,recorded_by:session.role+":"+session.username};
   const updated=await db.from("afaq_official_math_grades").update(patch)
    .eq("student_id",person.student_id).eq("academic_year",YEAR).eq("term",term)
    .eq("revision",prev.revision).eq("status",approving?"draft":"approved")
    .select(dataColumns).maybeSingle();
   if(updated.error)throw updated.error;
   if(!updated.data)return fail(origin,"grade_changed_reload",409);
   return ok(origin,{serial_no:person.serial_no,marks:calculated(updated.data)});
  }
  if(action==="row_audit"){
   if(!roleEdit(session.role))return fail(origin,"forbidden",403);
   const cls=esc(body.class_name,40),term=getTerm(body.term);
   const person=await ensureRoster(body.serial_no,cls);
   if(!person||!term)return fail(origin,"student_not_found",404);
   const rows=await db.from("afaq_official_math_audit")
    .select("operation,actor,changed_at,id").eq("student_id",person.student_id)
    .eq("academic_year",YEAR).eq("term",term).order("changed_at",{ascending:false}).limit(35);
   if(rows.error)throw rows.error;return ok(origin,{audit:rows.data||[]});
  }
  return fail(origin,"unknown_action",404);
 }catch(e){
  console.error("official_grade_register:",e instanceof Error?e.message:String(e));
  return fail(origin,"server_error",500);
 }
});
