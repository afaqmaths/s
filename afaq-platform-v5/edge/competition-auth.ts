import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.95.0";
import { corsHeaders as sdkCorsHeaders } from "jsr:@supabase/supabase-js@2/cors";

const corsHeaders = {
  ...sdkCorsHeaders,
  "Access-Control-Allow-Origin": "https://afaqmaths.github.io",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
let SERVER_KEY = "";
try {
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (raw) SERVER_KEY = JSON.parse(raw)["default"] || "";
} catch (_) {}
if (!SERVER_KEY) SERVER_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
if (!SUPABASE_URL || !SERVER_KEY) throw new Error("Missing Supabase server credentials");

const admin = createClient(SUPABASE_URL, SERVER_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const allowedClasses = new Set(["السادس / ٤","السادس / ٥","السادس / ٦"]);
const games = [
  { id: "grade6-numbers-game1", title: "الوحدة الأولى: الأعداد" },
  { id: "grade6-measurement-game2", title: "الوحدة الثانية: القياس" },
  { id: "grade6-geometry-visual-game3", title: "الوحدة الثالثة: الهندسة" },
  { id: "grade6-numbers-visual-game4", title: "الوحدة الرابعة: التقييم النهائي" },
] as const;
const allowedGames = new Set(games.map((g) => g.id));
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function reply(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function b64ToBytes(s: string) {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

function equalBytes(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function sha256Hex(value: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function teacherAuthorized(pin: string) {
  if (!/^\d{8}$/.test(pin)) return false;
  const hash = await sha256Hex(pin);
  const { data, error } = await admin
    .from("competition_teacher_keys")
    .select("id")
    .eq("pin_hash", hash)
    .eq("active", true)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

async function verifyDerivedPin(pin: string, saltB64: string, expectedB64: string, iterations: number) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: b64ToBytes(saltB64), iterations },
    key,
    256,
  );
  return equalBytes(new Uint8Array(bits), b64ToBytes(expectedB64));
}

async function fetchStudent(className: string, studentId: string) {
  const { data, error } = await admin
    .from("competition_students")
    .select("student_id,class_name,display_name,pin_salt,pin_hash,pin_iterations,active,failed_attempts,locked_until")
    .eq("student_id", studentId)
    .eq("class_name", className)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// Keep the sixth-grade school portal and legacy competition entry on the same account lock.
async function verifySchoolStudent(className: string, studentId: string, pin: string) {
  if (!/^\d{4}$/.test(pin)) return { ok:false as const,error:"invalid_credentials" };
  for (let tries=0;tries<8;tries++) {
    const student=await fetchStudent(className,studentId);
    if(!student?.active)return {ok:false as const,error:"invalid_credentials"};
    if(student.locked_until&&Date.parse(student.locked_until)>Date.now())return {ok:false as const,error:"temporarily_locked"};
    const correct=await verifyDerivedPin(pin,student.pin_salt,student.pin_hash,Number(student.pin_iterations)||120000);
    const n=Math.min(100,Math.max(0,Math.min(99,Number(student.failed_attempts)||0))+1), lock=n%5===0;
    const minutes=Math.min(20,2+5*(Math.floor(n/5)-1));
    let q=admin.from("competition_students").update(correct?{failed_attempts:0,locked_until:null}:{failed_attempts:n,locked_until:lock?new Date(Date.now()+minutes*60000).toISOString():null}).eq("student_id",student.student_id).eq("active",true).eq("pin_hash",student.pin_hash).eq("failed_attempts",student.failed_attempts);
    q=student.locked_until?q.eq("locked_until",student.locked_until):q.is("locked_until",null);
    const result=await q.select("student_id").maybeSingle();if(result.error)throw result.error;if(!result.data)continue;
    return correct?{ok:true as const,student}:{ok:false as const,error:lock?"temporarily_locked":"invalid_credentials"};
  }
  return {ok:false as const,error:"invalid_credentials"};
}
async function verifyStudent(className: string, studentId: string, pin: string) {
  if (["السادس / ٤","السادس / ٥","السادس / ٦"].includes(className)) return verifySchoolStudent(className,studentId,pin);
  const student = await fetchStudent(className, studentId);
  if (!student || !student.active) return { ok: false as const, error: "invalid_credentials" };

  if (student.locked_until && new Date(student.locked_until).getTime() > Date.now()) {
    return { ok: false as const, error: "temporarily_locked" };
  }

  const correct = await verifyDerivedPin(
    pin,
    student.pin_salt,
    student.pin_hash,
    Number(student.pin_iterations) || 120000,
  );

  if (!correct) {
    const n = (student.failed_attempts || 0) + 1;
    const patch: Record<string, unknown> = { failed_attempts: n };
    if (n >= 5) {
      patch.failed_attempts = 0;
      patch.locked_until = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    }
    await admin.from("competition_students").update(patch).eq("student_id", student.student_id);
    return { ok: false as const, error: n >= 5 ? "temporarily_locked" : "invalid_credentials" };
  }

  if (student.failed_attempts || student.locked_until) {
    await admin
      .from("competition_students")
      .update({ failed_attempts: 0, locked_until: null })
      .eq("student_id", student.student_id);
  }
  return { ok: true as const, student };
}

type Attempt = {
  id: number;
  student_id: string;
  game_id: string;
  attempt_no: number;
  completed: boolean;
  score: number | null;
  percent: number | null;
  started_at: string;
  completed_at: string | null;
};

async function fetchStudentAttempts(studentId: string): Promise<Attempt[]> {
  const { data, error } = await admin
    .from("competition_attempts")
    .select("id,student_id,game_id,attempt_no,completed,score,percent,started_at,completed_at")
    .eq("student_id", studentId)
    .order("id");
  if (error) throw error;
  return (data || []) as Attempt[];
}

async function fetchAllAttempts(): Promise<Attempt[]> {
  const all: Attempt[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await admin
      .from("competition_attempts")
      .select("id,student_id,game_id,attempt_no,completed,score,percent,started_at,completed_at")
      .order("id")
      .range(from, from + pageSize - 1);
    if (error) throw error;
    const rows = (data || []) as Attempt[];
    all.push(...rows);
    if (rows.length < pageSize) break;
  }
  return all;
}

function summarizeGame(rows: Attempt[]) {
  const completedRows = rows.filter((r) => r.completed);
  const firstStarted = rows.length
    ? rows.reduce((a, b) => new Date(a.started_at).getTime() <= new Date(b.started_at).getTime() ? a : b).started_at
    : null;
  const lastCompleted = completedRows.length
    ? completedRows.reduce((a, b) => new Date(a.completed_at || 0).getTime() >= new Date(b.completed_at || 0).getTime() ? a : b).completed_at
    : null;
  let bestPercent: number | null = null;
  let bestScore: number | null = null;
  for (const r of completedRows) {
    const p = r.percent == null ? null : Number(r.percent);
    const s = r.score == null ? null : Number(r.score);
    if (p != null && (bestPercent == null || p > bestPercent || (p === bestPercent && (s ?? -1) > (bestScore ?? -1)))) {
      bestPercent = p;
      bestScore = s;
    }
  }
  return {
    attempts_used: rows.length,
    attempts_remaining: Math.max(0, 3 - rows.length),
    completed_attempts: completedRows.length,
    best_percent: bestPercent,
    best_score: bestScore,
    first_started_at: firstStarted,
    last_completed_at: lastCompleted,
  };
}

function buildStates(attempts: Attempt[]) {
  const grouped = new Map<string, Attempt[]>();
  for (const g of games) grouped.set(g.id, []);
  for (const a of attempts) if (grouped.has(a.game_id)) grouped.get(a.game_id)!.push(a);

  const summaries = games.map((g) => ({ ...g, ...summarizeGame(grouped.get(g.id) || []) }));
  const totalPoints = summaries.reduce((sum, s) => sum + (s.best_percent == null ? 0 : Number(s.best_percent)), 0);
  const prizeEligible = totalPoints >= 350;
  const now = Date.now();

  const states = summaries.map((s, idx) => {
    let access_allowed = idx === 0;
    let lock_reason: string | null = null;
    let available_at: string | null = idx === 0 ? null : null;

    if (idx > 0) {
      const prev = summaries[idx - 1];
      if (prev.completed_attempts < 1 || !prev.first_started_at) {
        access_allowed = false;
        lock_reason = "previous_incomplete";
      } else {
        const unlockMs = new Date(prev.first_started_at).getTime() + WEEK_MS;
        available_at = new Date(unlockMs).toISOString();
        if (now < unlockMs) {
          access_allowed = false;
          lock_reason = "unit_locked";
        } else {
          access_allowed = true;
        }
      }
    }

    return {
      ...s,
      access_allowed,
      can_start: access_allowed && s.attempts_remaining > 0,
      lock_reason,
      available_at,
    };
  });

  return { states, total_points: totalPoints, total_max: 400, prize_eligible: prizeEligible };
}

async function stats(studentId: string, gameId: string) {
  const attempts = await fetchStudentAttempts(studentId);
  const built = buildStates(attempts);
  const state = built.states.find((s) => s.id === gameId)!;
  return { ...state, total_points: built.total_points, total_max: built.total_max, prize_eligible: built.prize_eligible };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ ok: false, error: "method_not_allowed" }, 405);

  try {
    const b = await req.json();
    const action = String(b.action || "");
    const className = String(b.class_name || "");
    const studentId = String(b.student_id || "");
    const pin = String(b.pin || "");
    const gameId = String(b.game_id || "");

    if (action === "list_ids") {
      if (!allowedClasses.has(className)) return reply({ ok: false, error: "invalid_class" }, 400);
      const { data, error } = await admin
        .from("competition_students")
        .select("student_id")
        .eq("class_name", className)
        .eq("active", true)
        .order("sort_order");
      if (error) throw error;
      return reply({ ok: true, student_ids: (data || []).map((x) => x.student_id) });
    }

    if (action === "teacher_verify") {
      const teacherPin = String(b.teacher_pin || "");
      if (!(await teacherAuthorized(teacherPin))) return reply({ ok: false, error: "invalid_teacher_pin" }, 401);
      return reply({ ok: true });
    }

    if (action === "teacher_report") {
      const teacherPin = String(b.teacher_pin || "");
      if (!(await teacherAuthorized(teacherPin))) return reply({ ok: false, error: "invalid_teacher_pin" }, 401);

      const { data: students, error: serr } = await admin
        .from("competition_students")
        .select("student_id,class_name,full_name,display_name,sort_order,active")
        .eq("active", true)
        .order("class_name")
        .order("sort_order");
      if (serr) throw serr;

      const attempts = await fetchAllAttempts();
      const byStudent = new Map<string, Attempt[]>();
      for (const a of attempts) {
        if (!byStudent.has(a.student_id)) byStudent.set(a.student_id, []);
        byStudent.get(a.student_id)!.push(a);
      }

      const rows = (students || []).map((s: any) => {
        const built = buildStates(byStudent.get(s.student_id) || []);
        return {
          student_id: s.student_id,
          class_name: s.class_name,
          full_name: s.full_name,
          display_name: s.display_name,
          sort_order: s.sort_order,
          total_points: built.total_points,
          total_max: built.total_max,
          prize_eligible: built.prize_eligible,
          final_access_ready: built.states[3].access_allowed,
          final_available_at: built.states[3].available_at,
          games: built.states,
        };
      });

      return reply({
        ok: true,
        server_now: new Date().toISOString(),
        games,
        students: rows,
      });
    }

    if (!allowedClasses.has(className) || !studentId || !/^\d{4}$/.test(pin)) {
      return reply({ ok: false, error: "invalid_input" }, 400);
    }

    const v = await verifyStudent(className, studentId, pin);
    if (!v.ok) return reply({ ok: false, error: v.error }, v.error === "temporarily_locked" ? 423 : 401);
    const student = v.student;

    if (action === "portal_status") {
      const attempts = await fetchStudentAttempts(studentId);
      const built = buildStates(attempts);
      return reply({
        ok: true,
        student: {
          student_id: student.student_id,
          class_name: student.class_name,
          display_name: student.display_name,
        },
        total_points: built.total_points,
          total_max: built.total_max,
          prize_eligible: built.prize_eligible,
        games: built.states,
        server_now: new Date().toISOString(),
      });
    }

    if (!allowedGames.has(gameId)) return reply({ ok: false, error: "invalid_game" }, 400);

    if (action === "status") {
      const s = await stats(studentId, gameId);
      return reply({
        ok: true,
        student: {
          student_id: student.student_id,
          class_name: student.class_name,
          display_name: student.display_name,
        },
        attempts_used: s.attempts_used,
        attempts_remaining: s.attempts_remaining,
        can_start: s.can_start,
        access_allowed: s.access_allowed,
        lock_reason: s.lock_reason,
        available_at: s.available_at,
        best_percent: s.best_percent,
        total_points: s.total_points,
        total_max: s.total_max,
        prize_eligible: s.prize_eligible,
      });
    }

    if (action === "start") {
      const s = await stats(studentId, gameId);
      if (!s.access_allowed) {
        return reply({
          ok: false,
          error: s.lock_reason || "unit_locked",
          available_at: s.available_at,
        }, 409);
      }
      if (s.attempts_remaining <= 0) return reply({ ok: false, error: "no_attempts_left" }, 409);

      const { data, error } = await admin.rpc("competition_start_attempt", {
        p_student_id: studentId,
        p_game_id: gameId,
      });
      if (error) {
        if ((error.message || "").includes("NO_ATTEMPTS_LEFT")) {
          return reply({ ok: false, error: "no_attempts_left" }, 409);
        }
        throw error;
      }
      const row = Array.isArray(data) ? data[0] : data;
      return reply({
        ok: true,
        student: {
          student_id: student.student_id,
          class_name: student.class_name,
          display_name: student.display_name,
        },
        attempt_id: row.attempt_id,
        attempt_no: row.attempt_no,
        attempts_remaining: row.attempts_remaining,
      });
    }

    if (action === "finish") {
      const attemptId = Number(b.attempt_id);
      const score = Number(b.score);
      const percent = Number(b.percent);
      if (!Number.isInteger(attemptId) || attemptId <= 0) {
        return reply({ ok: false, error: "invalid_attempt" }, 400);
      }

      const { data: a, error: aerr } = await admin
        .from("competition_attempts")
        .select("id")
        .eq("id", attemptId)
        .eq("student_id", studentId)
        .eq("game_id", gameId)
        .maybeSingle();
      if (aerr || !a) return reply({ ok: false, error: "attempt_not_found" }, 404);

      const { error: uerr } = await admin
        .from("competition_attempts")
        .update({
          completed: true,
          completed_at: new Date().toISOString(),
          score: Math.max(0, Math.min(50, Math.round(score))),
          percent: Math.max(0, Math.min(100, Math.round(percent))),
        })
        .eq("id", attemptId);
      if (uerr) throw uerr;

      const s = await stats(studentId, gameId);
      return reply({
        ok: true,
        attempts_remaining: s.attempts_remaining,
        best_percent: s.best_percent,
        total_points: s.total_points,
        total_max: s.total_max,
        prize_eligible: s.prize_eligible,
      });
    }

    return reply({ ok: false, error: "invalid_action" }, 400);
  } catch (e) {
    console.error(e);
    return reply({ ok: false, error: "server_error" }, 500);
  }
});