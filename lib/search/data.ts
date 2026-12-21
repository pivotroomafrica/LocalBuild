import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { AiAllowance } from "./types";

/** What the company may do with AI search this month (087). */
export async function getAllowance(orgId: string): Promise<AiAllowance> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("org_ai_allowance", { p_org: orgId });
  const v = (data ?? {}) as Record<string, unknown>;
  return {
    plan: typeof v.plan === "string" ? v.plan : "free",
    trial: v.trial === true,
    ai: v.ai === true,
    deep: v.deep === true,
    budgetEtb: Number(v.budget_etb ?? 0),
    usedEtb: Number(v.used_etb ?? 0),
    left: v.left === true,
    searches: Number(v.searches ?? 0),
  };
}

export type RecentSearch = { id: string; query: string; createdAt: string };

/** The person's own latest searches in this company ("Recent requests"). */
export async function getRecentSearches(orgId: string, userId: string, limit = 8): Promise<RecentSearch[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("app_searches")
    .select("id, query, created_at")
    .eq("org_id", orgId)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((r) => ({ id: r.id, query: r.query, createdAt: r.created_at }));
}
