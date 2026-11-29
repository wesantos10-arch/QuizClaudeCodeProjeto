import "server-only";
import {
  LEADERBOARD_LIMIT,
  periodStart,
  rankLeaderboard,
  type CompletedMatch,
  type LeaderboardEntry,
  type Period,
} from "./leaderboard";
import { getSupabase } from "./supabase";

/**
 * Upper bound of completed matches read per query. The DB returns them already in
 * tie-break order, so the best match of every player near the top is always included.
 */
const MAX_ROWS = 2000;

export type TeamOption = { slug: string; name: string };

export async function fetchLeaderboard(opts: {
  period: Period;
  team?: string | null;
  limit?: number;
  now?: number;
}): Promise<LeaderboardEntry[]> {
  let query = getSupabase()
    .from("quiz_sessions")
    .select("nickname, team, team_slug, score, correct_count, total_time_ms, completed_at")
    .eq("status", "completed");

  const since = periodStart(opts.period, opts.now ?? Date.now());
  if (since) query = query.gte("completed_at", since.toISOString());
  if (opts.team) query = query.eq("team_slug", opts.team);

  const { data, error } = await query
    .order("score", { ascending: false })
    .order("correct_count", { ascending: false })
    .order("total_time_ms", { ascending: true })
    .order("completed_at", { ascending: true })
    .limit(MAX_ROWS);
  if (error) throw error;

  return rankLeaderboard((data ?? []) as CompletedMatch[], opts.limit ?? LEADERBOARD_LIMIT);
}

/** Teams that have at least one completed match, for the team filter. */
export async function fetchTeams(): Promise<TeamOption[]> {
  const { data, error } = await getSupabase()
    .from("quiz_sessions")
    .select("team, team_slug")
    .eq("status", "completed")
    .not("team_slug", "is", null)
    .order("completed_at", { ascending: false })
    .limit(MAX_ROWS);
  if (error) throw error;

  const bySlug = new Map<string, string>();
  for (const row of (data ?? []) as { team: string | null; team_slug: string | null }[]) {
    if (row.team_slug && row.team && !bySlug.has(row.team_slug))
      bySlug.set(row.team_slug, row.team);
  }
  return [...bySlug]
    .map(([slug, name]) => ({ slug, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
