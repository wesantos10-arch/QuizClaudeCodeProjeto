import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

const envSchema = z.object({
  SUPABASE_URL: z
    .url()
    .refine(
      (u) => !/\/rest\/v1\/?$/.test(u),
      "SUPABASE_URL must be the project URL, without /rest/v1",
    ),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20, "SUPABASE_SERVICE_ROLE_KEY is missing"),
});

let client: SupabaseClient | undefined;

/**
 * Server-only Supabase client using the service role key (bypasses RLS).
 * Never import this from a Client Component.
 */
export function getSupabase(): SupabaseClient {
  if (client) return client;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(
      `Invalid Supabase env: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`,
    );
  }

  client = createClient(parsed.data.SUPABASE_URL, parsed.data.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}
