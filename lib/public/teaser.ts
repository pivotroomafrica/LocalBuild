import { cache } from "react";
import { getDirectoryForRequest } from "@/lib/public/cached";
import { createServiceRoleClient } from "@/lib/supabase/service";

export type LandingTeaser = { experts: number; fields: number; companies: number };

/**
 * Real numbers only for the logged-out landing page (no names or photos):
 * published experts, the fields they cover, and verified companies.
 * Zero means "don't show that number".
 */
export const getLandingTeaser = cache(async (): Promise<LandingTeaser> => {
  const experts = await getDirectoryForRequest();
  const fields = new Set(experts.flatMap((expert) => expert.categoryNames)).size;

  let companies = 0;
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    // Before migration 079 is applied the table doesn't exist: count 0.
    const { count, error } = await createServiceRoleClient()
      .from("organizations")
      .select("id", { count: "exact", head: true })
      .eq("verification_status", "verified")
      .is("suspended_at", null);
    if (!error) companies = count ?? 0;
  }
  return { experts: experts.length, fields, companies };
});
