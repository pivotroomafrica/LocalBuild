import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOrg } from "@/lib/org/context";
import { getAllowance } from "@/lib/interests/data";
import { InterestComposer } from "@/components/app/InterestComposer";

export const metadata = { title: "New interest — Pivotroom" };

export default async function NewInterestPage() {
  const { current } = await requireOrg();
  const allowance = await getAllowance(current.id);
  if (allowance.limit === 0) redirect("/app/interests");

  return (
    <div className="app-page">
      <p className="int-back">
        <Link href="/app/interests">← Interests</Link>
      </p>
      <h1 className="app-h1">New interest</h1>
      <p className="app-sub">Write it in your own words. We&apos;ll turn it into a short brief for you to check.</p>
      <section className="app-card">
        <InterestComposer orgId={current.id} allowanceLeft={allowance.left} monthlyLimit={allowance.limit} />
      </section>
    </div>
  );
}
