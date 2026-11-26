import { describe, expect, it } from "vitest";
import { MAX_SCORE, badgeFor, isTimeout, scoreAnswer, speedBonus } from "@/lib/scoring";

describe("speedBonus", () => {
  it("is 50 for an instant answer and 0 at the time limit", () => {
    expect(speedBonus(0)).toBe(50);
    expect(speedBonus(30_000)).toBe(0);
  });

  it("is floor(50 × remaining / 30)", () => {
    expect(speedBonus(10_000)).toBe(33); // 50 × 20/30 = 33.3
    expect(speedBonus(15_000)).toBe(25);
    expect(speedBonus(29_999)).toBe(0);
  });

  it("never goes negative inside the latency tolerance", () => {
    expect(speedBonus(31_500)).toBe(0);
  });
});

describe("scoreAnswer", () => {
  it("uses 100 / 150 / 200 base points per level", () => {
    expect(scoreAnswer("beginner", true, 30_000)).toBe(100);
    expect(scoreAnswer("intermediate", true, 30_000)).toBe(150);
    expect(scoreAnswer("advanced", true, 30_000)).toBe(200);
  });

  it("adds the speed bonus only to correct answers", () => {
    expect(scoreAnswer("advanced", true, 0)).toBe(250);
    expect(scoreAnswer("advanced", false, 0)).toBe(0);
  });

  it("caps a perfect match at 3000", () => {
    expect(MAX_SCORE).toBe(3000);
  });
});

describe("isTimeout", () => {
  it("allows 2 s of latency tolerance above 30 s", () => {
    expect(isTimeout(30_000)).toBe(false);
    expect(isTimeout(32_000)).toBe(false);
    expect(isTimeout(32_001)).toBe(true);
  });
});

describe("badgeFor", () => {
  it.each([
    [0, "explorer"],
    [5, "explorer"],
    [6, "practitioner"],
    [9, "practitioner"],
    [10, "specialist"],
    [12, "specialist"],
    [13, "expert"],
    [14, "expert"],
    [15, "master"],
  ])("%i correct → %s", (correct, badge) => {
    expect(badgeFor(correct)).toBe(badge);
  });
});
