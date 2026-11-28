import type { Level } from "./schemas";

export const QUESTIONS_PER_MATCH = 15;
export const QUESTIONS_PER_LEVEL_IN_MATCH = 5;
export const TIME_LIMIT_MS = 30_000;
/** 30 s + 2 s latency tolerance (prd.md §6.2). */
export const TIMEOUT_THRESHOLD_MS = TIME_LIMIT_MS + 2_000;
export const MAX_SPEED_BONUS = 50;
export const SESSION_TTL_MS = 30 * 60_000;

export const BASE_POINTS: Record<Level, number> = {
  beginner: 100,
  intermediate: 150,
  advanced: 200,
};

export const MAX_SCORE =
  QUESTIONS_PER_LEVEL_IN_MATCH *
    (BASE_POINTS.beginner + BASE_POINTS.intermediate + BASE_POINTS.advanced) +
  QUESTIONS_PER_MATCH * MAX_SPEED_BONUS; // 3000

/** Server-measured elapsed time above the tolerance counts as a timeout. */
export function isTimeout(timeMs: number): boolean {
  return timeMs > TIMEOUT_THRESHOLD_MS;
}

/** floor(50 × remaining / 30), with remaining clamped to [0, 30] s. */
export function speedBonus(timeMs: number): number {
  const remainingMs = Math.min(TIME_LIMIT_MS, Math.max(0, TIME_LIMIT_MS - timeMs));
  return Math.floor((MAX_SPEED_BONUS * remainingMs) / TIME_LIMIT_MS);
}

/** Points for one answer: base + speed bonus on correct answers only; 0 otherwise. */
export function scoreAnswer(level: Level, correct: boolean, timeMs: number): number {
  if (!correct) return 0;
  return BASE_POINTS[level] + speedBonus(timeMs);
}

export const BADGES = ["explorer", "practitioner", "specialist", "expert", "master"] as const;
export type Badge = (typeof BADGES)[number];

/** Badge by correct count: 0–5 / 6–9 / 10–12 / 13–14 / 15 (prd.md §6.4). */
export function badgeFor(correctCount: number): Badge {
  if (correctCount >= 15) return "master";
  if (correctCount >= 13) return "expert";
  if (correctCount >= 10) return "specialist";
  if (correctCount >= 6) return "practitioner";
  return "explorer";
}
