import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Level, Question } from "@/lib/schemas";
import { validateBank } from "@/lib/validate-bank";

const CATS: Record<Level, string[]> = {
  beginner: ["concepts", "business", "surfaces", "security-privacy"],
  intermediate: ["mcp", "skills", "subagents", "plan-mode"],
  advanced: ["hooks", "settings", "plugins", "headless-ci"],
};
const PREFIX: Record<Level, string> = { beginner: "beg", intermediate: "int", advanced: "adv" };

function makeQuestion(level: Level, n: number, answer: boolean): Question {
  return {
    id: `${PREFIX[level]}-${String(n).padStart(3, "0")}`,
    level,
    category: CATS[level][n % 4]!,
    answer,
    statement: { pt: `Afirmação número ${n}`, en: `Statement number ${n}` },
    explanation: { pt: `Explicação número ${n}`, en: `Explanation number ${n}` },
    sourceUrl: "https://code.claude.com/docs/en/overview",
    volatile: false,
    reviewed: false,
  };
}

function makeBank(overrides?: (qs: Question[]) => Question[]) {
  let questions: Question[] = (["beginner", "intermediate", "advanced"] as const).flatMap((l) =>
    Array.from({ length: 20 }, (_, i) => makeQuestion(l, i + 1, i % 2 === 0)),
  );
  if (overrides) questions = overrides(questions);
  return { version: 1, updatedAt: "2026-11-26", questions };
}

describe("validateBank", () => {
  it("accepts a well-formed bank", () => {
    expect(validateBank(makeBank()).errors).toEqual([]);
  });

  it("accepts the real content/questions.json", () => {
    const raw: unknown = JSON.parse(readFileSync("content/questions.json", "utf8"));
    expect(validateBank(raw).errors).toEqual([]);
  });

  it("rejects duplicated ids", () => {
    const bank = makeBank((qs) =>
      qs.map((q) => (q.id === "beg-002" ? { ...q, id: "beg-001" } : q)),
    );
    expect(validateBank(bank).errors).toContain("beg-001: duplicated id");
  });

  it("rejects an id prefix that does not match the level", () => {
    const bank = makeBank((qs) =>
      qs.map((q) => (q.id === "beg-001" ? { ...q, id: "adv-099" } : q)),
    );
    expect(validateBank(bank).errors.join()).toMatch(/adv-099: id prefix/);
  });

  it("rejects a category from another level", () => {
    const bank = makeBank((qs) =>
      qs.map((q) => (q.id === "beg-001" ? { ...q, category: "hooks" } : q)),
    );
    expect(validateBank(bank).errors.join()).toMatch(/category "hooks" is not allowed/);
  });

  it("rejects the wrong number of questions per level", () => {
    const bank = makeBank((qs) => qs.filter((q) => q.id !== "int-001"));
    expect(validateBank(bank).errors.join()).toMatch(/intermediate: expected 20/);
  });

  it("rejects a true/false balance outside 40–60%", () => {
    const bank = makeBank((qs) =>
      qs.map((q) => (q.level === "advanced" ? { ...q, answer: true } : q)),
    );
    expect(validateBank(bank).errors.join()).toMatch(/advanced: 20\/20/);
  });

  it("rejects a missing translation", () => {
    const bank = makeBank((qs) =>
      qs.map((q) =>
        q.id === "beg-001"
          ? ({ ...q, statement: { pt: q.statement.pt } } as unknown as Question)
          : q,
      ),
    );
    expect(validateBank(bank).errors.join()).toMatch(/statement\.en/);
  });

  it("rejects a non-https or non-official sourceUrl", () => {
    for (const sourceUrl of ["http://code.claude.com/docs", "https://example.com/docs"]) {
      const bank = makeBank((qs) => qs.map((q) => (q.id === "beg-001" ? { ...q, sourceUrl } : q)));
      expect(validateBank(bank).errors.join()).toMatch(/sourceUrl/);
    }
  });
});
