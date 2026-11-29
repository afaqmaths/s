const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const allowed=new Set(["event","score","student_add","nominate","approve","news_add","news_publish","lesson_add","resource_add","resource_publish","initiative_add","initiative_publish","settings_save"]);
const extended=new Set(["template_add","register_save","register_approve","register_reopen","question_add","question_approve","attendance_save","interface_save","interface_publish","interface_restore"]);
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"METHOD"},405);
 const url=Deno.env.get("SUPABASE_URL")||"";
 const anon=Deno.env.get("SUPABASE_ANON_KEY")||"";
 const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
 // Fail closed: this function is deliberately restricted to staging.
 if(new URL(url).hostname!=="vinxlnepfemeftrlxwed.supabase.co"||!anon||!service)return reply({error:"CONFIG"},503);
 const token=req.headers.get("authorization")||"";
 if(!/^Bearer [^ ]+$/.test(token))return reply({error:"UNAUTHORIZED"},401);
 try{
  const user=await fetch(url+"/auth/v1/user",{headers:{apikey:anon,Authorization:token}});
  if(!user.ok)return reply({error:"UNAUTHORIZED"},401);
  const actor=await user.json();
  if(!uuid.test(actor.id||"")||actor.is_anonymous===true)return reply({error:"UNAUTHORIZED"},401);
  const raw=await req.text();
  if(raw.length>16000)return reply({error:"TOO_LARGE"},413);
  let b;try{b=JSON.parse(raw)}catch{return reply({error:"INVALID"},400)}
  if(!b||!(allowed.has(b.action)||extended.has(b.action))||!uuid.test(b.school_id||"")||!b.data||typeof b.data!=="object"||Array.isArray(b.data))return reply({error:"INVALID"},400);
  const res=await fetch(url+"/rest/v1/rpc/"+(extended.has(b.action)?"v6_extended_command":"v6_command"),{method:"POST",headers:{apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json"},body:JSON.stringify({p_actor:actor.id,p_action:b.action,p_school:b.school_id,p_data:b.data})});
  const out=await res.json();
  if(!res.ok){const status=out.code==="42501"?403:out.code==="23505"?409:typeof out.code==="string"&&/^(22|23)/.test(out.code)?400:500;return reply({error:status===403?"FORBIDDEN":status===409?"CONFLICT":status===400?"INVALID_OR_INELIGIBLE":"SERVER_ERROR"},status)}
  return reply(out);
 }catch{return reply({error:"SERVER_ERROR"},500)}
});