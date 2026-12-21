import { createClient } from "@/lib/supabase/server";
import type { InterestBrief } from "@/lib/interests/brief";
import type { TrialInfo, TrialState } from "@/lib/interests/trial";

export type InterestRow = {
  id: string;
  owner_user_id: string;
  title: string;
  raw_text: string;
  objective: string | null;
  category: string;
  industries: string[];
  company_types: string[];
  needs: string[];
  regions: string[];
  commercial_terms: string | null;
  qualifications: string | null;
  timeframe: string | null;
  constraints_text: string | null;
  status: string;
  visibility: string;
  trial: boolean;
  activated_at: string | null;
  last_activity_at: string;
  /** Companies that fit and haven't been shown yet; 0 = ran out for now. */
  remaining_count: number | null;
  ran_out_at: string | null;
};

export const INTEREST_COLUMNS =
  "id, owner_user_id, title, raw_text, objective, category, industries, company_types, needs, regions, " +
  "commercial_terms, qualifications, timeframe, constraints_text, status, visibility, trial, activated_at, last_activity_at, " +
  "remaining_count, ran_out_at";

export function toBrief(row: InterestRow): InterestBrief {
  return {
    title: row.title,
    objective: row.objective ?? "",
    category: row.category as InterestBrief["category"],
    industries: row.industries,
    company_types: row.company_types,
    needs: row.needs,
    regions: row.regions,
    commercial_terms: row.commercial_terms ?? "",
    qualifications: row.qualifications ?? "",
    timeframe: row.timeframe ?? "",
    constraints_text: row.constraints_text ?? "",
  };
}

export async function getAllowance(orgId: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("interest_allowance", { p_org: orgId });
  const row = data?.[0];
  const limit = row?.monthly_limit ?? 0;
  const used = row?.used_this_month ?? 0;
  return { plan: row?.plan ?? "free", limit, used, left: Math.max(0, limit - used) };
}

/** The company's free-trial status (see lib/interests/trial.ts). */
export async function getTrial(orgId: string): Promise<TrialInfo> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("trial_info", { p_org: orgId });
  const row = data?.[0];
  return {
    state: (row?.state ?? "none") as TrialState,
    startedAt: row?.started_at ?? null,
    firstMatchAt: row?.first_match_at ?? null,
    endsAt: row?.ends_at ?? null,
    visibleCount: row?.visible_count ?? 0,
    lockedCount: row?.locked_count ?? 0,
    rewritesLeft: row?.rewrites_left ?? 0,
    bonusUntil: row?.bonus_until ?? null,
    bonusMonth: row?.bonus_month ?? false,
    usedElsewhere: row?.used_elsewhere ?? false,
  };
}

/** A free company that can still start its trial. */
export function canStartTrial(trial: TrialInfo): boolean {
  return trial.state === "available" && !trial.usedElsewhere;
}
