/** Same formula as public.org_profile_completeness (migration 080), so the
 * settings page can show what's missing. A company appears in weekly
 * opportunities when it is verified and scores at least MATCHABLE_AT. */
export const MATCHABLE_AT = 60;

export type CompletenessInput = {
  name: string;
  industry: string | null;
  company_type: string | null;
  description: string | null;
  offers: string[];
  products_services: string[];
  regions_served: string[];
  city: string | null;
};

export function profileCompleteness(org: CompletenessInput): { score: number; missing: string[] } {
  const missing: string[] = [];
  let score = org.name.trim().length >= 2 ? 10 : 0;
  if (org.industry?.trim()) score += 15;
  else missing.push("industry");
  if (org.company_type?.trim()) score += 15;
  else missing.push("company type");
  if ((org.description ?? "").length >= 40) score += 15;
  else missing.push("a short description (40+ characters)");
  const items = org.offers.length + org.products_services.length;
  score += Math.min(25, 8 * items);
  if (items < 3) missing.push("at least 3 offers or products");
  if (org.regions_served.length) score += 20;
  else {
    if (org.city?.trim()) score += 10;
    missing.push("regions you serve");
  }
  return { score, missing };
}
