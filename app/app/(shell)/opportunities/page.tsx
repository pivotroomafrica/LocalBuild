import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";
import { addOpportunityNoteAction } from "@/lib/interests/actions";
import { getAllowance, getTrial } from "@/lib/interests/data";
import { LockedMatches, TrialBanner } from "@/components/app/TrialBanner";
import { NOTED_TEXT, ranOutText } from "@/lib/interests/constants";
import { OpportunityStatus } from "@/components/app/OpportunityStatus";
import type { Database } from "@/types/database";

export const metadata = { title: "Opportunities — Pivotroom" };

type Opportunity = Database["public"]["Functions"]["my_opportunities"]["Returns"][number];
type Note = { id: string; opportunity_id: string; author_id: string | null; body: string; created_at: string };

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
/** Shown in the last 7 days (a request-time value, outside render rules). */
function isThisWeek(visibleFrom: string): boolean {
  return Date.now() - new Date(visibleFrom).getTime() < WEEK_MS;
}
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Addis_Ababa" });

export default async function OpportunitiesPage({ searchParams }: PageProps<"/app/opportunities">) {
  const { current, userId } = await requireOrg();
  const { interest: interestFilter, view, trial: trialFlag } = await searchParams;
  const allowance = await getAllowance(current.id);
  const trial = allowance.limit === 0 ? await getTrial(current.id) : null;
  const onTrial = trial !== null && ["waiting", "active", "ended"].includes(trial.state);
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_opportunities", { p_org: current.id });
  let all: Opportunity[] = data ?? [];
  if (typeof interestFilter === "string") all = all.filter((o) => o.interest_id === interestFilter);

  const ids = all.map((o) => o.id);
  const [{ data: notesData }, { data: team }, { data: followups }, { data: notedInterests }, { data: threads }] = await Promise.all([
    ids.length
      ? supabase
          .from("opportunity_notes")
          .select("id, opportunity_id, author_id, body, created_at")
          .in("opportunity_id", ids)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] as Note[] }),
    supabase.rpc("org_team", { p_org: current.id }),
    supabase.rpc("my_interest_followups", { p_org: current.id }),
    supabase
      .from("interests")
      .select("id, title, owner_user_id, status, trial, remaining_count")
      .eq("org_id", current.id)
      .neq("status", "archived"),
    supabase.rpc("my_outreach_threads", { p_org: current.id }),
  ]);
  const threadFor = new Map(
    (threads ?? [])
      .filter((t) => t.opportunity_id && ["pending", "accepted"].includes(t.status))
      .map((t) => [t.opportunity_id!, t.id]),
  );
  const titles = new Map((notedInterests ?? []).map((i) => [i.id, i.title]));
  const trialTitle = onTrial ? (notedInterests ?? [])[0]?.title : undefined;
  const noted = (followups ?? [])
    .filter(
      (f) =>
        f.kind === "no_match" &&
        titles.has(f.interest_id) &&
        (typeof interestFilter !== "string" || f.interest_id === interestFilter),
    )
    .map((f) => ({ id: f.interest_id, title: titles.get(f.interest_id)! }));
  const names = new Map((team ?? []).map((m) => [m.user_id, m.full_name ?? "A colleague"]));
  const notes = new Map<string, Note[]>();
  for (const note of notesData ?? []) notes.set(note.opportunity_id, [...(notes.get(note.opportunity_id) ?? []), note]);

  const tab = view === "pipeline" || view === "all" ? view : "week";
  const thisWeek = all.filter((o) => isThisWeek(o.visible_from) && o.status !== "dismissed");
  const pipeline = all.filter((o) => !["new", "dismissed"].includes(o.status));
  const shown = tab === "week" ? thisWeek : tab === "pipeline" ? pipeline : all;

  // Interests that have seen every company that fits (and had matches).
  const shownCount = new Map<string, number>();
  for (const o of all) shownCount.set(o.interest_id, (shownCount.get(o.interest_id) ?? 0) + 1);
  const ranOut = new Map(
    (notedInterests ?? [])
      .filter((i) => !i.trial && i.status === "active" && i.remaining_count === 0 && (shownCount.get(i.id) ?? 0) > 0)
      .map((i) => [i.id, i]),
  );
  const weekIds = new Set(thisWeek.map((o) => o.interest_id));
  const updatedThisWeek = new Set(thisWeek.filter((o) => o.resurfaced).map((o) => o.id));
  // Ran-out interests with nothing new this week get their own card.
  const ranOutQuiet = tab === "week" ? [...ranOut.values()].filter((i) => !weekIds.has(i.id)) : [];

  const groups = new Map<string, { title: string; items: Opportunity[] }>();
  for (const o of shown) {
    const group = groups.get(o.interest_id) ?? { title: o.interest_title, items: [] };
    group.items.push(o);
    groups.set(o.interest_id, group);
  }

  const base = typeof interestFilter === "string" ? `?interest=${interestFilter}&` : "?";

  return (
    <div className="app-page">
      <h1 className="app-h1">Opportunities</h1>
      <p className="app-sub">
        Verified companies that match your interests. New ones arrive every Monday at 8:00.
        {typeof interestFilter === "string" ? (
          <>
            {" "}
            <Link href="/app/opportunities">Show all interests</Link>
          </>
        ) : null}
      </p>

      {trialFlag === "started" || trialFlag === "rewritten" ? (
        <p className="notice ok" role="status">
          {trial?.visibleCount
            ? trialFlag === "started"
              ? `Your free trial has started. Here ${trial.visibleCount === 1 ? "is the company" : `are ${trial.visibleCount} companies`} that fit — more arrive Monday at 8:00.`
              : "Saved. Any new companies that fit are below."
            : "Saved. No company fits well enough yet — we look again every week and tell you on Monday."}
        </p>
      ) : null}
      {trial && onTrial ? <TrialBanner trial={trial} interestTitle={trialTitle} /> : null}
      {trial && onTrial && tab !== "pipeline" ? (
        <LockedMatches count={trial.lockedCount} interestTitle={trialTitle} />
      ) : null}

      <nav className="opp-tabs" aria-label="Opportunity views">
        <Link href={`/app/opportunities${base}view=week`} aria-current={tab === "week" ? "page" : undefined}>
          This week ({thisWeek.length})
        </Link>
        <Link href={`/app/opportunities${base}view=pipeline`} aria-current={tab === "pipeline" ? "page" : undefined}>
          Pipeline ({pipeline.length})
        </Link>
        <Link href={`/app/opportunities${base}view=all`} aria-current={tab === "all" ? "page" : undefined}>
          History ({all.length})
        </Link>
      </nav>

      {noted.length && tab !== "pipeline" ? (
        <section className="app-card opp-noted" role="status">
          {noted.map((n) => (
            <p key={n.id}>
              <strong>{n.title}</strong>
              <br />
              {NOTED_TEXT}
            </p>
          ))}
        </section>
      ) : null}

      {ranOutQuiet.map((i) => (
        <section key={i.id} className="app-card ranout" role="status">
          <p className="trial-kicker">No new companies this week</p>
          <p style={{ margin: 0 }}>
            <strong>{i.title}</strong>
            <br />
            {ranOutText(shownCount.get(i.id) ?? 0)}{" "}
            {i.owner_user_id === userId ? <Link href={`/app/interests/${i.id}`}>See ways to find more →</Link> : null}
          </p>
        </section>
      ))}

      {!shown.length && !(noted.length && tab !== "pipeline") && !ranOutQuiet.length ? (
        <section className="app-card">
          {allowance.limit === 0 && !onTrial ? (
            <p className="muted" style={{ margin: 0 }}>
              Weekly opportunities are part of the Starter, Growth and Scale plans.
            </p>
          ) : tab === "week" ? (
            <p className="muted" style={{ margin: 0 }}>
              No new opportunities this week. We only show strong matches, and we keep looking as new verified
              companies join. <Link href="/app/interests">Check your interests</Link> — clearer products and regions
              give better matches.
            </p>
          ) : tab === "pipeline" ? (
            <p className="muted" style={{ margin: 0 }}>
              Nothing in your pipeline yet. Change an opportunity&apos;s status (Saved, Contacted…) to track it here.
            </p>
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              No opportunities yet.
            </p>
          )}
        </section>
      ) : null}

      {[...groups.entries()].map(([interestId, group]) => (
        <section key={interestId} className="opp-group">
          <h2 className="opp-group-title">
            For <Link href={`/app/opportunities?interest=${interestId}`}>{group.title}</Link>
          </h2>
          {tab === "week" && ranOut.has(interestId) ? (
            <p className="muted opp-group-note">
              That&apos;s everyone who fits for now.{" "}
              {ranOut.get(interestId)?.owner_user_id === userId ? (
                <Link href={`/app/interests/${interestId}`}>See ways to find more →</Link>
              ) : (
                "We'll show you new companies as they join."
              )}
            </p>
          ) : null}
          {group.items.map((o) => (
            <article key={o.id} className={`app-card opp-card${o.status === "dismissed" ? " is-dismissed" : ""}`}>
              <div className="opp-card-head">
                <div>
                  <h3>
                    {o.company_name}
                    {o.company_verified ? <span className="opp-verified"> ✓ Verified</span> : null}
                  </h3>
                  <p className="muted">
                    {[o.company_type, o.company_industry, o.company_city].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="opp-badges">
                  {updatedThisWeek.has(o.id) ? <span className="app-badge opp-new">Updated</span> : null}
                  {o.status === "new" && !updatedThisWeek.has(o.id) ? <span className="app-badge opp-new">New</span> : null}
                  {o.mutual ? <span className="app-badge opp-mutual">Mutual fit</span> : null}
                </div>
              </div>
              {o.update_note ? <p className="opp-updated">{o.update_note}</p> : null}
              {o.reason ? <p className="opp-reason">{o.reason}</p> : null}
              {o.company_description ? <p className="opp-desc">{o.company_description}</p> : null}
              <dl className="opp-facts">
                {o.company_offers.length ? (
                  <>
                    <dt>Offers</dt>
                    <dd>{o.company_offers.slice(0, 6).join(", ")}</dd>
                  </>
                ) : null}
                {o.company_regions.length ? (
                  <>
                    <dt>Serves</dt>
                    <dd>{o.company_regions.join(", ")}</dd>
                  </>
                ) : null}
              </dl>
              <div className="opp-actions">
                {threadFor.get(o.id) ? (
                  <Link href={`/app/messages/${threadFor.get(o.id)}`} className="btn btn-line md">
                    Open conversation
                  </Link>
                ) : o.status !== "dismissed" ? (
                  <Link href={`/app/opportunities/${o.id}/reach-out`} className="btn btn-ink md">
                    Reach out
                  </Link>
                ) : null}
                <OpportunityStatus id={o.id} status={o.status} />
                <span className="muted opp-date">
                  {o.resurfaced ? "Updated" : "Shown"} {dateFmt.format(new Date(o.visible_from))}
                </span>
              </div>
              <details className="opp-notes">
                <summary>Notes ({notes.get(o.id)?.length ?? 0})</summary>
                {(notes.get(o.id) ?? []).map((note) => (
                  <p key={note.id} className="opp-note">
                    <strong>{note.author_id === userId ? "You" : (names.get(note.author_id ?? "") ?? "A colleague")}</strong>{" "}
                    <span className="muted">{dateFmt.format(new Date(note.created_at))}</span>
                    <br />
                    {note.body}
                  </p>
                ))}
                <form action={addOpportunityNoteAction} className="opp-note-form">
                  <input type="hidden" name="id" value={o.id} />
                  <input name="body" className="input" maxLength={2000} placeholder="Add a note (who you spoke to, next step…)" required />
                  <button type="submit" className="btn btn-line md">
                    Add
                  </button>
                </form>
              </details>
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}
