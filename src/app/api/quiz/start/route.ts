import type { StartResponse } from "@/lib/api-types";
import { DrawError, drawQuestions } from "@/lib/draw";
import { containsProfanity } from "@/lib/profanity";
import { getQuestionPool, toPublicQuestion } from "@/lib/questions";
import { getClientIp, hashIp, jsonError, readJson } from "@/lib/request";
import { startRequestSchema } from "@/lib/schemas";
import { QUESTIONS_PER_MATCH, TIME_LIMIT_MS } from "@/lib/scoring";
import { getSupabase } from "@/lib/supabase";
import { normalizeName, slugify } from "@/lib/text";

const MATCHES_PER_HOUR_PER_IP = 20;

export async function POST(req: Request) {
  const parsed = startRequestSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");

  const nickname = normalizeName(parsed.data.nickname);
  const team = parsed.data.team ? normalizeName(parsed.data.team) : null;
  const { locale, recentQuestionIds } = parsed.data;

  if (containsProfanity(nickname)) return jsonError(400, "profanity", { field: "nickname" });
  if (team && containsProfanity(team)) return jsonError(400, "profanity", { field: "team" });

  const db = getSupabase();
  const ipHash = hashIp(getClientIp(req));

  const since = new Date(Date.now() - 60 * 60_000).toISOString();
  const { count, error: countError } = await db
    .from("quiz_sessions")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", since);
  if (countError) throw countError;
  if ((count ?? 0) >= MATCHES_PER_HOUR_PER_IP) {
    return jsonError(429, "rate_limited", { retryAfterSec: 3600 });
  }

  let drawn;
  try {
    drawn = drawQuestions(getQuestionPool(), { recentIds: recentQuestionIds });
  } catch (e) {
    if (e instanceof DrawError) return jsonError(503, "no_questions");
    throw e;
  }

  const { data, error } = await db
    .from("quiz_sessions")
    .insert({
      nickname,
      team,
      team_slug: team ? slugify(team) || null : null,
      locale,
      question_ids: drawn.map((q) => q.id),
      current_index: 0,
      current_served_at: new Date().toISOString(),
      ip_hash: ipHash,
    })
    .select("id")
    .single();
  if (error) throw error;

  const body: StartResponse = {
    sessionId: data.id as string,
    total: QUESTIONS_PER_MATCH,
    index: 0,
    question: toPublicQuestion(drawn[0]!, locale),
    timeLimitSec: TIME_LIMIT_MS / 1000,
  };
  return Response.json(body);
}
