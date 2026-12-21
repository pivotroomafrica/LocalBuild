import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";
import { templateDraftFor } from "@/lib/outreach/templates";
import { ReachOutForm } from "@/components/app/OutreachForms";

export const metadata = { title: "Reach out — Pivotroom" };

/** Write the first message to a matched company (086). */
export default async function ReachOutPage({ params }: PageProps<"/app/opportunities/[id]/reach-out">) {
  const { id } = await params;
  const { current } = await requireOrg();
  const supabase = await createClient();
  const [{ data: opps }, { data: threads }] = await Promise.all([
    supabase.rpc("my_opportunities", { p_org: current.id }),
    supabase.rpc("my_outreach_threads", { p_org: current.id }),
  ]);
  const opp = (opps ?? []).find((o) => o.id === id);
  if (!opp) notFound();
  const open = (threads ?? []).find((t) => t.opportunity_id === id && ["pending", "accepted"].includes(t.status));
  if (open) redirect(`/app/messages/${open.id}`);
  const draft = (await templateDraftFor(id)) ?? "";

  return (
    <div className="app-page">
      <p className="app-sub" style={{ marginBottom: 4 }}>
        <Link href="/app/opportunities">← Opportunities</Link>
      </p>
      <h1 className="app-h1">Reach out to {opp.company_name}</h1>
      <p className="app-sub">
        For your interest &ldquo;{opp.interest_title}&rdquo;
        {opp.reason ? ` · ${opp.reason}` : ""}
      </p>
      <section className="app-card">
        <ReachOutForm opportunityId={id} initial={draft} company={opp.company_name} />
      </section>
    </div>
  );
}
