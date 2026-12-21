import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOrg, canManageOrg } from "@/lib/org/context";
import { OrgProfileForm } from "@/components/app/OrgForms";
import { VerificationForm } from "@/components/app/VerificationForm";
import { MATCHABLE_AT, profileCompleteness } from "@/lib/interests/completeness";
import { PLAN_LABEL } from "@/lib/interests/constants";

export const metadata = { title: "Company settings — Pivotroom" };

const VERIFICATION: Record<string, string> = {
  unverified: "Not verified yet",
  pending: "Verification in progress",
  verified: "✓ Verified",
  rejected: "Verification declined — contact us",
};

const fmtDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Addis_Ababa" });

export default async function CompanySettingsPage() {
  const { current } = await requireOrg();
  const supabase = await createClient();
  const { data: org } = await supabase
    .from("organizations")
    .select("id, name, industry, size_range, country, city, website, description, offers, needs, company_type, products_services, regions_served, verification_status, plan, tin, verification_note, verification_requested_at, verified_at")
    .eq("id", current.id)
    .maybeSingle();
  if (!org) notFound();
  const { score, missing } = profileCompleteness(org);
  const { data: appearRaw } = org.plan === "free" ? await supabase.rpc("free_appearance_info", { p_org: org.id }) : { data: null };
  const appear = appearRaw as { cap_from: string | null; cap_on: boolean; used: number; limit: number } | null;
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
        {appear ? (
          <p className="muted" style={{ margin: 0 }}>
            {appear.cap_on
              ? `On the free plan your company appears in up to ${appear.limit} other companies' results a month (${Math.min(appear.used, appear.limit)} used this month). `
              : appear.cap_from
                ? `On the free plan your company can appear in other companies' results without limit until ${fmtDay.format(new Date(appear.cap_from))}; after that, up to ${appear.limit} times a month. `
                : "On the free plan your company can appear in other companies' results without limit for now. "}
            <Link href="/app/billing">Paid plans have no limit.</Link>
          </p>
        ) : null}
      </section>
      <section className="app-card" id="verification">
        <h2>Verification</h2>
        {org.verification_status === "verified" ? (
          <p className="muted" style={{ margin: 0 }}>
            ✓ Verified{org.verified_at ? ` on ${fmtDay.format(new Date(org.verified_at))}` : ""}. Other companies see the
            Verified mark on your profile.
          </p>
        ) : org.verification_status === "pending" ? (
          <p className="muted" style={{ margin: 0 }}>
            We&apos;re checking your TIN and business licence
            {org.verification_requested_at ? ` (sent ${fmtDay.format(new Date(org.verification_requested_at))})` : ""}. We
            usually answer within one working day and will notify you here.
          </p>
        ) : canManageOrg(current) ? (
          <>
            {org.verification_status === "rejected" && org.verification_note ? (
              <p className="notice err" role="alert">
                We couldn&apos;t verify your company: {org.verification_note}
              </p>
            ) : (
              <p className="muted" style={{ margin: 0 }}>
                Verified companies can appear in other companies&apos; weekly opportunities. Send your TIN and a photo
                or PDF of your business licence.
              </p>
            )}
            <VerificationForm orgId={org.id} tin={org.tin} />
          </>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            Not verified yet. Your company&apos;s owner or an admin can send the TIN and business licence here.
          </p>
        )}
      </section>
      <section className="app-card">
        <OrgProfileForm org={org} canEdit={canManageOrg(current)} />
      </section>
    </div>
  );
}
