import { createClient } from "@/lib/supabase/server";
import type { InterestBrief } from "@/lib/interests/brief";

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
  activated_at: string | null;
  last_activity_at: string;
};

export const INTEREST_COLUMNS =
  "id, owner_user_id, title, raw_text, objective, category, industries, company_types, needs, regions, " +
  "commercial_terms, qualifications, timeframe, constraints_text, status, visibility, activated_at, last_activity_at";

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
