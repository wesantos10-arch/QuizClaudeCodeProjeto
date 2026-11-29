import { describe, expect, it } from "vitest";
import { periodStart, rankLeaderboard, type CompletedMatch } from "@/lib/leaderboard";

const match = (over: Partial<CompletedMatch>): CompletedMatch => ({
  nickname: "Ana",
  team: null,
  team_slug: null,
  score: 1000,
  correct_count: 8,
  total_time_ms: 100_000,
  completed_at: "2026-11-28T12:00:00.000Z",
  ...over,
});

describe("rankLeaderboard", () => {
  it("keeps only the best match per nickname+team", () => {
    const ranked = rankLeaderboard([
      match({ score: 900 }),
      match({ score: 1500 }),
      match({ nickname: "ana", score: 1200 }), // same player, case-insensitive
      match({ team: "Azul", team_slug: "azul", score: 800 }), // same nickname, other team
    ]);
    expect(ranked.map((e) => [e.nickname, e.team, e.score])).toEqual([
      ["Ana", null, 1500],
      ["Ana", "Azul", 800],
    ]);
  });

  it("breaks ties by correct count, then lower time, then older", () => {
    const ranked = rankLeaderboard([
      match({ nickname: "D", completed_at: "2026-11-28T13:00:00.000Z" }),
      match({ nickname: "C", completed_at: "2026-11-28T11:00:00.000Z" }),
      match({ nickname: "B", total_time_ms: 50_000 }),
      match({ nickname: "A", correct_count: 9 }),
    ]);
    expect(ranked.map((e) => e.nickname)).toEqual(["A", "B", "C", "D"]);
    expect(ranked.map((e) => e.rank)).toEqual([1, 2, 3, 4]);
  });

  it("caps the list at the limit", () => {
    const many = Array.from({ length: 60 }, (_, i) => match({ nickname: `P${i}`, score: i }));
    const ranked = rankLeaderboard(many);
    expect(ranked).toHaveLength(50);
    expect(ranked[0]!.score).toBe(59);
  });
});

describe("periodStart", () => {
  const now = Date.parse("2026-11-28T12:00:00.000Z");
  it("uses rolling windows and no bound for all time", () => {
    expect(periodStart("day", now)?.toISOString()).toBe("2026-11-27T12:00:00.000Z");
    expect(periodStart("week", now)?.toISOString()).toBe("2026-11-21T12:00:00.000Z");
    expect(periodStart("month", now)?.toISOString()).toBe("2026-10-29T12:00:00.000Z");
    expect(periodStart("all", now)).toBeNull();
  });
});
