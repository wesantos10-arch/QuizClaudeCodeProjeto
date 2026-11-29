import { z } from "zod";
import { DEFAULT_PERIOD, LEADERBOARD_LIMIT, PERIODS } from "@/lib/leaderboard";
import { fetchLeaderboard } from "@/lib/leaderboard-query";
import { jsonError } from "@/lib/request";

const querySchema = z.object({
  period: z.enum(PERIODS).default(DEFAULT_PERIOD),
  team: z
    .string()
    .regex(/^[a-z0-9-]{1,40}$/)
    .optional(),
  limit: z.coerce.number().int().min(1).max(LEADERBOARD_LIMIT).default(LEADERBOARD_LIMIT),
});

/** GET /api/leaderboard?period=day|week|month|all&team=<slug>&limit=50 (prd.md §9.5). */
export async function GET(req: Request) {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const parsed = querySchema.safeParse(params);
  if (!parsed.success) return jsonError(400, "invalid_request");

  const entries = await fetchLeaderboard(parsed.data);
  return Response.json(
    { period: parsed.data.period, team: parsed.data.team ?? null, entries },
    { headers: { "cache-control": "no-store" } },
  );
}
