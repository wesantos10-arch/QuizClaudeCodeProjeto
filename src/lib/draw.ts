import { LEVELS } from "./schemas";
import { QUESTIONS_PER_LEVEL_IN_MATCH } from "./scoring";

export type DrawableQuestion = {
  id: string;
  level: (typeof LEVELS)[number];
  category: string;
  answer: boolean;
};

export const MIN_TRUE_PER_MATCH = 6;
export const MAX_TRUE_PER_MATCH = 9;
export const MAX_PER_CATEGORY_PER_LEVEL = 2;

const ATTEMPTS_PREFERRING_UNSEEN = 200;
const ATTEMPTS_TOTAL = 400;

export class DrawError extends Error {}

/** Fisher–Yates with an injectable RNG so the draw is deterministic in tests. */
function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function pickLevel<Q extends DrawableQuestion>(candidates: Q[]): Q[] | null {
  const perCategory = new Map<string, number>();
  const picked: Q[] = [];
  for (const q of candidates) {
    const n = perCategory.get(q.category) ?? 0;
    if (n >= MAX_PER_CATEGORY_PER_LEVEL) continue;
    perCategory.set(q.category, n + 1);
    picked.push(q);
    if (picked.length === QUESTIONS_PER_LEVEL_IN_MATCH) return picked;
  }
  return null;
}

/**
 * Draws 15 questions: 5 per level in order (beginner → intermediate → advanced),
 * ≤ 2 per category per level, 6–9 "true" answers in total, preferring questions
 * whose IDs are not in `recentIds`. Pure: same pool + same RNG ⇒ same result.
 */
export function drawQuestions<Q extends DrawableQuestion>(
  pool: readonly Q[],
  options: { recentIds?: readonly string[]; rng?: () => number } = {},
): Q[] {
  const rng = options.rng ?? Math.random;
  const recent = new Set(options.recentIds ?? []);
  const byLevel = LEVELS.map((level) => pool.filter((q) => q.level === level));

  for (const [i, qs] of byLevel.entries()) {
    if (qs.length < QUESTIONS_PER_LEVEL_IN_MATCH) {
      throw new DrawError(`Not enough ${LEVELS[i]} questions (${qs.length})`);
    }
  }

  for (let attempt = 0; attempt < ATTEMPTS_TOTAL; attempt++) {
    const preferUnseen = attempt < ATTEMPTS_PREFERRING_UNSEEN;
    const match: Q[] = [];

    for (const qs of byLevel) {
      const shuffled = shuffle(qs, rng);
      const ordered = preferUnseen
        ? [
            ...shuffled.filter((q) => !recent.has(q.id)),
            ...shuffled.filter((q) => recent.has(q.id)),
          ]
        : shuffled;
      const picked = pickLevel(ordered);
      if (!picked) break;
      match.push(...picked);
    }

    if (match.length !== QUESTIONS_PER_LEVEL_IN_MATCH * LEVELS.length) continue;
    const trueCount = match.filter((q) => q.answer).length;
    if (trueCount >= MIN_TRUE_PER_MATCH && trueCount <= MAX_TRUE_PER_MATCH) return match;
  }

  throw new DrawError("Could not draw a balanced match from the question pool");
}
