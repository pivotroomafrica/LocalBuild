import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";
import { setInterestStatusAction } from "@/lib/interests/actions";
import { CATEGORY_LABEL, NOTED_TEXT, PLAN_LABEL, VISIBILITY_OPTIONS } from "@/lib/interests/constants";
import { INTEREST_COLUMNS, getAllowance, type InterestRow } from "@/lib/interests/data";

export const metadata = { title: "Interests — Pivotroom" };

const STATUS_LABEL: Record<string, string> = { active: "Active", paused: "Paused", draft: "Draft" };

export default async function InterestsPage({ searchParams }: PageProps<"/app/interests">) {
  const { current, userId } = await requireOrg();
  const { saved } = await searchParams;
  const allowance = await getAllowance(current.id);

  if (allowance.limit === 0) {
    return (
      <div className="app-page">
        <h1 className="app-h1">Interests</h1>
        <p className="app-sub">Tell Pivotroom what your company is looking for. We keep looking every week.</p>
        <section className="app-card">
          <h2>How it works</h2>
          <ol className="int-steps">
            <li>Write what you need in your own words — distributors, suppliers, buyers, financing.</li>
            <li>Pivotroom turns it into a short brief you check and approve.</li>
            <li>Every Monday at 8:00 you get verified companies that match, with the reason why.</li>
          </ol>
          <p className="muted">
            Interests are part of the Starter (2 a month), Growth (5) and Scale (10) plans. Your company is on the{" "}
            {PLAN_LABEL[allowance.plan] ?? allowance.plan}. Other companies can still find you.
          </p>
          <Link href="/#pricing" className="btn btn-ink md">
            Choose a plan to start
          </Link>
        </section>
      </div>
    );
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("interests")
    .select(INTEREST_COLUMNS)
    .eq("org_id", current.id)
    .neq("status", "archived")
    .order("last_activity_at", { ascending: false })
    .returns<InterestRow[]>();
  const interests = data ?? [];
  const ids = interests.map((i) => i.id);
  const [{ data: opps }, { data: followups }] = await Promise.all([
    ids.length
      ? supabase.from("opportunities").select("interest_id").in("interest_id", ids)
      : Promise.resolve({ data: [] as { interest_id: string }[] }),
    supabase.rpc("my_interest_followups", { p_org: current.id }),
  ]);
  const noted = new Set((followups ?? []).map((f) => f.interest_id));
  const counts = new Map<string, number>();
  for (const o of opps ?? []) counts.set(o.interest_id, (counts.get(o.interest_id) ?? 0) + 1);

  const mine = interests.filter((i) => i.owner_user_id === userId);
  const shared = interests.filter((i) => i.owner_user_id !== userId);

  return (
    <div className="app-page">
      <div className="int-head">
        <div>
          <h1 className="app-h1">Interests</h1>
          <p className="app-sub" style={{ marginBottom: 0 }}>
            What your company is looking for. Matching runs every week; new results arrive Monday at 8:00.
          </p>
        </div>
        <Link href="/app/interests/new" className="btn btn-ink md">
          New interest
        </Link>
      </div>
      <p className="int-allowance">
        <strong>
          {allowance.used} of {allowance.limit}
        </strong>{" "}
        new interests used this month ({PLAN_LABEL[allowance.plan] ?? allowance.plan} plan). Resets on the 1st.
      </p>

      {saved === "active" ? (
        <p className="notice ok" role="status">
          Approved. It will be included in the next weekly matching.
        </p>
      ) : saved === "draft" ? (
        <p className="notice ok" role="status">
          Saved as a draft. Approve it when you&apos;re ready.
        </p>
      ) : null}

      {mine.length ? (
        <section className="app-card">
          <h2>Your interests</h2>
          {mine.map((interest) => (
            <InterestItem key={interest.id} interest={interest} count={counts.get(interest.id) ?? 0} noted={noted.has(interest.id)} own />
          ))}
        </section>
      ) : (
        <section className="app-card">
          <h2>No interests yet</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Example: &ldquo;We are looking for distributors in Oromia for our new bottled juice.&rdquo;
          </p>
          <Link href="/app/interests/new" className="btn btn-ink md">
            Write your first interest
          </Link>
        </section>
      )}

      {shared.length ? (
        <section className="app-card">
          <h2>Shared with you by colleagues</h2>
          {shared.map((interest) => (
            <InterestItem key={interest.id} interest={interest} count={counts.get(interest.id) ?? 0} noted={noted.has(interest.id)} own={false} />
          ))}
        </section>
      ) : null}
    </div>
  );
}

function InterestItem({
  interest,
  count,
  noted,
  own,
}: {
  interest: InterestRow;
  count: number;
  noted: boolean;
  own: boolean;
}) {
  const visibility = VISIBILITY_OPTIONS.find((v) => v.value === interest.visibility)?.label ?? interest.visibility;
  const details = [
    CATEGORY_LABEL[interest.category],
    interest.regions.length ? interest.regions.join(", ") : "Anywhere",
    interest.needs.slice(0, 3).join(", "),
  ].filter(Boolean);
  return (
    <div className="int-item">
      <div className="int-item-main">
        <div className="int-item-title">
          {own ? <Link href={`/app/interests/${interest.id}`}>{interest.title}</Link> : <strong>{interest.title}</strong>}
          <span className={`app-badge int-status-${interest.status}`}>{STATUS_LABEL[interest.status] ?? interest.status}</span>
        </div>
        <p className="muted">{details.join(" · ")}</p>
        <p className="int-item-meta">
          {count ? (
            <Link href={`/app/opportunities?interest=${interest.id}`}>
              {count} {count === 1 ? "opportunity" : "opportunities"}
            </Link>
          ) : interest.status === "active" && !noted ? (
            "Matching every week — new results on Mondays"
          ) : (
            ""
          )}
          {own ? `${count || (interest.status === "active" && !noted) ? " · " : ""}Visible to: ${visibility}` : ""}
        </p>
        {noted ? <p className="int-noted">{NOTED_TEXT}</p> : null}
      </div>
      {own ? (
        <div className="int-item-actions">
          {interest.status === "active" ? (
            <StatusButton id={interest.id} status="paused" label="Pause" />
          ) : interest.status === "paused" ? (
            <StatusButton id={interest.id} status="active" label="Reactivate" />
          ) : (
            <Link href={`/app/interests/${interest.id}`} className="app-link-btn">
              Review &amp; approve
            </Link>
          )}
          <StatusButton id={interest.id} status="archived" label="Delete" />
        </div>
      ) : null}
    </div>
  );
}

function StatusButton({ id, status, label }: { id: string; status: string; label: string }) {
  return (
    <form action={setInterestStatusAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button type="submit" className="app-link-btn">
        {label}
      </button>
    </form>
  );
}
