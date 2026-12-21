import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";
import { directTemplateFor } from "@/lib/search/actions";
import { DirectReachOutForm } from "@/components/app/OutreachForms";

export const metadata = { title: "Reach out — Pivotroom" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Write the first message to a company found in a search (087). */
export default async function DirectReachOutPage({ params, searchParams }: PageProps<"/app/companies/[id]/reach-out">) {
  const { id } = await params;
  const sp = await searchParams;
  const from = typeof sp.from === "string" && UUID.test(sp.from) ? sp.from : null;
  if (!UUID.test(id)) notFound();
  const { current } = await requireOrg();
  const supabase = await createClient();
  const [{ data: cards }, { data: threads }] = await Promise.all([
    supabase.rpc("company_card", { p_org: current.id, p_company: id }),
    supabase.rpc("my_outreach_threads", { p_org: current.id }),
  ]);
  const card = cards?.[0];
  if (!card) notFound();
  const open = (threads ?? []).find((t) => t.other_org === id && ["pending", "accepted"].includes(t.status));
  if (open) redirect(`/app/messages/${open.id}`);
  const draft = (await directTemplateFor(id, from)) ?? "";

  return (
    <div className="app-page">
      <p className="app-sub" style={{ marginBottom: 4 }}>
        <Link href={from ? `/app/search/${from}` : "/app"}>← Back to results</Link>
      </p>
      <h1 className="app-h1">Reach out to {card.name}</h1>
      <p className="app-sub">
        {[card.industry, card.company_type, card.city].filter(Boolean).join(" · ")}
        {card.offers?.length ? ` · Offers ${card.offers.slice(0, 4).join(", ")}` : ""}
      </p>
      <section className="app-card">
        <DirectReachOutForm companyId={id} searchId={from} initial={draft} company={card.name} />
      </section>
    </div>
  );
}
