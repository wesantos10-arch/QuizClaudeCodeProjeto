import "server-only";
import { SESSION_TTL_MS } from "./scoring";
import type { QuizLocale } from "./schemas";
import { getSupabase } from "./supabase";

export type SessionStatus = "in_progress" | "completed" | "expired";

export type SessionRow = {
  id: string;
  nickname: string;
  team: string | null;
  team_slug: string | null;
  locale: QuizLocale;
  question_ids: string[];
  current_index: number;
  current_served_at: string | null;
  status: SessionStatus;
  score: number;
  correct_count: number;
  total_time_ms: number;
  created_at: string;
  completed_at: string | null;
};

export type AnswerRow = {
  question_index: number;
  question_id: string;
  user_answer: boolean | null;
  correct: boolean;
  time_ms: number;
  points: number;
};

const SESSION_COLUMNS =
  "id, nickname, team, team_slug, locale, question_ids, current_index, current_served_at, status, score, correct_count, total_time_ms, created_at, completed_at";

export async function loadSession(id: string): Promise<SessionRow | null> {
  const { data, error } = await getSupabase()
    .from("quiz_sessions")
    .select(SESSION_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data as SessionRow | null;
}

/**
 * Marks an in-progress session older than 30 min as expired (prd.md RF-15).
 * Returns the effective status.
 */
export async function enforceExpiry(session: SessionRow, now: number): Promise<SessionStatus> {
  if (session.status !== "in_progress") return session.status;
  if (now - Date.parse(session.created_at) <= SESSION_TTL_MS) return "in_progress";

  const { error } = await getSupabase()
    .from("quiz_sessions")
    .update({ status: "expired" })
    .eq("id", session.id)
    .eq("status", "in_progress");
  if (error) throw error;
  return "expired";
}

export async function loadAnswers(sessionId: string): Promise<AnswerRow[]> {
  const { data, error } = await getSupabase()
    .from("session_answers")
    .select("question_index, question_id, user_answer, correct, time_ms, points")
    .eq("session_id", sessionId)
    .order("question_index");
  if (error) throw error;
  return data as AnswerRow[];
}
