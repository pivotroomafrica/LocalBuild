import "server-only";

import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";

/**
 * Plain first-message drafts for outreach from an opportunity (086). Kept
 * out of the "use server" actions file so these helpers can't be called
 * from the browser as server actions.
 */

export type DraftContext = {
  myName: string;
  myOrg: string;
  company: string;
  interestTitle: string;
  objective: string | null;
  needs: string[];
  reason: string | null;
};

/** Plain draft used without AI (no key, cap reached or AI error). */
export function templateDraft(c: DraftContext): string {
  const want = c.objective?.trim() || c.interestTitle;
  return [
    `Hello ${c.company} team,`,
    "",
    `${c.myName ? `I'm ${c.myName} from ${c.myOrg}` : `We're ${c.myOrg}`}. We're currently looking to ${want.charAt(0).toLowerCase()}${want.slice(1).replace(/\.$/, "")}, and your company looks like a good fit.`,
    "",
    "Would you be open to a short call to see if we can work together?",
    "",
    "Best regards,",
    c.myName || c.myOrg,
  ].join("\n");
}

export async function loadDraftContext(opportunityId: string): Promise<DraftContext | null> {
  const { current, fullName } = await requireOrg();
  const supabase = await createClient();
  const { data: opps } = await supabase.rpc("my_opportunities", { p_org: current.id });
  const opp = (opps ?? []).find((o) => o.id === opportunityId);
  if (!opp) return null;
  const { data: interest } = await supabase
    .from("interests")
    .select("title, objective, needs")
    .eq("id", opp.interest_id)
    .maybeSingle();
  return {
    myName: fullName && !fullName.includes("@") ? fullName : "",
    myOrg: current.name,
    company: opp.company_name,
    interestTitle: interest?.title ?? opp.interest_title,
    objective: interest?.objective ?? null,
    needs: interest?.needs ?? [],
    reason: opp.reason,
  };
}

export async function templateDraftFor(opportunityId: string): Promise<string | null> {
  const context = await loadDraftContext(opportunityId);
  return context ? templateDraft(context) : null;
}

