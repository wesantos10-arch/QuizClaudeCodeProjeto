import type { AnswerResponse, MatchResult } from "@/lib/api-types";
import { getQuestionById } from "@/lib/questions";
import { jsonError, readJson } from "@/lib/request";
import { LEVELS, answerRequestSchema, type Level } from "@/lib/schemas";
import {
  QUESTIONS_PER_MATCH,
  TIME_LIMIT_MS,
  badgeFor,
  isTimeout,
  scoreAnswer,
} from "@/lib/scoring";
import { enforceExpiry, loadAnswers, loadSession } from "@/lib/sessions";
import { getSupabase } from "@/lib/supabase";

const UNIQUE_VIOLATION = "23505";

export async function POST(req: Request) {
  const parsed = answerRequestSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const { sessionId, index, answer } = parsed.data;

  const now = Date.now();
  const session = await loadSession(sessionId);
  if (!session) return jsonError(404, "not_found");

  const status = await enforceExpiry(session, now);
  if (status !== "in_progress") return jsonError(410, "session_closed", { status });

  // Forces answering in order: no skipping, no answering twice (prd.md §9.5).
  if (index !== session.current_index) {
    return jsonError(409, "wrong_index", { currentIndex: session.current_index });
  }
  if (!session.current_served_at) return jsonError(409, "not_served");

  const question = getQuestionById(session.question_ids[index] ?? "");
  if (!question) return jsonError(500, "question_missing");

  // All timing on the server: time since the question was served.
  const elapsedMs = Math.max(0, now - Date.parse(session.current_served_at));
  const timedOut = answer === null || isTimeout(elapsedMs);
  const correct = !timedOut && answer === question.answer;
  const points = scoreAnswer(question.level, correct, elapsedMs);
  const timeMs = Math.min(elapsedMs, TIME_LIMIT_MS);

  const db = getSupabase();

  // The (session_id, question_index) primary key makes this insert the per-question lock.
  const { error: insertError } = await db.from("session_answers").insert({
    session_id: session.id,
    question_index: index,
    question_id: question.id,
    user_answer: timedOut ? null : answer,
    correct,
    time_ms: timeMs,
    points,
  });
  if (insertError?.code === UNIQUE_VIOLATION) return jsonError(409, "already_answered");
  if (insertError) throw insertError;

  const isLast = index === QUESTIONS_PER_MATCH - 1;
  const score = session.score + points;
  const correctCount = session.correct_count + (correct ? 1 : 0);
  const totalTimeMs = session.total_time_ms + timeMs;

  const { error: updateError } = await db
    .from("quiz_sessions")
    .update({
      score,
      correct_count: correctCount,
      total_time_ms: totalTimeMs,
      current_index: index + 1,
      // The next clock starts only when /api/quiz/next serves the question.
      current_served_at: null,
      ...(isLast ? { status: "completed", completed_at: new Date(now).toISOString() } : {}),
    })
    .eq("id", session.id)
    .eq("current_index", index);
  if (updateError) throw updateError;

  const locale = parsed.data.locale ?? session.locale;
  const base = {
    correct,
    timedOut,
    correctAnswer: question.answer,
    explanation: question.explanation[locale],
    sourceUrl: question.sourceUrl,
    points,
    score,
  };

  if (!isLast) {
    const body: AnswerResponse = { ...base, done: false, next: { index: index + 1 } };
    return Response.json(body);
  }

  const answers = await loadAnswers(session.id);
  const byLevel = Object.fromEntries(LEVELS.map((l) => [l, { correct: 0, total: 0 }])) as Record<
    Level,
    { correct: number; total: number }
  >;
  for (const a of answers) {
    const level = getQuestionById(a.question_id)?.level;
    if (!level) continue;
    byLevel[level].total += 1;
    if (a.correct) byLevel[level].correct += 1;
  }

  const result: MatchResult = {
    score,
    correctCount,
    total: QUESTIONS_PER_MATCH,
    totalTimeMs,
    badge: badgeFor(correctCount),
    byLevel,
  };
  const body: AnswerResponse = { ...base, done: true, result };
  return Response.json(body);
}
