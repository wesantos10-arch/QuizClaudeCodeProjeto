// Contract tests for GET /api/leaderboard against the in-memory Supabase fake.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/leaderboard/route";
import { allKeys } from "../helpers/api";
import { FakeDb } from "../helpers/fake-supabase";

const fake = vi.hoisted(() => ({ db: undefined as unknown as { client: unknown } }));
vi.mock("@/lib/supabase", () => ({ getSupabase: () => fake.db.client }));

let db: FakeDb;
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

function seed(row: Record<string, unknown>) {
  db.table("quiz_sessions").push({
    id: crypto.randomUUID(),
    status: "completed",
    team: null,
    team_slug: null,
    correct_count: 8,
    total_time_ms: 90_000,
    ip_hash: "secret-hash",
    completed_at: hoursAgo(1),
    ...row,
  });
}

async function get(query = "") {
  const res = await GET(new Request(`http://localhost:3000/api/leaderboard${query}`));
  return { status: res.status, json: await res.json() };
}

beforeEach(() => {
  db = new FakeDb();
  fake.db = db;
});

describe("GET /api/leaderboard", () => {
  it("lists only completed matches, best per player, in order", async () => {
    seed({ nickname: "Ana", score: 1200 });
    seed({ nickname: "Ana", score: 1800 });
    seed({ nickname: "Bia", score: 1500 });
    seed({ nickname: "Caio", score: 2900, status: "in_progress", completed_at: null });
    seed({ nickname: "Duda", score: 2500, status: "expired", completed_at: null });

    const { status, json } = await get();
    expect(status).toBe(200);
    expect(
      json.entries.map((e: { nickname: string; score: number }) => [e.nickname, e.score]),
    ).toEqual([
      ["Ana", 1800],
      ["Bia", 1500],
    ]);
  });

  it("filters by period and team", async () => {
    seed({ nickname: "Velho", score: 3000, completed_at: hoursAgo(24 * 10) });
    seed({ nickname: "Ana", score: 1000, team: "Azul", team_slug: "azul" });
    seed({ nickname: "Bia", score: 2000, team: "Verde", team_slug: "verde" });

    expect((await get("?period=week")).json.entries).toHaveLength(2);
    expect((await get("?period=all")).json.entries[0].nickname).toBe("Velho");
    const azul = (await get("?period=all&team=azul")).json.entries;
    expect(azul.map((e: { nickname: string }) => e.nickname)).toEqual(["Ana"]);
  });

  it("never exposes session ids or the IP hash", async () => {
    seed({ nickname: "Ana", score: 1000 });
    const keys = allKeys((await get()).json);
    for (const k of ["id", "ip_hash", "question_ids", "team_slug"]) expect(keys).not.toContain(k);
  });

  it("rejects invalid filters with 400", async () => {
    expect((await get("?period=year")).status).toBe(400);
    expect((await get("?team=DROP%20TABLE")).status).toBe(400);
    expect((await get("?limit=500")).status).toBe(400);
  });
});
