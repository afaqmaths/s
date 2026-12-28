import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.95.0";
// V165: private professional evidence tied to the original owner records.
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


const owner="1MA4", director="director", year="2026/2027";
const flags=["grades","analytics","certificates"];
const scopes=[...flags,"record","work_document","work_video","evidence","material"];
const fields=[["oral_1","شفوي ١",5],["oral_2","شفوي ٢",5],["homework_1","واجب ١",5],["homework_2","واجب ٢",5],["question_1","سؤال ١",5],["question_2","سؤال ٢",5],["exam_1","اختبار ١",10],["exam_2","اختبار ٢",10],["project","المشروع",10],["final_exam","النهائي",40]];
const recTypes={motto:"ميثاق",annual_plan:"خطة سنوية",term_plan:"خطة فصلية",lesson_plan:"تحضير",egada_goal:"هدف إجادة",initiative:"مبادرة",resource:"مصدر تعلم",exam_resource:"مصدر اختبار",custom_lesson:"درس"};
const categoryNames={academic:"التفوق الدراسي",a_plus:"التميز في A+",rising:"النجوم الصاعدون",afaq:"التميز في آفاق",noor:"التميز في نور",math_club:"جماعة الرياضيات"};
const permSelect="scope,resource_id,enabled,expires_at,updated_at,updated_by";
function active(p){return !!p?.enabled&&(!p.expires_at||Date.parse(p.expires_at)>Date.now())}
function check(q){if(q.error)throw q.error;return q.data||[]}
async function grants(){return check(await db.from("afaq_director_permissions").select(permSelect).eq("owner_username",owner).eq("director_username",director).limit(3000))}
const permKey=(scope,id)=>scope+":"+String(id);
const item=(scope,id,title,detail,extra={})=>({scope,resource_id:String(id),title,detail,...extra});
async function catalog(){
 const [r,w,m,e]=await Promise.all([
 db.from("afaq_owner_teacher_records").select("record_id").eq("username",owner).limit(1000),
 db.from("afaq_owner_teacher_work_items").select("item_id").eq("username",owner).limit(1000),
 db.from("afaq_director_materials").select("id,title,mime_type").eq("owner_username",owner).order("created_at",{ascending:false}).limit(1000),
 db.from("afaq_professional_evidence").select("id,record_id,title,kind").eq("owner_username",owner).eq("archived",false).limit(1000)]);
 const recordIds=check(r).map(x=>x.record_id),workIds=check(w).map(x=>x.item_id),records=[],work=[];
 for(let i=0;i<recordIds.length;i+=100){
  const q=await db.from("afaq_teacher_records").select("id,title,record_type,semester,academic_year,sample:body->>is_sample").eq("archived",false).eq("academic_year",year).in("id",recordIds.slice(i,i+100));
  for(const row of check(q))if(recTypes[row.record_type]&&!(row.record_type==="lesson_plan"&&(["true","1","نعم"].includes(String(row.sample||"").toLowerCase())||/نموذج\s+استرشادي/.test(row.title))))records.push(row);
 }
 for(let i=0;i<workIds.length;i+=100){const ids=workIds.slice(i,i+100);const [d,v]=await Promise.all([
 db.from("afaq_work_documents").select("id,item_id,file_name,mime_type,doc_role").in("item_id",ids).limit(1000),
 db.from("afaq_work_video_links").select("id,item_id,title").in("item_id",ids).limit(1000)]);
 for(const x of check(d))work.push(item("work_document",x.id,x.file_name,x.mime_type,{mime:x.mime_type}));
 for(const x of check(v))work.push(item("work_video",x.id,x.title,"رابط فيديو"));
 }
 const valid=new Set(records.map(x=>String(x.id)));
 return [...records.map(x=>item("record",x.id,x.title,recTypes[x.record_type]+(x.semester?" — الفصل "+x.semester:""))),...work,
 ...check(e).filter(x=>valid.has(String(x.record_id))).map(x=>item("evidence",x.id,x.title,x.kind==="pdf"?"شاهد PDF":"شاهد رابط")),
 ...check(m).map(x=>item("material",x.id,x.title,x.mime_type,{mime:x.mime_type}))];
}
async function grant(scope,id,enabled,hours,actor){
 if(!scopes.includes(scope)||typeof enabled!=="boolean")return fail("invalid_permission");
 if(!flags.includes(scope)){if(!(await catalog()).some(x=>x.scope===scope&&x.resource_id===id))return fail("not_found",404)}
 else if(id!=="*")return fail("invalid_permission");
 if(enabled&&![0,1,6,24,48,168,720,2160].includes(hours))return fail("invalid_duration");
 const expires=enabled&&hours>0?new Date(Date.now()+hours*3600000).toISOString():null;
 const row={owner_username:owner,director_username:director,scope,resource_id:id,enabled,expires_at:expires,updated_by:actor.role+":"+actor.username,updated_at:new Date().toISOString()};
 const q=await db.from("afaq_director_permissions").upsert(row,{onConflict:"owner_username,director_username,scope,resource_id"});if(q.error)throw q.error;
 if(scope==="evidence"){const u=await db.from("afaq_professional_evidence").update({shared_with_director:enabled}).eq("id",id).eq("owner_username",owner);if(u.error)throw u.error}
 return response({ok:true,permission:row});
}
async function roster(){
 const classes=check(await db.from("afaq_owner_teacher_classes").select("class_name").eq("username",owner)).map(x=>x.class_name).filter(x=>["السادس / ٤","السادس / ٥","السادس / ٦"].includes(x));
 if(!classes.length)return [];
 return check(await db.from("competition_students").select("student_id,serial_no,class_name,full_name,display_name").eq("active",true).in("class_name",classes).order("class_name").order("serial_no").limit(500));
}
const level=v=>v>=90?"أ":v>=80?"ب":v>=65?"ج":v>=50?"د":"هـ";
const rounded=v=>Math.round(v*10)/10;
async function gradeData(term,showGrades,showAnalytics){
 const students=await roster(),rs=[];
 const ids=students.map(x=>x.student_id);
 for(let i=0;i<ids.length;i+=100){const q=await db.from("afaq_official_math_grades").select("student_id,status,diagnostic_score,diagnostic_max,a_plus_points,a_plus_second,a_minus_points,"+fields.map(x=>x[0]).join(",")).eq("academic_year",year).eq("term",term).in("student_id",ids.slice(i,i+100));rs.push(...check(q))}
 const map=new Map(rs.map(x=>[x.student_id,x]));
 const data=students.map(s=>{const g=map.get(s.student_id)||{},marks={};let earned=0,max=0,course=0,courseN=0;
 for(const [f,,limit] of fields){const raw=g[f];const value=raw===null||raw===undefined?null:Number(raw);marks[f]=Number.isFinite(value)&&value>=0&&value<=limit?value:null;if(marks[f]!==null){earned+=marks[f];max+=limit;if(f!=="final_exam"){course+=marks[f];courseN++}}}
 const diagnostic=g.diagnostic_score==null?null:Number(g.diagnostic_score),diagnosticMax=Number(g.diagnostic_max||10);
 const stage=max>0?rounded(earned*100/max):diagnostic!==null&&diagnosticMax>0?rounded(diagnostic*100/diagnosticMax):null,total=max===100?earned:null;
 const ai=[g.a_plus_points,g.a_plus_second,g.a_minus_points].every(x=>x==null)?null:Math.min(100,Math.max(0,Number(g.a_plus_points||0)+Number(g.a_plus_second||0)-Number(g.a_minus_points||0)));
 return {name:s.full_name||s.display_name,class_name:s.class_name,serial_no:s.serial_no,marks,coursework:courseN?course:null,coursework_recorded:courseN,coursework_complete:courseN===9,final:marks.final_exam,total,stage,level:stage==null?null:level(stage),status:g.status||"not_started",a_indicator:ai};
 });
 const groups=[...new Set(students.map(x=>x.class_name))].map(cls=>{const a=data.filter(x=>x.class_name===cls),known=a.filter(x=>x.stage!==null),completed=a.filter(x=>x.total!==null);
 const levels=Object.fromEntries(["أ","ب","ج","د","هـ"].map(l=>[l,known.filter(x=>x.level===l).length]));
 const points=fields.map(([f,label,max])=>{const vals=a.map(x=>x.marks[f]).filter(v=>v!==null);return {label,count:vals.length,mean:vals.length?rounded(vals.reduce((x,y)=>x+y,0)*100/(max*vals.length)):null}});
 return {class_name:cls,count:a.length,recorded:known.length,complete:completed.length,approved:completed.filter(x=>x.status==="approved").length,unrecorded:a.length-known.length,mean:known.length?rounded(known.reduce((x,y)=>x+y.stage,0)/known.length):null,levels,points};
 });
 return {grades:showGrades?data:undefined,analytics:showAnalytics?groups:undefined};
}
async function certificates(){
 const ss=await roster();const nameMap=new Map();for(const s of ss){const n=s.full_name||s.display_name;nameMap.set(n,[...(nameMap.get(n)||[]),s])}
 const r=check(await db.from("afaq_honor_board_entries").select("id,student_name,category_code,achievement").eq("published",true).eq("guardian_consent",true).order("sort_order").limit(1000));
 return r.filter(x=>nameMap.get(x.student_name)?.length===1).map(x=>({id:x.id,name:x.student_name,class_name:nameMap.get(x.student_name)[0].class_name,category:categoryNames[x.category_code]||"التميز",achievement:x.achievement||"تقديرًا للتميز والإنجاز"}));
}
function link(raw){try{const u=new URL(String(raw||""));if(u.protocol!=="https:"||u.username||u.password||u.href.length>2000||[...u.searchParams.keys()].some(k=>/^(access_token|refresh_token|id_token|token|password|pin|secret|api.?key|signature|sig|x-amz-signature)$/i.test(k))||/(?:access_token|password|refresh_token)=/i.test(u.hash))return null;return u.href}catch{return null}}
async function signed(bucket,path,perm){if(!path)return fail("not_found",404);const seconds=perm.expires_at?Math.min(60,Math.floor((Date.parse(perm.expires_at)-Date.now())/1000)):60;if(seconds<1)return fail("expired",403);const result=await db.storage.from(bucket).createSignedUrl(path,seconds);if(result.error)throw result.error;return response({ok:true,url:result.data.signedUrl,expires_in:seconds})}
async function open(scope,id,perm){
 if(!(await catalog()).some(x=>x.scope===scope&&x.resource_id===id))return fail("not_found",404);
 if(scope==="record"){
  const q=await db.from("afaq_teacher_records").select("title,unit,lesson,semester,record_type,body").eq("id",Number(id)).eq("archived",false).maybeSingle();if(q.error)throw q.error;if(!q.data)return fail("not_found",404);
  const b=q.data.body||{},labels={general_goals:"الأهداف العامة",units:"الوحدات",pacing:"التوزيع الزمني",teaching_methods:"طرائق التدريس",assessment_plan:"خطة التقويم",intervention:"العلاج والإثراء",learning_objectives:"أهداف التعلم",can_do:"عبارات أستطيع",warmup:"التهيئة",prior_learning:"التعلم السابق",main_activity:"النشاط الأساسي",final_assessment:"التقويم الختامي",enrichment:"الإثراء",remedial:"العلاج",strategies:"الاستراتيجيات",description:"الوصف",steps:"خطوات التنفيذ",kpis:"المؤشرات",statement:"الميثاق",classification:"التصنيف",status:"الحالة"};
  const details=Object.entries(labels).map(([k,label])=>({label,value:Array.isArray(b[k])?b[k].filter(x=>typeof x==="string").join("، "):typeof b[k]==="string"?b[k]:""})).filter(x=>x.value);
  return response({ok:true,record:{title:q.data.title,unit:q.data.unit,lesson:q.data.lesson,semester:q.data.semester,details}});
 }
 if(scope==="work_document"){const q=await db.from("afaq_work_documents").select("storage_path").eq("id",id).maybeSingle();if(q.error)throw q.error;return signed("afaq-work-private",q.data?.storage_path,perm)}
 if(scope==="material"){const q=await db.from("afaq_director_materials").select("object_path").eq("id",id).eq("owner_username",owner).maybeSingle();if(q.error)throw q.error;return signed("afaq-director-materials",q.data?.object_path,perm)}
 if(scope==="evidence"){const q=await db.from("afaq_professional_evidence").select("kind,object_path,external_url").eq("id",id).eq("owner_username",owner).eq("archived",false).maybeSingle();if(q.error)throw q.error;if(q.data?.kind==="pdf")return signed("afaq-professional-evidence",q.data.object_path,perm);const url=link(q.data?.external_url);return url?response({ok:true,url}):fail("invalid_link")}
 if(scope==="work_video"){const q=await db.from("afaq_work_video_links").select("url").eq("id",id).maybeSingle();if(q.error)throw q.error;const url=link(q.data?.url);return url?response({ok:true,url}):fail("invalid_link")}
 return fail("invalid_permission");
}
async function upload(b,actor){
 const f=b.file,title=String(b.title||"").trim(),hours=Number(b.hours);
 if(!title||title.length>240||![0,1,6,24,48,168,720,2160].includes(hours)||!(f instanceof File)||f.size<12||f.size>10485760)return fail("invalid_file");
 const mime=f.type,bytes=new Uint8Array(await f.arrayBuffer()),ascii=(a,b)=>new TextDecoder().decode(bytes.slice(a,b));
 const valid={"application/pdf":ascii(0,5)==="%PDF-","image/jpeg":bytes[0]===255&&bytes[1]===216&&bytes[2]===255,"image/png":bytes[0]===137&&ascii(1,4)==="PNG","image/webp":ascii(0,4)==="RIFF"&&ascii(8,12)==="WEBP","video/mp4":ascii(4,8)==="ftyp","video/webm":bytes.slice(0,4).join(",")==="26,69,223,163"};
 if(!valid[mime])return fail("invalid_file");
 const id=crypto.randomUUID(),path=owner+"/"+id;
 const put=await db.storage.from("afaq-director-materials").upload(path,bytes,{contentType:mime,upsert:false,cacheControl:"0"});if(put.error)throw put.error;
 const ins=await db.from("afaq_director_materials").insert({id,owner_username:owner,title,mime_type:mime,object_path:path,created_by:actor.role+":"+actor.username});if(ins.error){await db.storage.from("afaq-director-materials").remove([path]);throw ins.error}
 return response({ok:true,id}); // private until explicitly granted in the list
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return fail("method_not_allowed",405);
 try{
  const actor=await session(req);if(!actor||!["teacher","supervisor","director"].includes(actor.role))return fail("forbidden",403);
  if(Number(req.headers.get("content-length")||0)>10518528)return fail("file_too_large",413);
  const form=req.headers.get("content-type")?.startsWith("multipart/form-data")?await req.formData():null;
  const b=form?Object.fromEntries(form.entries()):await req.json();
  const action=String(b.action||""),scope=String(b.scope||""),id=String(b.resource_id||"");
  const manager=actor.role!=="director";
  if(manager){
   if(action==="manage"){return response({ok:true,permissions:await grants(),items:await catalog(),server_now:new Date().toISOString()})}
   if(action==="grant")return grant(scope,id,b.enabled,Number(b.hours),actor);
   if(action==="upload")return upload(b,actor);
   return fail("forbidden",403);
  }
  const perms=await grants(),map=new Map(perms.map(p=>[permKey(p.scope,p.resource_id),p])),allow=(s,i="*")=>active(map.get(permKey(s,i)));
  if(action==="view"){const term=Number(b.term);if(![1,2].includes(term))return fail("invalid_period");
   const grade=allow("grades"),analytics=allow("analytics"),cert=allow("certificates");
   const allowedItems=(await catalog()).filter(x=>allow(x.scope,x.resource_id)).map(x=>({...x,expires_at:map.get(permKey(x.scope,x.resource_id))?.expires_at}));
   return response({ok:true,permissions:flags.map(s=>({scope:s,active:allow(s),expires_at:map.get(permKey(s,"*"))?.expires_at||null})),items:allowedItems,...(grade||analytics?await gradeData(term,grade,analytics):{}),certificates:cert?await certificates():undefined,server_now:new Date().toISOString()});
  }
  if(action==="open"){const p=map.get(permKey(scope,id));if(flags.includes(scope)||!active(p))return fail("forbidden",403);return open(scope,id,p)}
  return fail("forbidden",403);
 }catch{return fail("director_access_unavailable",503)}
});
