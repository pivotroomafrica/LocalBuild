import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOrg, canManageOrg } from "@/lib/org/context";
import { OrgProfileForm } from "@/components/app/OrgForms";
import { MATCHABLE_AT, profileCompleteness } from "@/lib/interests/completeness";
import { PLAN_LABEL } from "@/lib/interests/constants";

export const metadata = { title: "Company settings — Pivotroom" };

const VERIFICATION: Record<string, string> = {
  unverified: "Not verified yet",
  pending: "Verification in progress",
  verified: "✓ Verified",
  rejected: "Verification declined — contact us",
};

export default async function CompanySettingsPage() {
  const { current } = await requireOrg();
  const supabase = await createClient();
  const { data: org } = await supabase
    .from("organizations")
    .select("id, name, industry, size_range, country, city, website, description, offers, needs, company_type, products_services, regions_served, verification_status, plan")
    .eq("id", current.id)
    .maybeSingle();
  if (!org) notFound();
  const { score, missing } = profileCompleteness(org);
  const verified = org.verification_status === "verified";

  return (
    <div className="app-page">
      <h1 className="app-h1">Company settings</h1>
      <p className="app-sub">
        {VERIFICATION[org.verification_status] ?? org.verification_status}
        {" · "}
        <Link href="/app/onboarding?new=1">Add another company</Link>
      </p>
      <section className="app-card app-meter-card">
        <div className="app-meter-head">
          <strong>Profile {score}% complete</strong>
          <span className="muted">Plan: {PLAN_LABEL[org.plan] ?? org.plan}</span>
        </div>
        <div className="app-meter" aria-hidden="true">
          <span style={{ width: `${Math.min(100, score)}%` }} />
        </div>
        <p className="muted" style={{ margin: 0 }}>
          {verified && score >= MATCHABLE_AT
            ? "Your company can appear in other companies' weekly opportunities."
            : `To appear in other companies' weekly opportunities, your company needs to be verified${
                score < MATCHABLE_AT ? ` and ${MATCHABLE_AT}% complete. Add: ${missing.join(", ")}` : ""
              }.`}
        </p>
      </section>
      <section className="app-card">
        <OrgProfileForm org={org} canEdit={canManageOrg(current)} />
      </section>
    </div>
  );
}
