import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOrg, canManageOrg } from "@/lib/org/context";
import { OrgProfileForm } from "@/components/app/OrgForms";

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
    .select("id, name, industry, size_range, country, city, website, description, offers, needs, verification_status")
    .eq("id", current.id)
    .maybeSingle();
  if (!org) notFound();

  return (
    <div className="app-page">
      <h1 className="app-h1">Company settings</h1>
      <p className="app-sub">
        {VERIFICATION[org.verification_status] ?? org.verification_status}
        {" · "}
        <Link href="/app/onboarding?new=1">Add another company</Link>
      </p>
      <section className="app-card">
        <OrgProfileForm org={org} canEdit={canManageOrg(current)} />
      </section>
    </div>
  );
}
