import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";
import { INTEREST_COLUMNS, getAllowance, getTrial, toBrief, type InterestRow } from "@/lib/interests/data";
import { InterestComposer } from "@/components/app/InterestComposer";
import { RanOutCard, type WidenOption } from "@/components/app/RanOut";

export const metadata = { title: "Interest — Pivotroom" };

export default async function EditInterestPage({ params, searchParams }: PageProps<"/app/interests/[id]">) {
  const { id } = await params;
  const { widened } = await searchParams;
  const { current, userId } = await requireOrg();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: interest } = await supabase
    .from("interests")
    .select(INTEREST_COLUMNS)
    .eq("id", id)
    .eq("org_id", current.id)
    .maybeSingle<InterestRow>();
  // Only the person who wrote it edits it.
  if (!interest || interest.owner_user_id !== userId || interest.status === "archived") notFound();
  const allowance = await getAllowance(current.id);
  // Free trial: approving the draft starts it; after that, one rewrite.
  const trial = interest.trial && allowance.limit === 0 ? await getTrial(current.id) : null;
  const trialProp = !trial
    ? undefined
    : interest.activated_at
      ? { kind: "rewrite" as const, rewritesLeft: trial.state === "ended" ? 0 : trial.rewritesLeft }
      : { kind: "start" as const };

  // Ran out of companies that fit: show how to find more.
  let ranOut: { shown: number; options: WidenOption[] } | null = null;
  if (!interest.trial && interest.status === "active" && interest.remaining_count === 0) {
    const [{ count }, { data: options }] = await Promise.all([
      supabase
        .from("opportunities")
        .select("id", { count: "exact", head: true })
        .eq("interest_id", interest.id)
        .eq("locked", false),
      supabase.rpc("interest_widen_options", { p_interest: interest.id }),
    ]);
    if (count) ranOut = { shown: count, options: options ?? [] };
  }
  const widenedCount = typeof widened === "string" && /^\d+$/.test(widened) ? Number(widened) : null;

  return (
    <div className="app-page">
      <p className="int-back">
        <Link href="/app/interests">← Interests</Link>
      </p>
      <h1 className="app-h1">{interest.status === "draft" ? "Review and approve" : "Edit interest"}</h1>
      <p className="app-sub">
        {interest.status === "draft"
          ? "Check the brief, then approve it to include it in weekly matching."
          : "Changes apply from the next weekly matching. Companies already shown won't be shown again."}
      </p>
      {widened === "error" ? (
        <p className="notice err" role="alert">
          That change couldn&apos;t be saved. Please try again.
        </p>
      ) : widenedCount !== null ? (
        <p className="notice ok" role="status">
          {widenedCount > 0
            ? `Saved. ${widenedCount} more ${widenedCount === 1 ? "company fits" : "companies fit"} now — up to 5 arrive next Monday at 8:00.`
            : "Saved. No more companies fit yet — we'll keep watching."}
        </p>
      ) : null}
      {ranOut ? <RanOutCard interestId={interest.id} shown={ranOut.shown} options={ranOut.options} canWiden /> : null}
      <section className="app-card">
        <InterestComposer
          orgId={current.id}
          allowanceLeft={trialProp?.kind === "start" ? 1 : allowance.left}
          monthlyLimit={trialProp?.kind === "start" ? 1 : allowance.limit}
          trial={trialProp}
          initial={{
            id: interest.id,
            rawText: interest.raw_text,
            brief: toBrief(interest),
            visibility: interest.visibility,
            status: interest.status,
          }}
        />
      </section>
    </div>
  );
}
