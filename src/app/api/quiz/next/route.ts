import type { NextResponse } from "@/lib/api-types";
import { getQuestionById, toPublicQuestion } from "@/lib/questions";
import { jsonError, readJson } from "@/lib/request";
import { nextRequestSchema } from "@/lib/schemas";
import { QUESTIONS_PER_MATCH, TIME_LIMIT_MS } from "@/lib/scoring";
import { enforceExpiry, loadSession } from "@/lib/sessions";
import { getSupabase } from "@/lib/supabase";

/**
 * Serves the current question and starts its server clock if it isn't running yet.
 * Called after the feedback screen ("Next") and when resuming after a reload — a reload
 * never restarts the clock of a question that was already served.
 */
export async function POST(req: Request) {
  const parsed = nextRequestSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");

  const now = Date.now();
  const session = await loadSession(parsed.data.sessionId);
  if (!session) return jsonError(404, "not_found");

  const status = await enforceExpiry(session, now);
  if (status !== "in_progress") return jsonError(410, "session_closed", { status });

  const questionId = session.question_ids[session.current_index];
  const question = questionId ? getQuestionById(questionId) : undefined;
  if (!question) return jsonError(500, "question_missing");

  let servedAt = session.current_served_at;
  if (!servedAt) {
    const candidate = new Date(now).toISOString();
    const { data, error } = await getSupabase()
      .from("quiz_sessions")
      .update({ current_served_at: candidate })
      .eq("id", session.id)
      .eq("current_index", session.current_index)
      .is("current_served_at", null)
      .select("current_served_at");
    if (error) throw error;
    // A concurrent request may have started the clock first; use whichever time won.
    servedAt = (data?.[0]?.current_served_at as string | undefined) ?? candidate;
    if (!data?.length) {
      const fresh = await loadSession(session.id);
      servedAt = fresh?.current_served_at ?? candidate;
    }
  }

  const locale = parsed.data.locale ?? session.locale;
  const body: NextResponse = {
    sessionId: session.id,
    total: QUESTIONS_PER_MATCH,
    index: session.current_index,
    score: session.score,
    question: toPublicQuestion(question, locale),
    timeLeftMs: Math.max(0, TIME_LIMIT_MS - (now - Date.parse(servedAt))),
    timeLimitSec: TIME_LIMIT_MS / 1000,
  };
  return Response.json(body);
}
