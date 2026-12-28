/* AFAQ header-logo audio: an independent playlist, storage bucket and settings.
 * No access to or changes in the other audio/media library. */
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.95.0";
const url=Deno.env.get("SUPABASE_URL")||"";
let secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
try{secret=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||secret}catch{}
const db=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
const TABLE="afaq_header_audio_tracks", KEY="afaq_header_audio_v175", BUCKET="afaq-header-audio";
const SITE="https://afaqmaths.github.io/s/afaq-platform-v5/";
const categories=["classical","calm","patriotic","military","educational","religious","other"];
const durations=[1,24,48,168], origins=new Set(["https://afaqmaths.github.io","http://localhost:5500","http://127.0.0.1:5500","http://localhost:8000","http://127.0.0.1:8000"]);
const cols="id,title,category,source_kind,file_path,rights_note,published,sort_order,created_at,updated_at";
const headers=(o:string)=>({"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":origins.has(o)?o:"https://afaqmaths.github.io","Access-Control-Allow-Headers":"authorization,content-type","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Cache-Control":"no-store","Vary":"Origin"});
const respond=(o:string,data:object,status=200)=>new Response(JSON.stringify(data),{status,headers:headers(o)});
const fail=(o:string,error:string,status=400)=>respond(o,{ok:false,error},status);
const str=(v:unknown,n:number)=>String(v??"").trim().slice(0,n);
const isId=(s:unknown)=>typeof s==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const hour=3600000, epoch=Date.UTC(2026,0,1);
const idList=(value:unknown)=>Array.isArray(value)?[...new Set(value.filter(isId))].slice(0,500) as string[]:[];
async function authorized(req:Request){
 const token=(req.headers.get("authorization")||"").replace(/^Bearer /i,"").trim();
 if(token.length<32||token.length>140)return false;
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
 const hash=[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("");
 const {data,error}=await db.from("afaq_sessions").select("role,expires_at,revoked_at").eq("token_hash",hash).maybeSingle();
 if(error)throw error;
 return !!data&&data.role==="supervisor"&&!data.revoked_at&&Date.parse(data.expires_at)>Date.now();
}
function settings(value:any={}){
 const rotation=Number(value?.rotation_hours), anchor=Number(value?.anchor_at), until=Number(value?.pin_until);
 return {rotation_hours:durations.includes(rotation)?rotation:1,
  anchor_at:Number.isFinite(anchor)&&anchor>=epoch?anchor:epoch,
  use_all:value?.use_all!==false,selected_ids:idList(value?.selected_ids),
  pinned_id:isId(value?.pinned_id)?value.pinned_id:null,pin_until:Number.isFinite(until)&&until>0?until:null};
}
async function readSettings(){
 const {data,error}=await db.from("afaq_settings").select("value").eq("key",KEY).maybeSingle();
 if(error)throw error;return settings(data?.value);
}
async function tracks(all=false){
 let q=db.from(TABLE).select(cols).order("sort_order").order("created_at").order("id").limit(500);
 if(!all)q=q.eq("published",true);
 const {data,error}=await q;if(error)throw error;return data||[];
}
const choose=(list:any[],cfg:any)=>cfg.use_all?list:list.filter(x=>cfg.selected_ids.includes(x.id));
async function publicState(){
 const [all,cfg]=await Promise.all([tracks(),readSettings()]);
 const chosen=choose(all,cfg),uploads=chosen.filter(x=>x.source_kind==="upload"&&/^files\/[0-9a-f-]{36}\.(mp3|ogg|wav|m4a)$/i.test(x.file_path));
 let signed=new Map<string,string>();
 if(uploads.length){
  const r=await db.storage.from(BUCKET).createSignedUrls(uploads.map(x=>x.file_path),7200);
  if(r.error)throw r.error;
  for(const row of r.data||[])if(row.path&&row.signedUrl&&!row.error)signed.set(row.path,row.signedUrl);
 }
 const playlist=chosen.flatMap(x=>{
  const src=x.source_kind==="bundled"&&/^assets\/header-audio\/[a-z0-9-]+\.mp3$/i.test(x.file_path)?SITE+x.file_path:signed.get(x.file_path);
  return src?[{id:x.id,title:x.title,category:x.category,src}]:[];
 });
 return {playlist,settings:cfg,server_now:Date.now()};
}
async function adminState(){const [items,cfg]=await Promise.all([tracks(true),readSettings()]);return {items,settings:cfg,server_now:Date.now()}}
function validAudio(bytes:Uint8Array,ext:string){
 const sig=new TextDecoder("latin1").decode(bytes.subarray(0,16));
 return ext==="mp3"?(sig.startsWith("ID3")||(bytes[0]===255&&(bytes[1]&224)===224)):
 ext==="ogg"?sig.startsWith("OggS"):ext==="wav"?sig.startsWith("RIFF")&&sig.slice(8,12)==="WAVE":
 ext==="m4a"?sig.slice(4,8)==="ftyp":false;
}
async function ensureBucket(){
 const existing=await db.storage.getBucket(BUCKET);
 if(existing.data){if(existing.data.public)throw Error("audio bucket must remain private");return}
 const r=await db.storage.createBucket(BUCKET,{public:false,fileSizeLimit:8000000,allowedMimeTypes:["audio/mpeg","audio/ogg","audio/wav","audio/mp4"]});
 if(r.error){const check=await db.storage.getBucket(BUCKET);if(!check.data||check.data.public)throw r.error}
}
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:headers(origin)});
 if(!["GET","POST"].includes(req.method))return fail(origin,"method_not_allowed",405);
 const action=new URL(req.url).searchParams.get("action")||"list";
 try{
  if(action==="list")return respond(origin,{ok:true,...await publicState()});
  if(req.method!=="POST")return fail(origin,"method_not_allowed",405);
  if(!await authorized(req))return fail(origin,"supervisor_only",403);
  if(action==="admin")return respond(origin,{ok:true,...await adminState()});
  if(action==="upload"){
   if(Number(req.headers.get("content-length")||0)>8100000)return fail(origin,"file_too_large",413);
   const form=await req.formData(),file=form.get("file"),title=str(form.get("title"),160),category=str(form.get("category"),30),rights=str(form.get("rights_note"),350);
   if(!(file instanceof File)||file.size<500||file.size>8000000)return fail(origin,"invalid_file_size");
   if(form.get("rights_confirmed")!=="on"||rights.length<20)return fail(origin,"permission_required",403);
   if(title.length<2||!categories.includes(category))return fail(origin,"invalid_details");
   const ext=file.name.toLowerCase().split(".").pop()||"",mime:Record<string,string>={mp3:"audio/mpeg",ogg:"audio/ogg",wav:"audio/wav",m4a:"audio/mp4"};
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(!mime[ext]||!validAudio(bytes,ext))return fail(origin,"invalid_audio_format");
   await ensureBucket();
   const path="files/"+crypto.randomUUID()+"."+ext;
   const up=await db.storage.from(BUCKET).upload(path,bytes,{contentType:mime[ext],upsert:false,cacheControl:"3600"});
   if(up.error)throw up.error;
   const insert=await db.from(TABLE).insert({title,category,rights_note:rights,source_kind:"upload",file_path:path,published:form.get("published")==="on",sort_order:100});
   if(insert.error){await db.storage.from(BUCKET).remove([path]);throw insert.error}
   return respond(origin,{ok:true,...await adminState()});
  }
  const b=await req.json().catch(()=>({}));
  if(action==="save"){
   const rotation=Number(b.rotation_hours),pinHours=Number(b.pin_hours),ids=idList(b.selected_ids),pin=b.pinned_id||null;
   if(!durations.includes(rotation)||!durations.includes(pinHours)||typeof b.use_all!=="boolean"||(pin!==null&&!isId(pin)))return fail(origin,"invalid_schedule");
   const available=await tracks(),allowed=new Set(available.map(x=>x.id));
   if(ids.some(x=>!allowed.has(x)))return fail(origin,"invalid_selection");
   if(!b.use_all&&!ids.length)return fail(origin,"select_at_least_one");
   if(pin&&(!allowed.has(pin)||(!b.use_all&&!ids.includes(pin))))return fail(origin,"pin_not_in_playlist");
   const now=Date.now(),cfg={rotation_hours:rotation,anchor_at:now,use_all:b.use_all,selected_ids:b.use_all?[]:ids,pinned_id:pin,pin_until:pin?now+pinHours*hour:null};
   const result=await db.from("afaq_settings").upsert({key:KEY,value:cfg,updated_at:new Date(now).toISOString()},{onConflict:"key"});
   if(result.error)throw result.error;
   return respond(origin,{ok:true,...await adminState()});
  }
  if(action==="update"){
   if(!isId(b.id)||typeof b.published!=="boolean")return fail(origin,"invalid_track");
   const title=str(b.title,160),category=str(b.category,30),order=Number(b.sort_order);
   if(title.length<2||!categories.includes(category)||!Number.isInteger(order)||order<0||order>100000)return fail(origin,"invalid_details");
   const r=await db.from(TABLE).update({title,category,published:b.published,sort_order:order,updated_at:new Date().toISOString()}).eq("id",b.id).select("id").maybeSingle();
   if(r.error)throw r.error;if(!r.data)return fail(origin,"track_not_found",404);
   return respond(origin,{ok:true,...await adminState()});
  }
  if(action==="delete"){
   if(!isId(b.id))return fail(origin,"invalid_track");
   const old=await db.from(TABLE).select("source_kind,file_path").eq("id",b.id).maybeSingle();
   if(old.error)throw old.error;if(!old.data)return fail(origin,"track_not_found",404);
   const r=await db.from(TABLE).delete().eq("id",b.id);if(r.error)throw r.error;
   let warning="";
   if(old.data.source_kind==="upload"){
    const rem=await db.storage.from(BUCKET).remove([old.data.file_path]);
    if(rem.error){console.error("audio_clean",rem.error.message);warning="storage_cleanup_pending"}
   }
   return respond(origin,{ok:true,...await adminState(),warning});
  }
  return fail(origin,"unknown_action",404);
 }catch(e){console.error("header_audio",String(e));return fail(origin,"header_audio_service_error",500)}
});
