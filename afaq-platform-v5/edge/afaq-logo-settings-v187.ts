import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.95.0";
const project = Deno.env.get("SUPABASE_URL") || "";
let key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
try { key = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || key; } catch {}
const db = createClient(project, key, { auth: { persistSession: false, autoRefreshToken: false } });
const table = "afaq_logo_settings_v187";
const choices = ["original", "current", "naskh", "kufi", "flag", "diwani_first", "diwani", "diwani_thuluth", "diwani_naskh", "diwani_kufi"];
const headers = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "https://afaqmaths.github.io",
  "Access-Control-Allow-Headers": "authorization,content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Cache-Control": "no-store",
  "Vary": "Origin",
};
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers });
const fail = (error: string, status = 400) => reply({ ok: false, error }, status);
async function supervisor(req: Request) {
  const token = (req.headers.get("authorization") || "").match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
  if (!token) return false;
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
  const hash = [...digest].map(x => x.toString(16).padStart(2, "0")).join("");
  const q = await db.from("afaq_sessions").select("role").eq("token_hash", hash)
    .eq("role", "supervisor").gt("expires_at", new Date().toISOString()).is("revoked_at", null).maybeSingle();
  if (q.error) throw q.error;
  return q.data?.role === "supervisor";
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  try {
    if (req.method === "GET") {
      const q = await db.from(table).select("choice").eq("id", 1).single();
      if (q.error) throw q.error;
      return reply({ ok: true, choice: q.data.choice });
    }
    if (req.method !== "POST") return fail("method_not_allowed", 405);
    if (!(await supervisor(req))) return fail("forbidden", 403);
    let body;
    try { body = await req.json(); } catch { return fail("invalid_json"); }
    if (!body || !choices.includes(body.choice)) return fail("invalid_choice");
    const q = await db.from(table).update({ choice: body.choice, updated_at: new Date().toISOString() })
      .eq("id", 1).select("choice").single();
    if (q.error) throw q.error;
    return reply({ ok: true, choice: q.data.choice });
  } catch {
    return fail("unavailable", 503);
  }
});
