import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DrawError,
  MAX_TRUE_PER_MATCH,
  MIN_TRUE_PER_MATCH,
  drawQuestions,
  type DrawableQuestion,
} from "@/lib/draw";
import { LEVELS, type QuestionBank } from "@/lib/schemas";

/** Small deterministic PRNG (mulberry32). */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const bank = JSON.parse(readFileSync("content/questions.json", "utf8")) as QuestionBank;
const pool: DrawableQuestion[] = bank.questions;

describe("drawQuestions", () => {
  it("draws 5 per level, in level order", () => {
    const match = drawQuestions(pool, { rng: seeded(1) });
    expect(match).toHaveLength(15);
    expect(match.map((q) => q.level)).toEqual(LEVELS.flatMap((l) => Array(5).fill(l)));
  });

  it("respects every rule over many draws", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const match = drawQuestions(pool, { rng: seeded(seed) });
      const trueCount = match.filter((q) => q.answer).length;
      expect(trueCount).toBeGreaterThanOrEqual(MIN_TRUE_PER_MATCH);
      expect(trueCount).toBeLessThanOrEqual(MAX_TRUE_PER_MATCH);
      expect(new Set(match.map((q) => q.id)).size).toBe(15);

      for (const level of LEVELS) {
        const counts = new Map<string, number>();
        for (const q of match.filter((m) => m.level === level)) {
          counts.set(q.category, (counts.get(q.category) ?? 0) + 1);
        }
        expect(Math.max(...counts.values())).toBeLessThanOrEqual(2);
      }
    }
  });

  it("is deterministic for the same RNG seed", () => {
    const a = drawQuestions(pool, { rng: seeded(42) }).map((q) => q.id);
    const b = drawQuestions(pool, { rng: seeded(42) }).map((q) => q.id);
    expect(a).toEqual(b);
  });

  it("prefers questions not seen in recent matches", () => {
    const first = drawQuestions(pool, { rng: seeded(7) });
    const second = drawQuestions(pool, { rng: seeded(8) });
    const recentIds = [...first, ...second].map((q) => q.id);
    const third = drawQuestions(pool, { rng: seeded(9), recentIds });
    // 20 per level minus at most 10 recent leaves ≥ 10 unseen, so no repeats are needed.
    expect(third.filter((q) => recentIds.includes(q.id))).toEqual([]);
  });

  it("still draws when every question was seen recently", () => {
    const recentIds = pool.map((q) => q.id);
    expect(drawQuestions(pool, { rng: seeded(3), recentIds })).toHaveLength(15);
  });

  it("throws when a level has fewer than 5 questions", () => {
    const small = pool.filter((q) => q.level !== "advanced" || q.id < "adv-005");
    expect(() => drawQuestions(small)).toThrow(DrawError);
  });

  it("throws when the balance rule is impossible", () => {
    const allTrue = pool.map((q) => ({ ...q, answer: true }));
    expect(() => drawQuestions(allTrue, { rng: seeded(1) })).toThrow(DrawError);
  });
});
