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

const owner="1MA4",bucket="afaq-professional-evidence";
const types=["motto","annual_plan","term_plan","lesson_plan","egada_goal","initiative","resource","exam_resource","custom_lesson"];
const selected="id,record_id,title,source,kind,shared_with_director,created_at";
const maxBytes=10485760;
function safeLink(input){
 try{const u=new URL(input);if(u.protocol!=="https:"||u.username||u.password||input.length>1800||/(?:^|[?&#])(?:access_token|refresh_token|id_token|token|password|pin|secret|api_key|apikey|signature|sig|x-amz-signature)=/i.test(u.search+u.hash))return "";return u.href}catch{return ""}
}
async function ownedRecords(year){
 const link=await db.from("afaq_owner_teacher_records").select("record_id").eq("username",owner).order("record_id").limit(1000);
 if(link.error)throw link.error;if((link.data||[]).length>=1000)throw Error("record_limit");
 const ids=[...new Set((link.data||[]).map(x=>x.record_id))], result=[];
 for(let i=0;i<ids.length;i+=100){
 const q=await db.from("afaq_teacher_records").select("id,record_type,semester,title,sample:body->>is_sample").eq("academic_year",year).eq("archived",false).in("id",ids.slice(i,i+100));
 if(q.error)throw q.error;
 for(const row of q.data||[]){if(types.includes(row.record_type)&&!(row.record_type==="lesson_plan"&&(["true","1","نعم"].includes(String(row.sample||"").toLowerCase())||/نموذج\s+استرشادي/.test(row.title))))result.push(row)}
 }
 return result;
}
async function activeEvidenceRights(){const q=await db.from("afaq_director_permissions").select("resource_id,expires_at,enabled").eq("owner_username",owner).eq("director_username","director").eq("scope","evidence").eq("enabled",true).limit(3000);if(q.error)throw q.error;return new Map((q.data||[]).filter(r=>!r.expires_at||Date.parse(r.expires_at)>Date.now()).map(r=>[r.resource_id,r]));}
async function setEvidenceRight(id,enabled){const q=await db.from("afaq_director_permissions").upsert({owner_username:owner,director_username:"director",scope:"evidence",resource_id:id,enabled,expires_at:null,updated_by:"teacher:"+owner,updated_at:new Date().toISOString()},{onConflict:"owner_username,director_username,scope,resource_id"});if(q.error)throw q.error;}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return fail("method_not_allowed",405);
 try{
  const actor=await session(req);
  if(!actor||!["teacher","director"].includes(actor.role))return fail("forbidden",403);
  const director=actor.role==="director";
  const length=Number(req.headers.get("content-length")||0);
  if(length>maxBytes+32768)return fail("file_too_large",413);
  const form=req.headers.get("content-type")?.startsWith("multipart/form-data")?await req.formData():null;
  const body=form?Object.fromEntries(form.entries()):await req.json();
  const action=String(body.action||""),year=String(body.academic_year||"");
  if(!["2025/2026","2026/2027","2027/2028","2028/2029"].includes(year)||(director&&year!=="2026/2027"))return fail("invalid_period");
  if(director&&!["list","open"].includes(action))return fail("forbidden",403);
  const records=await ownedRecords(year),map=new Map(records.map(r=>[String(r.id),r]));
  const term=String(body.term||"all");if(!["all","1","2"].includes(term))return fail("invalid_period");
  if(action==="list"){
   const ids=records.filter(r=>term==="all"||!r.semester||String(r.semester)===term).map(r=>r.id);
   const evidence=[];
   for(let i=0;i<ids.length;i+=100){
    let query=db.from("afaq_professional_evidence").select(selected).eq("owner_username",owner).eq("archived",false).in("record_id",ids.slice(i,i+100)).order("created_at",{ascending:false}).limit(1000);
    if(director)query=query.eq("shared_with_director",true);
    const q=await query;if(q.error)throw q.error;if((q.data||[]).length>=1000)return fail("evidence_limit",409);
    evidence.push(...(q.data||[]));
   }
   const rights=await activeEvidenceRights();
   return response({ok:true,items:evidence.filter(x=>!director||rights.has(x.id)).map(x=>({...x,shared_with_director:rights.has(x.id),record_type:map.get(String(x.record_id))?.record_type,semester:map.get(String(x.record_id))?.semester}))});
  }
  if(action==="add"){
   const record=map.get(String(body.record_id||""));if(!record)return fail("record_not_found",404);
   const title=String(body.title||"").trim(),source=String(body.source||""),kind=String(body.kind||"");
   if(!title||title.length>240||!["afaq","noor","other"].includes(source)||!["pdf","link"].includes(kind))return fail("invalid_evidence");
   const shared=String(body.share)==="true";
   let object_path=null,external_url=null;
   const id=crypto.randomUUID();
   if(kind==="link"){external_url=safeLink(String(body.url||""));if(!external_url)return fail("invalid_link");}
   else {
    const file=body.pdf;
    if(!(file instanceof File)||file.size<5||file.size>maxBytes||!file.name.toLowerCase().endsWith(".pdf"))return fail("invalid_pdf");
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(new TextDecoder().decode(bytes.slice(0,5))!=="%PDF-")return fail("invalid_pdf");
    object_path=owner+"/"+record.id+"/"+id+".pdf";
    const upload=await db.storage.from(bucket).upload(object_path,bytes,{contentType:"application/pdf",upsert:false,cacheControl:"0"});
    if(upload.error)throw upload.error;
   }
   const ins=await db.from("afaq_professional_evidence").insert({id,owner_username:owner,record_id:record.id,title,source,kind,object_path,external_url,shared_with_director:shared});
   if(ins.error){if(object_path)await db.storage.from(bucket).remove([object_path]);throw ins.error}
   if(shared)await setEvidenceRight(id,true);
   return response({ok:true,id});
  }
  if(!["open","share","archive"].includes(action)||!/^[0-9a-f-]{36}$/i.test(String(body.id||"")))return fail("invalid_action");
  const q=await db.from("afaq_professional_evidence").select(selected+",external_url,object_path").eq("owner_username",owner).eq("id",body.id).eq("archived",false).maybeSingle();
  if(q.error)throw q.error;
  const row=q.data;if(!row||!map.has(String(row.record_id))||(director&&!row.shared_with_director))return fail("record_not_found",404);
  const permission=director?(await activeEvidenceRights()).get(row.id):null;
  if(director&&!permission)return fail("forbidden",403);
  if(action==="open"){
   if(row.kind==="link"){const href=safeLink(row.external_url);return href?response({ok:true,url:href}):fail("invalid_link")}
   if(!row.object_path?.startsWith(owner+"/"+row.record_id+"/"))return fail("record_not_found",404);
   const secs=permission?.expires_at?Math.min(60,Math.floor((Date.parse(permission.expires_at)-Date.now())/1000)):60;if(secs<1)return fail("forbidden",403);
   const signed=await db.storage.from(bucket).createSignedUrl(row.object_path,secs,{download:"professional-evidence.pdf"});
   if(signed.error)throw signed.error;
   return response({ok:true,url:signed.data.signedUrl});
  }
  const share=action!=="archive"&&body.shared===true;
  await setEvidenceRight(row.id,share);
  const updates=action==="archive"?{archived:true,shared_with_director:false}:{shared_with_director:share};
  const upd=await db.from("afaq_professional_evidence").update(updates).eq("id",row.id).eq("owner_username",owner).eq("archived",false);
  if(upd.error)throw upd.error;
  return response({ok:true});
 }catch{return fail("evidence_unavailable",503)}
});
