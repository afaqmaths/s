/* V176: supervisor-only role preview read gateway.
 * The original account stays signed in. Scoped downstream tokens never reach the browser.
 * Temporary server-side sessions are removed after each read. All unlisted actions are denied. */
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.95.0";
const url=Deno.env.get("SUPABASE_URL")||"";
let secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
try{secret=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||secret}catch{}
const db=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
const origins=new Set(["https://afaqmaths.github.io","http://localhost:5500","http://127.0.0.1:5500","http://localhost:8000","http://127.0.0.1:8000"]);
const cors=(o:string)=>({"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":origins.has(o)?o:"https://afaqmaths.github.io","Access-Control-Allow-Headers":"authorization,content-type","Access-Control-Allow-Methods":"POST,OPTIONS","Cache-Control":"no-store","Vary":"Origin"});
const reply=(o:string,d:object,status=200)=>new Response(JSON.stringify(d),{status,headers:cors(o)});
const fail=(o:string,error:string,status=400)=>reply(o,{ok:false,error},status);
const str=(v:unknown,n=120)=>String(v??"").trim().slice(0,n);
const val=(r:any)=>{if(r.error)throw r.error;return r.data};
const hex=(b:Uint8Array)=>[...b].map(x=>x.toString(16).padStart(2,"0")).join("");
const sha=async(s:string)=>hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))));
const staffRoles=["director","deputy","supervisor_assistant","it_viewer"];
const roles=new Set(["supervisor",...staffRoles,"teacher","student","demo","parent","visitor"]);
const reads:Record<string,string[]>={
 "afaq-top20-results-v179":["status","list"],
 "afaq-platform-api":["me","dashboard","public_content","content_list","public_roster","students","profile","class_assessments","teacher_records","teacher_record_history","staff_directory","published_lessons","assessment_audit","it_overview"],
 "afaq-contest-v2":["catalog","contest_gate_status","my_certificates","my_results","staff_summary","staff_results","supervisor_reminders","model_assignment_list","model_bank_summary","question_list"],
 "afaq-director-access":["final_release_status","manage","view","open"],
 "afaq-official-math-2026":["public_term1_summary","all_reports","student_approved","class_report","lesson_participation_list","row_audit","progress_detail","progress_file","staff_roster","notes_list"],
 "afaq-companion-2026":["class_report"],
 "afaq-work-library":["list","file_url"],
 "afaq-owner-teacher-v79":["me","records","notes","initiatives","grades"],
 "afaq-student-club-v1":["club_view","club_candidates"],
 "afaq-public-hub":["public_catalog","audio_list","home_promos_public","honor_board_public","honor_board_basis","teacher_initiatives_public","platform_title_public","staff_stats","catalog_admin","home_promos_admin","teacher_initiatives_admin","platform_title_admin","honor_board_admin","audio_admin","parent_profile"],
 "afaq-education-v7":["public","news","matches_today","initiatives_public","weather_cities","initiatives_staff","staff_list","question_list","question_staff"],
 "afaq-school-live-sessions":["list","admin_list"],
 "afaq-portal-controls":["list"],
 "afaq-professional-evidence":["list","open"],
 "afaq-initiative-access":["visibility_status","audience_status","delegates_list","admin_list"]
};
const publicReads:Record<string,string[]>={
 "afaq-top20-results-v179":["status"],
 "afaq-platform-api":["public_content","public_roster","published_lessons"],
 "afaq-contest-v2":["catalog","contest_gate_status"],
 "afaq-public-hub":["public_catalog","audio_list","home_promos_public","honor_board_public","honor_board_basis","teacher_initiatives_public","platform_title_public"],
 "afaq-education-v7":["public","news","matches_today","initiatives_public","weather_cities","question_list"],
 "afaq-school-live-sessions":["list"],
 "afaq-portal-controls":["list"],
 "afaq-initiative-access":["visibility_status","audience_status"],
 "afaq-official-math-2026":["public_term1_summary"]
};
const redactKeys=new Set(["token","access_token","refresh_token","token_hash","pin","pin_hash","pin_salt","pin_iterations","password","password_hash","current_pin","new_pin","student_pin","staff_pin","parent_code","credentials","guardian_phone","parent_phone","phone_number","phone","mobile","contact_phone","guardian_mobile","requester_contact","login_pin","pin_code"]);
function scrub(x:any):any{
 if(Array.isArray(x))return x.map(scrub);
 if(x&&typeof x==="object"){const out:any={};for(const [k,v] of Object.entries(x)){if(!redactKeys.has(k.toLowerCase()))out[k]=scrub(v)}return out}
 return x;
}
async function operator(req:Request){
 const token=(req.headers.get("authorization")||"").replace(/^Bearer /i,"").trim();
 if(token.length<35||token.length>128)return null;
 const data=val(await db.from("afaq_sessions").select("role,username,expires_at,revoked_at").eq("token_hash",await sha(token)).maybeSingle());
 return data?.role==="supervisor"&&!data.revoked_at&&Date.parse(data.expires_at)>Date.now()?{token,username:data.username}:null;
}
async function options(){
 const [accounts,teacher,students,members]=await Promise.all([
  db.from("afaq_accounts").select("role,username,grade").eq("active",true).in("role",[...staffRoles,"demo"]).order("role").order("username").order("grade"),
  db.from("afaq_owner_teacher_credentials").select("username,active,must_change").eq("username","1MA4").maybeSingle(),
  db.from("competition_students").select("student_id,full_name,display_name,class_name,serial_no").eq("active",true).order("class_name").order("serial_no").limit(500),
  db.from("afaq_student_club_members").select("student_id,club_role").eq("active",true)
 ]);
 const club=new Map(val(members).map((x:any)=>[x.student_id,x.club_role]));
 const tr=val(teacher);
 return {accounts:val(accounts),teacher_available:tr?.active===true&&!tr.must_change,students:val(students).map((s:any)=>({student_id:s.student_id,name:s.full_name||s.display_name,class_name:s.class_name,serial_no:s.serial_no,club_role:club.get(s.student_id)||null}))};
}
type Target={role:string,username:string,grade:number|null,student_id:string|null,credential_version?:string};
async function target(raw:any,op:any):Promise<Target|null>{
 const role=str(raw?.role,35);if(!roles.has(role))return null;
 if(role==="supervisor")return {role,username:op.username,grade:null,student_id:null};
 if(role==="visitor")return {role,username:"زائر",grade:null,student_id:null};
 if(role==="student"||role==="parent"){
  const id=str(raw?.student_id,120);if(!id)return null;
  const s=val(await db.from("competition_students").select("student_id,full_name,display_name,active").eq("student_id",id).eq("active",true).maybeSingle());
  return s?{role,username:s.full_name||s.display_name,grade:6,student_id:s.student_id}:null;
 }
 if(role==="teacher"){
  const r=val(await db.from("afaq_owner_teacher_credentials").select("username,active,must_change,updated_at").eq("username","1MA4").maybeSingle());
  return r?.active&&!r.must_change?{role,username:r.username,grade:6,student_id:null,credential_version:r.updated_at}:null;
 }
 const username=str(raw?.username,100);if(!username)return null;
 let q=db.from("afaq_accounts").select("role,username,grade").eq("role",role).eq("username",username).eq("active",true);
 if(role==="demo"){const grade=Number(raw?.grade);if(![5,7,8].includes(grade))return null;q=q.eq("grade",grade)}else q=q.is("grade",null);
 const r=val(await q.maybeSingle());return r?{role,username:r.username,grade:r.grade,student_id:null}:null;
}
async function clubView(t:Target){
 if(t.role==="student"){
  const m=val(await db.from("afaq_student_club_members").select("student_id,club_role,role_tasks,active,joined_at").eq("student_id",t.student_id).eq("active",true).maybeSingle());
  if(!m)return {ok:true,is_member:false,own:null,roster:[],tasks:[]};
 }else if(t.role!=="supervisor")return {ok:false,error:"supervisor_or_student_member_only"};
 const members=val(await db.from("afaq_student_club_members").select("student_id,club_role,role_tasks,joined_at").eq("active",true).order("joined_at"));
 const ids=members.map((x:any)=>x.student_id);
 const people=ids.length?val(await db.from("competition_students").select("student_id,full_name,display_name,class_name,serial_no").in("student_id",ids).eq("active",true)):[];
 const map=new Map(people.map((x:any)=>[x.student_id,x]));
 const roster=members.filter((x:any)=>map.has(x.student_id)).map((m:any)=>{const p:any=map.get(m.student_id);return {...m,name:p.full_name||p.display_name,class_name:p.class_name,serial_no:p.serial_no}});
 let q=db.from("afaq_student_club_tasks").select("id,student_id,title,details,status,due_date,created_at,updated_at").eq("active",true).order("created_at",{ascending:false}).limit(500);
 if(t.role==="student")q=q.eq("student_id",t.student_id);
 const tasks=val(await q);
 if(t.role==="supervisor")return {ok:true,is_supervisor:true,roster,tasks};
 const own=roster.find((x:any)=>x.student_id===t.student_id);
 return own?{ok:true,is_member:true,own,roster,tasks}:{ok:true,is_member:false,own:null,roster:[],tasks:[]};
}
async function withScopedRead(t:Target,op:any,endpoint:string,action:string,params:Record<string,unknown>,simulateResults=false){
 // No activity, login, invitation, PIN, score-writing, presence or export-producing actions.
 if(!Object.hasOwn(reads,endpoint)||!reads[endpoint].includes(action))return {status:403,body:{ok:false,error:"preview_read_only"}};
 // Simulated release is available only to the authenticated supervisor for the selected real student.
 if(simulateResults&&t.role==="student"&&endpoint==="afaq-official-math-2026"){
  const map:Record<string,string>={progress_detail:"supervisor_preview_progress",student_approved:"supervisor_preview_approved",public_term1_summary:"supervisor_preview_summary",progress_file:"supervisor_preview_file"};
  if(Object.hasOwn(map,action)){
   const r=await fetch(url+"/functions/v1/"+endpoint,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+op.token},body:JSON.stringify({action:map[action],student_id:t.student_id,term:params.term,id:params.id}),redirect:"error",signal:AbortSignal.timeout(25000)});
   let data:any;try{data=await r.json()}catch{data={ok:false,error:"preview_response_unavailable"}}
   return {status:r.status===401?403:r.status,body:scrub(data)};
  }
 }
 if(endpoint==="afaq-student-club-v1"&&action==="club_view"){
  const body=await clubView(t);return {status:body.ok?200:403,body};
 }
 if(t.role==="visitor"||t.role==="parent"){
  const isParentRead=t.role==="parent"&&((endpoint==="afaq-public-hub"&&action==="parent_profile")||(endpoint==="afaq-top20-results-v179"&&action==="list"));
  if(!isParentRead&&!(publicReads[endpoint]||[]).includes(action))return {status:403,body:{ok:false,error:"preview_role_forbidden"}};
 }
 let token=t.role==="supervisor"?op.token:"",hash="",table="";
 const publicAction=(publicReads[endpoint]||[]).includes(action);
 try{
  if(t.role!=="supervisor"&&t.role!=="visitor"&&!(t.role==="parent"&&publicAction)){
   const bytes=crypto.getRandomValues(new Uint8Array(32));
   token=t.role==="teacher"?hex(bytes):btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");hash=await sha(token);
   const expires_at=new Date(Date.now()+45000).toISOString();
   if(t.role==="teacher"){
    table="afaq_owner_teacher_sessions";val(await db.from(table).insert({token_hash:hash,username:t.username,credential_version:t.credential_version,expires_at}));
   }else if(t.role==="parent"){
    table="afaq_parent_sessions";val(await db.from(table).insert({token_hash:hash,student_id:t.student_id,expires_at}));
   }else{
    table="afaq_sessions";val(await db.from(table).insert({token_hash:hash,role:t.role,username:t.username,student_id:t.student_id,grade:t.grade,expires_at}));
   }
  }
  const r=await fetch(url+"/functions/v1/"+endpoint,{method:"POST",headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify({...params,action}),redirect:"error",signal:AbortSignal.timeout(25000)});
  let data:any;try{data=await r.json()}catch{data={ok:false,error:"preview_response_unavailable"}}
  // Upstream 401 only describes the temporary read, never log the supervisor out.
  return {status:r.status===401?403:r.status,body:scrub(data)};
 }finally{
  if(table&&hash){const r=await db.from(table).delete().eq("token_hash",hash);if(r.error)console.error("role_preview_cleanup_pending",table)}
 }
}
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors(origin)});
 if(req.method!=="POST")return fail(origin,"method_not_allowed",405);
 if(origin&&!origins.has(origin))return fail(origin,"origin_not_allowed",403);
 try{
  const op=await operator(req);if(!op)return fail(origin,"supervisor_only",403);
  const b=await req.json().catch(()=>null);if(!b||typeof b!=="object")return fail(origin,"invalid_json");
  if(b.action==="options")return reply(origin,{ok:true,...await options()});
  if(b.action!=="read")return fail(origin,"preview_read_only",403);
  const endpoint=str(b.endpoint,80),action=str(b.read_action,80);
  if(!Object.hasOwn(reads,endpoint)||!reads[endpoint].includes(action))return fail(origin,"preview_read_only",403);
  const t=await target(b.target,op);if(!t)return fail(origin,"preview_account_unavailable",404);
  const params=b.params&&typeof b.params==="object"&&!Array.isArray(b.params)?b.params:{};
  if(JSON.stringify(params).length>40000)return fail(origin,"invalid_parameters",400);
  const r=await withScopedRead(t,op,endpoint,action,params,b.simulate_results===true&&t.role==="student");
  return reply(origin,r.body,r.status);
 }catch(e){console.error("role_preview_error",e instanceof Error?e.name:"database");return fail(origin,"preview_unavailable",503)}
});
