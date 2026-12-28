import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.95.0";
// V183: lesson media, existing private storage and scoped director permission.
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

const owner="1MA4",director="director",year="2026/2027",bucket="afaq-director-materials",maxBytes=10485760;
const initialLessons=[{"key":"noor:1-1","code":"1-1","title":"القيمة المكانية","unit":"نظام الأعداد (1)","semester":1,"dates":[]},{"key":"noor:1-2","code":"1-2","title":"ترتيب ومقارنة وتقريب الأعداد","unit":"نظام الأعداد (1)","semester":1,"dates":[]},{"key":"noor:2-1","code":"2-1","title":"المضاعفات والعوامل","unit":"المضاعفات والعوامل والأعداد الأولية","semester":1,"dates":[]},{"key":"noor:2-2","code":"2-2","title":"الأعداد الفردية والأعداد الزوجية","unit":"المضاعفات والعوامل والأعداد الأولية","semester":1,"dates":[]},{"key":"noor:2-3","code":"2-3","title":"الأعداد الأولية","unit":"المضاعفات والعوامل والأعداد الأولية","semester":1,"dates":[]},{"key":"noor:3-1","code":"3-1","title":"الضرب في والقسمة على 10 و 100 و 1000","unit":"الضرب والقسمة (1)","semester":1,"dates":[]},{"key":"noor:3-2","code":"3-2","title":"استراتيجيات ذهنية للضرب (1)","unit":"الضرب والقسمة (1)","semester":1,"dates":[]},{"key":"noor:4-1","code":"4-1","title":"جمع الأعداد العشرية","unit":"المزيد حول الأعداد","semester":1,"dates":[]},{"key":"noor:4-2","code":"4-2","title":"القسمة (1)","unit":"المزيد حول الأعداد","semester":1,"dates":[]},{"key":"noor:4-3","code":"4-3","title":"المتتاليات العددية","unit":"المزيد حول الأعداد","semester":1,"dates":[]},{"key":"noor:5-1","code":"5-1","title":"التعامل مع الطول","unit":"الطول","semester":1,"dates":[]},{"key":"noor:5-2","code":"5-2","title":"رسم الخطوط","unit":"الطول","semester":1,"dates":[]},{"key":"noor:6-1","code":"6-1","title":"الجداول الزمنيّة","unit":"الوقت (1)","semester":1,"dates":[]},{"key":"noor:6-2","code":"6-2","title":"التقويمات","unit":"الوقت (1)","semester":1,"dates":[]},{"key":"noor:7-1","code":"7-1","title":"المساحة والمحيط (1)","unit":"المساحة والمحيط (1)","semester":1,"dates":[{"date":"2026-10-27","basis":"noor_schedule","reference":"أرشيف الحصص الافتراضية في نور — ٢٦ ديسمبر ٢٠٢٦"}]},{"key":"noor:8-1","code":"8-1","title":"تمييز المضلعات","unit":"الشكل الثنائي الأبعاد والثلاثي الأبعاد (1)","semester":1,"dates":[{"date":"2026-10-29","basis":"noor_schedule","reference":"أرشيف الحصص الافتراضية في نور — ٢٦ ديسمبر ٢٠٢٦"}]},{"key":"noor:8-2","code":"8-2","title":"خصائص الأشكال الثلاثية الأبعاد ومقاطعها العرضية","unit":"الشكل الثنائي الأبعاد والثلاثي الأبعاد (1)","semester":1,"dates":[]},{"key":"noor:8-3","code":"8-3","title":"الشبكات","unit":"الشكل الثنائي الأبعاد والثلاثي الأبعاد (1)","semester":1,"dates":[]},{"key":"noor:9-1","code":"9-1","title":"الزوايا في المثلثات","unit":"الزوايا في المثلثات","semester":1,"dates":[{"date":"2026-11-08","basis":"noor_schedule","reference":"أرشيف الحصص الافتراضية في نور — ٢٦ ديسمبر ٢٠٢٦"},{"date":"2026-11-11","basis":"noor_schedule","reference":"أرشيف الحصص الافتراضية في نور — ٢٦ ديسمبر ٢٠٢٦"}]},{"key":"noor:10-1","code":"10-1","title":"وصف الانسحاب","unit":"استخدام الاستدلال الهندسي والأشكال","semester":1,"dates":[{"date":"2026-11-14","basis":"noor_schedule","reference":"أرشيف الحصص الافتراضية في نور — ٢٦ ديسمبر ٢٠٢٦"}]},{"key":"noor:10-2","code":"10-2","title":"انعكاس الأشكال","unit":"استخدام الاستدلال الهندسي والأشكال","semester":1,"dates":[]},{"key":"noor:10-3","code":"10-3","title":"الدوران على الشبكة","unit":"استخدام الاستدلال الهندسي والأشكال","semester":1,"dates":[{"date":"2026-11-15","basis":"noor_schedule","reference":"أرشيف الحصص الافتراضية في نور — ٢٦ ديسمبر ٢٠٢٦"}]},{"key":"noor:11-1","code":"11-1","title":"نظام الأعداد (1)","unit":"نظام الأعداد (2)","semester":1,"dates":[{"date":"2026-11-17","basis":"noor_schedule","reference":"أرشيف الحصص الافتراضية في نور — ٢٦ ديسمبر ٢٠٢٦"}]},{"key":"noor:11-2","code":"11-2","title":"تاريخ الأعداد (1)","unit":"نظام الأعداد (2)","semester":1,"dates":[]},{"key":"noor:12-1","code":"12-1","title":"النظام العشري","unit":"الأعداد العشرية","semester":1,"dates":[]},{"key":"noor:12-2","code":"12-2","title":"العمليات على الأعداد العشرية","unit":"الأعداد العشرية","semester":1,"dates":[]},{"key":"noor:12-3","code":"12-3","title":"تطبيقات على الأعداد العشرية","unit":"الأعداد العشرية","semester":1,"dates":[{"date":"2026-11-29","basis":"noor_schedule","reference":"أرشيف الحصص الافتراضية في نور — ٢٦ ديسمبر ٢٠٢٦"}]},{"key":"noor:13-1","code":"13-1","title":"الأعداد الموجبة والأعداد السالبة","unit":"الأعداد الموجبة والأعداد السالبة","semester":1,"dates":[]},{"key":"noor:14-1","code":"14-1","title":"المضاعفات المشتركة","unit":"استخدامات المضاعفات والعوامل والاستراتيجيات الذهنية","semester":1,"dates":[{"date":"2026-12-01","basis":"noor_schedule","reference":"أرشيف الحصص الافتراضية في نور — ٢٦ ديسمبر ٢٠٢٦"}]},{"key":"noor:14-2","code":"14-2","title":"استراتيجيات ذهنية للجمع والطرح","unit":"استخدامات المضاعفات والعوامل والاستراتيجيات الذهنية","semester":1,"dates":[]},{"key":"noor:14-3","code":"14-3","title":"استراتيجيات ذهنية للضرب(2)","unit":"استخدامات المضاعفات والعوامل والاستراتيجيات الذهنية","semester":1,"dates":[]},{"key":"noor:15-1","code":"15-1","title":"قواعد قابلية القسمة","unit":"الضرب والقسمة (2)","semester":1,"dates":[]},{"key":"noor:15-2","code":"15-2","title":"الضرب","unit":"الضرب والقسمة (2)","semester":1,"dates":[]},{"key":"noor:15-3","code":"15-3","title":"القسمة (2)","unit":"الضرب والقسمة (2)","semester":1,"dates":[]},{"key":"noor:16-1","code":"16-1","title":"الأعداد الخاصة","unit":"الأعداد الخاصة","semester":1,"dates":[]}];
const clean=(x,max=180)=>String(x??"").trim().replace(/\s+/g," ").slice(0,max);
const digits=x=>String(x??"").replace(/[٠-٩]/g,c=>String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/\s+/g,"");
const validDate=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&x>="2026-08-01"&&x<="2027-08-31"&&!Number.isNaN(Date.parse(x+"T00:00:00Z"))&&new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x;
const muscatDate=x=>{const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Muscat",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(x));const get=t=>p.find(x=>x.type===t)?.value;return get("year")+"-"+get("month")+"-"+get("day")};
const check=q=>{if(q.error)throw q.error;return q.data||[]};
const active=p=>!!p?.enabled&&(!p.expires_at||Date.parse(p.expires_at)>Date.now());
const allowedMimes=["application/pdf","image/jpeg","image/png","image/webp","video/mp4","video/webm"];
async function catalog(){
 const all=structuredClone(initialLessons);
 const owned=check(await db.from("afaq_owner_teacher_records").select("record_id").eq("username",owner).limit(1000));
 const ids=[...new Set(owned.map(x=>x.record_id))];
 for(let i=0;i<ids.length;i+=100){
  const records=check(await db.from("afaq_teacher_records").select("id,title,lesson,unit,semester,created_at,lesson_number:body->>lesson_number,teach_days:body->teach_days,sample:body->>is_sample").eq("academic_year",year).eq("archived",false).in("record_type",["lesson_plan","custom_lesson"]).in("id",ids.slice(i,i+100)));
  for(const r of records){
   if(["true","1","نعم"].includes(String(r.sample||"").toLowerCase())||/نموذج\s+استرشادي/.test(r.title))continue;
   const code=digits(r.lesson_number);
   let lesson=all.find(x=>x.code===code&&(!r.semester||Number(r.semester)===1));
   if(!lesson){lesson={key:"afaq:"+r.id,code:code||"",title:clean(r.lesson||r.title),unit:clean(r.unit),semester:Number(r.semester)||1,dates:[]};all.push(lesson)}
   const add=(date,basis,reference)=>{if(validDate(date)&&!lesson!.dates.some(d=>d.date===date&&d.basis===basis))lesson!.dates.push({date,basis,reference})};
   add(muscatDate(r.created_at),"afaq_record","تاريخ حفظ التحضير في سجل آفاق");
   if(Array.isArray(r.teach_days))for(const date of r.teach_days){if(typeof date==="string")add(date,"afaq_teach_day","اليوم المدون في تحضير آفاق")}
  }
 }
 return all;
}
const classes=["","all","6/4","6/5","6/6"];
const manual=["noor_entry","teacher_confirmed","media_metadata"];
async function context(b){
 const key=clean(b.lesson_key);
 const items=await catalog();
 const lesson=key==="custom"?{key:"custom:"+clean(b.custom_title,140),title:clean(b.custom_title),unit:clean(b.custom_unit),semester:Number(b.semester)||1,dates:[]}:items.find(x=>x.key===key);
 if(!lesson||!lesson.title||![1,2].includes(lesson.semester))return null;
 const basis=String(b.basis||"unknown"),date=basis==="unknown"?null:String(b.date||"");
 let reference="";
 if(basis!=="unknown"){
  if(!validDate(date))return null;
  const known=lesson.dates.find(d=>d.date===date&&d.basis===basis);
  if(!known&&!manual.includes(basis))return null;
  reference=known?.reference||clean(b.reference,180);
  if(!reference)return null;
 }
 const class_name=String(b.class_name||"");if(!classes.includes(class_name))return null;
 const caption=clean(b.caption,120);
 return {v:1,key:lesson.key,title:lesson.title,unit:lesson.unit,semester:lesson.semester,academic_year:year,date,basis,reference,class_name,caption};
}
function titleFor(meta,mime){const name=meta.caption||(mime.startsWith("video/")?"فيديو توثيقي":mime.startsWith("image/")?"صورة توثيقية":"مستند PDF");return clean(meta.title+" — "+name+(meta.date?" | "+meta.date:""),240)}
async function rights(){
 return new Map(check(await db.from("afaq_director_permissions").select("resource_id,enabled,expires_at").eq("owner_username",owner).eq("director_username",director).eq("scope","material").limit(3000)).map(x=>[x.resource_id,x]));
}
const selected="id,title,mime_type,created_at,lesson_media";
async function row(id){
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return null;
 const q=await db.from("afaq_director_materials").select(selected+",object_path").eq("owner_username",owner).eq("id",id).not("lesson_media","is",null).maybeSingle();
 if(q.error)throw q.error;return q.data;
}
async function upload(b,actor){
 const f=b.file;if(!(f instanceof File)||f.size<12||f.size>maxBytes)return fail("invalid_file");
 const media=await context(b);if(!media)return fail("invalid_lesson");
 const suffix=f.name.toLowerCase().split(".").pop(),extMap={pdf:"application/pdf",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",mp4:"video/mp4",webm:"video/webm"};
 const mime=f.type||extMap[suffix];
 if(!allowedMimes.includes(mime))return fail("invalid_file");
 const bytes=new Uint8Array(await f.arrayBuffer()),ascii=(a,b)=>new TextDecoder().decode(bytes.slice(a,b));
 const valid={"application/pdf":ascii(0,5)==="%PDF-","image/jpeg":bytes[0]===255&&bytes[1]===216&&bytes[2]===255,"image/png":bytes[0]===137&&ascii(1,4)==="PNG","image/webp":ascii(0,4)==="RIFF"&&ascii(8,12)==="WEBP","video/mp4":ascii(4,8)==="ftyp","video/webm":bytes.slice(0,4).join(",")==="26,69,223,163"};
 if(!valid[mime])return fail("invalid_file");
 const id=crypto.randomUUID(),path=owner+"/"+id;
 const put=await db.storage.from(bucket).upload(path,bytes,{contentType:mime,upsert:false,cacheControl:"0"});if(put.error)throw put.error;
 const ins=await db.from("afaq_director_materials").insert({id,owner_username:owner,title:titleFor(media,mime),mime_type:mime,object_path:path,created_by:actor.role+":"+actor.username,lesson_media:media});
 if(ins.error){await db.storage.from(bucket).remove([path]);throw ins.error}
 return response({ok:true,id}); // No grant is created by upload.
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return fail("method_not_allowed",405);
 try{
  const actor=await session(req);if(!actor||!["teacher","supervisor","director"].includes(actor.role))return fail("forbidden",403);
  const manager=actor.role!=="director";
  if(Number(req.headers.get("content-length")||0)>maxBytes+32768)return fail("file_too_large",413);
  const form=req.headers.get("content-type")?.startsWith("multipart/form-data")?await req.formData():null;
  const b=form?Object.fromEntries(form.entries()):await req.json();
  const action=String(b.action||""),id=String(b.id||"");
  if(action==="list"){
   const [perms,items]=await Promise.all([rights(),db.from("afaq_director_materials").select(selected).eq("owner_username",owner).not("lesson_media","is",null).order("created_at",{ascending:false}).limit(1000)]);
   const list=check(items);
   return response({ok:true,lessons:manager?await catalog():[],items:list.filter(x=>manager||active(perms.get(x.id))).map(x=>({id:x.id,title:x.title,mime_type:x.mime_type,created_at:x.created_at,lesson_media:x.lesson_media,permission:{active:active(perms.get(x.id)),expires_at:perms.get(x.id)?.expires_at||null}})),server_now:new Date().toISOString(),max_bytes:maxBytes});
  }
  if(action==="upload")return manager?await upload(b,actor):fail("forbidden",403);
  if(!["open","update","grant"].includes(action))return fail("invalid_action");
  if(!manager&&action!=="open")return fail("forbidden",403);
  const r=await row(id);if(!r)return fail("not_found",404);
  if(action==="open"){
   const permission=manager?null:(await rights()).get(id);
   if(!manager&&!active(permission))return fail("forbidden",403);
   if(r.object_path!==owner+"/"+id)return fail("not_found",404);
   const ttl=manager?120:permission.expires_at?Math.min(60,Math.floor((Date.parse(permission.expires_at)-Date.now())/1000)):60;
   if(ttl<1)return fail("forbidden",403);
   const s=await db.storage.from(bucket).createSignedUrl(r.object_path,ttl);if(s.error)throw s.error;
   return response({ok:true,url:s.data.signedUrl,expires_in:ttl});
  }
  if(action==="update"){
   const media=await context(b);if(!media)return fail("invalid_lesson");
   const q=await db.from("afaq_director_materials").update({lesson_media:media,title:titleFor(media,r.mime_type)}).eq("owner_username",owner).eq("id",id);
   if(q.error)throw q.error;return response({ok:true});
  }
  if(action==="grant"){
   const enabled=b.enabled,hours=Number(b.hours);
   if(typeof enabled!=="boolean"||(enabled&&![0,1,6,24,48,168,720,2160].includes(hours)))return fail("invalid_permission");
   const expires=enabled&&hours>0?new Date(Date.now()+hours*3600000).toISOString():null;
   const q=await db.from("afaq_director_permissions").upsert({owner_username:owner,director_username:director,scope:"material",resource_id:id,enabled,expires_at:expires,updated_at:new Date().toISOString(),updated_by:actor.role+":"+actor.username},{onConflict:"owner_username,director_username,scope,resource_id"});
   if(q.error)throw q.error;return response({ok:true});
  }
  return fail("invalid_action");
 }catch{return fail("lesson_media_unavailable",503)}
});
