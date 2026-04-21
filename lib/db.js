/**
 * Supabase client and plan resolution utilities.
 *
 * Exports a shared Supabase client and `resolveUserPlan`, which looks up the
 * most recent financial plan for a given token. It checks `anonymous_plans`
 * first (unauthenticated users) and falls back to `plans` (authenticated users).
 * The returned plan object is tagged with `_table` so callers know which table
 * to write back to.
 *
 * Required env vars: SUPABASE_URL, SUPABASE_ANON_KEY
 */

import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

/**
 * Resolves the most recent financial plan for a user token.
 * Returns `{ plan }` on success or `{ error }` on database failure.
 * Returns `{ plan: null }` when no plan exists for the token.
 */
export async function resolveUserPlan(token) {
  let { data: plan, error } = await supabase
    .from("anonymous_plans")
    .select("id, plan_name, plan_data, current_balances, updated_at, anonymous_user_id")
    .eq("anonymous_user_id", token)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return { error };

  if (!plan) {
    ({ data: plan, error } = await supabase
      .from("plans")
      .select("id, plan_name, plan_data, current_balances, updated_at, user_id")
      .eq("user_id", token)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle());

    if (error) return { error };
    if (plan) plan._table = "plans";
  } else {
    plan._table = "anonymous_plans";
  }

  return { plan };
}
