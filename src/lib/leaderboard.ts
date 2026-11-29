// Pure leaderboard rules (prd.md §5.2, §6.3). Safe for client and server: no DB, no question data.
import { foldText } from "./text";

export const PERIODS = ["day", "week", "month", "all"] as const;
export type Period = (typeof PERIODS)[number];
export const DEFAULT_PERIOD: Period = "week";
export const LEADERBOARD_LIMIT = 50;

const PERIOD_MS: Record<Exclude<Period, "all">, number> = {
  day: 24 * 60 * 60_000,
  week: 7 * 24 * 60 * 60_000,
  month: 30 * 24 * 60 * 60_000,
};

/** Rolling window start for a period (null = no lower bound). */
export function periodStart(period: Period, now: number): Date | null {
  return period === "all" ? null : new Date(now - PERIOD_MS[period]);
}

export function isPeriod(value: unknown): value is Period {
  return typeof value === "string" && (PERIODS as readonly string[]).includes(value);
}

/** A completed match as read from `quiz_sessions`. */
export type CompletedMatch = {
  nickname: string;
  team: string | null;
  team_slug: string | null;
  score: number;
  correct_count: number;
  total_time_ms: number;
  completed_at: string;
};

export type LeaderboardEntry = {
  rank: number;
  nickname: string;
  team: string | null;
  score: number;
  correctCount: number;
  totalTimeMs: number;
  completedAt: string;
};

/** Identity of a player on the leaderboard: nickname (case/accent-insensitive) + team slug. */
export function playerKey(nickname: string, teamSlug: string | null): string {
  return `${foldText(nickname.trim())}|${teamSlug ?? ""}`;
}

/** Tie-break: higher score → more correct → lower total time → older. */
export function compareMatches(a: CompletedMatch, b: CompletedMatch): number {
  return (
    b.score - a.score ||
    b.correct_count - a.correct_count ||
    a.total_time_ms - b.total_time_ms ||
    Date.parse(a.completed_at) - Date.parse(b.completed_at)
  );
}

/** Best match per nickname+team, ordered and ranked, capped at `limit`. */
export function rankLeaderboard(
  matches: readonly CompletedMatch[],
  limit = LEADERBOARD_LIMIT,
): LeaderboardEntry[] {
  const best = new Map<string, CompletedMatch>();
  for (const m of matches) {
    const key = playerKey(m.nickname, m.team_slug);
    const current = best.get(key);
    if (!current || compareMatches(m, current) < 0) best.set(key, m);
  }
  return [...best.values()]
    .sort(compareMatches)
    .slice(0, limit)
    .map((m, i) => ({
      rank: i + 1,
      nickname: m.nickname,
      team: m.team,
      score: m.score,
      correctCount: m.correct_count,
      totalTimeMs: m.total_time_ms,
      completedAt: m.completed_at,
    }));
}
