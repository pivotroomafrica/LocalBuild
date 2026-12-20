import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOrg } from "@/lib/org/context";
import { canStartTrial, getAllowance, getTrial } from "@/lib/interests/data";
import { InterestComposer } from "@/components/app/InterestComposer";

export const metadata = { title: "New interest — Pivotroom" };

export default async function NewInterestPage() {
  const { current } = await requireOrg();
  const allowance = await getAllowance(current.id);
  const trial = allowance.limit === 0 ? await getTrial(current.id) : null;
  if (allowance.limit === 0 && !(trial && canStartTrial(trial))) redirect("/app/interests");

  return (
    <div className="app-page">
      <p className="int-back">
        <Link href="/app/interests">← Interests</Link>
      </p>
      <h1 className="app-h1">{trial ? "Your free-trial interest" : "New interest"}</h1>
      <p className="app-sub">Write it in your own words. We&apos;ll turn it into a short brief for you to check.</p>
      <section className="app-card">
        {trial ? (
          <InterestComposer orgId={current.id} allowanceLeft={1} monthlyLimit={1} trial={{ kind: "start" }} />
        ) : (
          <InterestComposer orgId={current.id} allowanceLeft={allowance.left} monthlyLimit={allowance.limit} />
        )}
      </section>
    </div>
  );
}
