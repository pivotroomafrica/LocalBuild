import "server-only";

import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";

/**
 * Plain first-message drafts for reaching out from a search result (087).
 * Not in the "use server" file, so they can't be called from the browser.
 */

export type DirectContext = { myName: string; myOrg: string; company: string; lookingFor: string | null; offers: string[] };

export function directTemplate(c: DirectContext): string {
  const want = c.lookingFor?.trim();
  return [
    `Hello ${c.company} team,`,
    "",
    `${c.myName ? `I'm ${c.myName} from ${c.myOrg}` : `We're ${c.myOrg}`}.${
      want ? ` We're looking for ${want.charAt(0).toLowerCase()}${want.slice(1).replace(/\.$/, "")}, and your company looks like a good fit.` : " We came across your company on Pivotroom and think we could work together."
    }`,
    "",
    "Would you be open to a short call to see if we can work together?",
    "",
    "Best regards,",
    c.myName || c.myOrg,
  ].join("\n");
}

export async function loadDirectContext(companyId: string, searchId: string | null): Promise<DirectContext | null> {
  const { current, fullName } = await requireOrg();
  const supabase = await createClient();
  const { data: cards } = await supabase.rpc("company_card", { p_org: current.id, p_company: companyId });
  const card = cards?.[0];
  if (!card) return null;
  let lookingFor: string | null = null;
  if (searchId) {
    const { data: s } = await supabase.from("app_searches").select("query, summary").eq("id", searchId).maybeSingle();
    // Only the AI's one-line summary reads well inside a sentence; the
    // person's own words are not quoted to the other company.
    lookingFor = s?.summary || null;
  }
  return {
    myName: fullName && !fullName.includes("@") ? fullName : "",
    myOrg: current.name,
    company: card.name,
    lookingFor,
    offers: card.offers ?? [],
  };
}

export async function directTemplateFor(companyId: string, searchId: string | null): Promise<string | null> {
  const c = await loadDirectContext(companyId, searchId);
  return c ? directTemplate(c) : null;
}

