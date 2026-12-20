import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";
import { INTEREST_COLUMNS, getAllowance, getTrial, toBrief, type InterestRow } from "@/lib/interests/data";
import { InterestComposer } from "@/components/app/InterestComposer";

export const metadata = { title: "Interest — Pivotroom" };

export default async function EditInterestPage({ params }: PageProps<"/app/interests/[id]">) {
  const { id } = await params;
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
