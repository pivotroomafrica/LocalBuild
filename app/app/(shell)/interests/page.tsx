import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";
import { setInterestStatusAction } from "@/lib/interests/actions";
import { CATEGORY_LABEL, NOTED_TEXT, PLAN_LABEL, VISIBILITY_OPTIONS } from "@/lib/interests/constants";
import { INTEREST_COLUMNS, canStartTrial, getAllowance, getTrial, type InterestRow } from "@/lib/interests/data";
import { TRIAL } from "@/lib/interests/trial";
import { TrialBanner } from "@/components/app/TrialBanner";
import { RanOutLine } from "@/components/app/RanOut";

export const metadata = { title: "Interests — Pivotroom" };

const STATUS_LABEL: Record<string, string> = { active: "Active", paused: "Paused", draft: "Draft" };

export default async function InterestsPage({ searchParams }: PageProps<"/app/interests">) {
  const { current, userId } = await requireOrg();
  const { saved } = await searchParams;
  const allowance = await getAllowance(current.id);
  const trial = allowance.limit === 0 ? await getTrial(current.id) : null;
  const onTrial = trial !== null && ["waiting", "active", "ended"].includes(trial.state);

  if (trial && canStartTrial(trial)) {
    const supabase = await createClient();
    const { data: draft } = await supabase
      .from("interests")
      .select("id, owner_user_id, title")
      .eq("org_id", current.id)
      .eq("trial", true)
      .neq("status", "archived")
      .maybeSingle();
    return (
      <div className="app-page">
        <h1 className="app-h1">Interests</h1>
        <p className="app-sub">Tell Pivotroom what your company is looking for. We keep looking every week.</p>
        <section className="app-card trial-offer">
          <p className="trial-kicker">Free trial — no payment needed</p>
          <h2>See who fits your business, starting today</h2>
          <ul>
            <li>
              <span className="ms" aria-hidden="true">edit_note</span>
              <span>Write one thing your company is looking for — distributors, suppliers, buyers, financing.</span>
            </li>
            <li>
              <span className="ms" aria-hidden="true">bolt</span>
              <span>Get up to {TRIAL.firstLook} verified companies that fit straight away, with the reason why.</span>
            </li>
            <li>
              <span className="ms" aria-hidden="true">event_repeat</span>
              <span>Get up to {TRIAL.perMonday} more next Monday at 8:00 — and see how many more we find after that.</span>
            </li>
            <li>
              <span className="ms" aria-hidden="true">workspace_premium</span>
              <span>
                Choose a plan during the trial or within {TRIAL.bonusDays} days after: 13 months for the price of 12.
              </span>
            </li>
          </ul>
          {draft ? (
            draft.owner_user_id === userId ? (
              <Link href={`/app/interests/${draft.id}`} className="btn btn-ink md">
                Continue &ldquo;{draft.title}&rdquo;
              </Link>
            ) : (
              <p className="muted" style={{ margin: 0 }}>
                A colleague has started your company&apos;s free-trial interest (&ldquo;{draft.title}&rdquo;).
              </p>
            )
          ) : (
            <Link href="/app/interests/new" className="btn btn-ink md">
              Start my free trial
            </Link>
          )}
          <p className="muted" style={{ margin: "14px 0 0", fontSize: 14 }}>
            One interest, {TRIAL.days} days from the first match, one rewrite. One free trial per person.
          </p>
        </section>
      </div>
    );
  }

  if (allowance.limit === 0 && !onTrial) {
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
            Interests are part of the Starter (2 a month), Growth (8) and Scale (16) plans. Your company is on the{" "}
            {PLAN_LABEL[allowance.plan] ?? allowance.plan}. Other companies can still find you.
            {trial?.usedElsewhere && trial.state === "available"
              ? " You have already used a free trial with another company."
              : ""}
          </p>
          <Link href="/app/billing" className="btn btn-ink md">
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
  // "No match yet" notes only; interests that ran out show their own line.
  const noted = new Set((followups ?? []).filter((f) => f.kind === "no_match").map((f) => f.interest_id));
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
        {allowance.limit > 0 ? (
          <Link href="/app/interests/new" className="btn btn-ink md">
            New interest
          </Link>
        ) : null}
      </div>
      {trial && onTrial ? (
        <TrialBanner trial={trial} interestTitle={interests.find((i) => i.trial)?.title} />
      ) : (
        <p className="int-allowance">
          <strong>
            {allowance.used} of {allowance.limit}
          </strong>{" "}
          new interests used this month ({PLAN_LABEL[allowance.plan] ?? allowance.plan} plan). Resets on the 1st.
        </p>
      )}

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
        {!noted && !interest.trial && interest.status === "active" && interest.remaining_count === 0 && count > 0 ? (
          <RanOutLine interestId={interest.id} shown={count} own={own} />
        ) : null}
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
