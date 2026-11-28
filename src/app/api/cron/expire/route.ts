import { jsonError } from "@/lib/request";
import { getSupabase } from "@/lib/supabase";

/** Cleanup job: marks sessions in progress for more than 30 min as expired. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  // Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`.
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return jsonError(401, "unauthorized");
  }

  const { data, error } = await getSupabase().rpc("expire_stale_sessions");
  if (error) throw error;
  return Response.json({ expired: data as number });
}
