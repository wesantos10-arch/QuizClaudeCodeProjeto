// Contract/regression tests for the match Route Handlers (prd.md §9.5), run against an
// in-memory Supabase fake. They pin the anti-cheat invariants from CLAUDE.md, which an
// AI reviewing its own route changes is most likely to miss.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as answer } from "@/app/api/quiz/answer/route";
import { POST as next } from "@/app/api/quiz/next/route";
import { POST as start } from "@/app/api/quiz/start/route";
import { getQuestionById } from "@/lib/questions";
import { hashIp } from "@/lib/request";
import { BASE_POINTS } from "@/lib/scoring";
import { allKeys, call } from "../helpers/api";
import { FakeDb } from "../helpers/fake-supabase";

const fake = vi.hoisted(() => ({ db: undefined as unknown as { client: unknown } }));
vi.mock("@/lib/supabase", () => ({ getSupabase: () => fake.db.client }));

let db: FakeDb;
const T0 = new Date("2026-11-28T12:00:00.000Z").getTime();
const at = (ms: number) => vi.setSystemTime(T0 + ms);

/** Keys that would reveal the answer if they reached the client before answering. */
const SECRET_KEYS = ["answer", "correctAnswer", "explanation", "sourceUrl", "category", "reviewed"];

beforeEach(() => {
  db = new FakeDb();
  fake.db = db;
  vi.stubEnv("IP_HASH_SALT", "test-salt");
  // Production behaviour: only reviewed questions are drawn.
  vi.stubEnv("ALLOW_UNREVIEWED", "false");
  vi.useFakeTimers({ toFake: ["Date"] });
  at(0);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

async function startMatch() {
  const res = await call(start, { nickname: "Ana", team: "Time Azul", locale: "pt" });
  expect(res.status).toBe(200);
  return res.json as { sessionId: string; question: { id: string } };
}

function session(id: string) {
  return db.table("quiz_sessions").find((r) => r.id === id)!;
}

function truth(questionId: string): boolean {
  return getQuestionById(questionId)!.answer;
}

describe("POST /api/quiz/start", () => {
  it("returns only {id, level, statement} for the first question", async () => {
    const res = await call(start, { nickname: "Ana", locale: "en" });
    expect(res.status).toBe(200);
    expect(Object.keys(res.json.question).sort()).toEqual(["id", "level", "statement"]);
    for (const k of SECRET_KEYS) expect(allKeys(res.json)).not.toContain(k);
  });

  it("stores a salted IP hash and never the raw IP", async () => {
    const { sessionId } = await startMatch();
    const row = session(sessionId);
    expect(row.ip_hash).toBe(hashIp("203.0.113.7"));
    expect(JSON.stringify(row)).not.toContain("203.0.113.7");
  });

  it("starts the first question's clock on the server", async () => {
    const { sessionId } = await startMatch();
    expect(session(sessionId).current_served_at).toBe(new Date(T0).toISOString());
  });

  it("rate-limits at 20 matches per hour per IP", async () => {
    for (let i = 0; i < 20; i++)
      expect((await call(start, { nickname: "Ana", locale: "pt" })).status).toBe(200);
    const res = await call(start, { nickname: "Ana", locale: "pt" });
    expect(res.status).toBe(429);
    expect(res.json.error).toBe("rate_limited");

    // Another IP is unaffected.
    expect(
      (await call(start, { nickname: "Bia", locale: "pt" }, { "x-forwarded-for": "198.51.100.1" }))
        .status,
    ).toBe(200);
  });

  it("draws only reviewed questions in production", async () => {
    const { sessionId } = await startMatch();
    const ids = session(sessionId).question_ids as string[];
    expect(ids).toHaveLength(15);
    for (const id of ids) expect(getQuestionById(id)?.reviewed).toBe(true);
  });

  it("rejects invalid input with 400", async () => {
    expect((await call(start, { nickname: "A", locale: "pt" })).status).toBe(400);
    expect((await call(start, { nickname: "Ana", locale: "fr" })).status).toBe(400);
  });
});

describe("POST /api/quiz/answer", () => {
  it("scores on the server and ignores client-sent points or timing", async () => {
    const { sessionId, question } = await startMatch();
    at(10_000);
    const res = await call(answer, {
      sessionId,
      index: 0,
      answer: truth(question.id),
      points: 99_999,
      timeMs: 0,
    });
    expect(res.status).toBe(200);
    // Beginner: 100 + floor(50 × 20/30) = 133.
    expect(res.json.points).toBe(BASE_POINTS.beginner + 33);
    expect(db.table("session_answers")[0]).toMatchObject({ time_ms: 10_000, points: 133 });
  });

  it("accepts a correct answer within the 2 s tolerance, without speed bonus", async () => {
    const { sessionId, question } = await startMatch();
    at(31_500);
    const res = await call(answer, { sessionId, index: 0, answer: truth(question.id) });
    expect(res.json).toMatchObject({ correct: true, timedOut: false, points: 100 });
    expect(db.table("session_answers")[0]!.time_ms).toBe(30_000);
  });

  it("treats > 32 s as a timeout even if the answer is right", async () => {
    const { sessionId, question } = await startMatch();
    at(32_001);
    const res = await call(answer, { sessionId, index: 0, answer: truth(question.id) });
    expect(res.json).toMatchObject({ correct: false, timedOut: true, points: 0 });
    expect(db.table("session_answers")[0]).toMatchObject({ user_answer: null, correct: false });
  });

  it("rejects skipping ahead with 409 wrong_index", async () => {
    const { sessionId } = await startMatch();
    const res = await call(answer, { sessionId, index: 3, answer: true });
    expect(res.status).toBe(409);
    expect(res.json.error).toBe("wrong_index");
    expect(db.table("session_answers")).toHaveLength(0);
  });

  it("rejects answering the same question twice", async () => {
    const { sessionId, question } = await startMatch();
    await call(answer, { sessionId, index: 0, answer: true });
    const res = await call(answer, { sessionId, index: 0, answer: truth(question.id) });
    expect(res.status).toBe(409);
    expect(db.table("session_answers")).toHaveLength(1);
  });

  it("returns 409 already_answered when a concurrent answer won the insert", async () => {
    const { sessionId, question } = await startMatch();
    db.table("session_answers").push({
      session_id: sessionId,
      question_index: 0,
      question_id: question.id,
    });
    const res = await call(answer, { sessionId, index: 0, answer: true });
    expect(res.status).toBe(409);
    expect(res.json.error).toBe("already_answered");
    expect(session(sessionId).current_index).toBe(0);
  });

  it("refuses to score a question whose clock was never started", async () => {
    const { sessionId } = await startMatch();
    await call(answer, { sessionId, index: 0, answer: true });
    // Skipped /next: question 1 was never served.
    const res = await call(answer, { sessionId, index: 1, answer: true });
    expect(res.status).toBe(409);
    expect(res.json.error).toBe("not_served");
  });

  it("does not reveal the next question in the feedback", async () => {
    const { sessionId } = await startMatch();
    const res = await call(answer, { sessionId, index: 0, answer: true });
    expect(res.json.next).toEqual({ index: 1 });
    expect(allKeys(res.json)).not.toContain("statement");
  });

  it("returns 404 for an unknown session", async () => {
    const res = await call(answer, { sessionId: crypto.randomUUID(), index: 0, answer: true });
    expect(res.status).toBe(404);
  });
});

describe("POST /api/quiz/next", () => {
  it("does not restart the clock when the page is reloaded", async () => {
    const { sessionId } = await startMatch();
    at(10_000);
    const res = await call(next, { sessionId });
    expect(res.status).toBe(200);
    expect(res.json.timeLeftMs).toBe(20_000);
    expect(session(sessionId).current_served_at).toBe(new Date(T0).toISOString());
  });

  it("starts the clock for the next question and hides its answer", async () => {
    const { sessionId } = await startMatch();
    at(5_000);
    await call(answer, { sessionId, index: 0, answer: true });
    at(20_000);
    const res = await call(next, { sessionId });
    expect(res.json).toMatchObject({ index: 1, timeLeftMs: 30_000 });
    expect(Object.keys(res.json.question).sort()).toEqual(["id", "level", "statement"]);
    for (const k of SECRET_KEYS) expect(allKeys(res.json)).not.toContain(k);
    expect(session(sessionId).current_served_at).toBe(new Date(T0 + 20_000).toISOString());
  });

  it("expires sessions older than 30 min with 410", async () => {
    const { sessionId } = await startMatch();
    at(30 * 60_000 + 1);
    const res = await call(next, { sessionId });
    expect(res.status).toBe(410);
    expect(res.json.status).toBe("expired");
    expect(session(sessionId).status).toBe("expired");
    expect((await call(answer, { sessionId, index: 0, answer: true })).status).toBe(410);
  });
});

describe("full match", () => {
  it("completes after 15 answers with a consistent result, then closes", async () => {
    const { sessionId } = await startMatch();
    const ids = session(sessionId).question_ids as string[];
    let last;
    let expected = 0;

    for (let i = 0; i < 15; i++) {
      at(i * 60_000);
      if (i > 0) expect((await call(next, { sessionId })).json.index).toBe(i);
      at(i * 60_000 + 3_000);
      // Get the first 10 right, the rest wrong.
      const right = i < 10;
      last = await call(answer, { sessionId, index: i, answer: right === truth(ids[i]!) });
      expect(last.status).toBe(200);
      expected += last.json.points;
      expect(last.json.done).toBe(i === 14);
    }

    expect(last!.json.result).toMatchObject({
      score: expected,
      correctCount: 10,
      total: 15,
      totalTimeMs: 15 * 3_000,
      badge: "specialist",
      byLevel: {
        beginner: { correct: 5, total: 5 },
        intermediate: { correct: 5, total: 5 },
        advanced: { correct: 0, total: 5 },
      },
    });
    expect(session(sessionId)).toMatchObject({
      status: "completed",
      score: expected,
      correct_count: 10,
    });

    const after = await call(next, { sessionId });
    expect(after.status).toBe(410);
    expect(after.json.status).toBe("completed");
  });
});
