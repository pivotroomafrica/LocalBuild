import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { updateFollowupAction } from "@/lib/admin/weekly";
import { CATEGORY_LABEL, PLAN_LABEL } from "@/lib/interests/constants";
import { ManualMatchForm } from "@/components/admin/ManualMatchForm";
import "../weekly/weekly.css";

export const metadata = { title: "Unmet interests" };

const TABS = [
  { key: "", label: "To do" },
  { key: "matched", label: "Matched" },
  { key: "closed", label: "Closed" },
];
const STATUS = [
  { value: "open", label: "New — not started" },
  { value: "searching", label: "Searching outside the app" },
  { value: "closed", label: "Closed — can't find" },
];
const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Addis_Ababa" });

/** Admin: interests with no match in Pivotroom. The team looks for
 * companies outside the app, invites them, then adds them as a match. */
export default async function AdminUnmetPage({ searchParams }: PageProps<"/admin/unmet">) {
  const { tab, added } = await searchParams;
  const current = tab === "matched" || tab === "closed" ? tab : "";
  const supabase = await createClient();
  const [{ data }, { data: orgs }] = await Promise.all([
    supabase.rpc("admin_unmet_interests", current ? { p_status: current } : {}),
    supabase.from("organizations").select("id, name").eq("verification_status", "verified").is("suspended_at", null).order("name"),
  ]);
  const rows = data ?? [];

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="ws-h1">Unmet interests</h1>
        <p className="muted" style={{ margin: 0 }}>
          Interests with no match in Pivotroom after weekly matching, and interests that have{" "}
          <strong>run out</strong> — the employee has already seen every company that fits. We never force a weak
          match: the employee is told we&apos;re looking outside the app. Find companies, invite them to join, then add
          them here as a match once they are verified.
        </p>
      </div>
      {added ? (
        <p className="notice ok" role="status">
          Match added. The employee can see it now in Opportunities, and the interest moved to Matched.
        </p>
      ) : null}
      <nav className="opp-tabs" aria-label="Unmet interest views">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key ? `/admin/unmet?tab=${t.key}` : "/admin/unmet"} aria-current={current === t.key ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>

      {!rows.length ? (
        <section className="panel">
          <p className="muted" style={{ margin: 0 }}>
            {current ? "Nothing here." : "No unmet interests right now."}
          </p>
        </section>
      ) : null}

      {rows.map((row) => (
        <section key={row.interest_id} className="panel stack" style={{ gap: 12 }}>
          <div className="wk-head">
            <div>
              <h2 className="ws-h2" style={{ margin: 0 }}>
                {row.title}
              </h2>
              <p className="muted" style={{ margin: "4px 0 0" }}>
                {row.org_name} · {PLAN_LABEL[row.org_plan] ?? row.org_plan}
                {row.owner_name ? ` · ${row.owner_name}` : ""} ·{" "}
                {row.kind === "ran_out"
                  ? `ran out after ${row.shown_count} ${row.shown_count === 1 ? "match" : "matches"} on ${fmt.format(new Date(row.first_unmet_at))}`
                  : `no match since ${fmt.format(new Date(row.first_unmet_at))}`}
                {row.interest_status !== "active" ? ` · interest ${row.interest_status}` : ""}
              </p>
            </div>
            <span className={`wk-status wk-${row.status === "open" ? "prepared" : row.status === "searching" ? "running" : "released"}`}>
              {row.kind === "ran_out" ? "ran out · " : ""}
              {row.status}
            </span>
          </div>
          <p style={{ margin: 0 }}>&ldquo;{row.raw_text}&rdquo;</p>
          <dl className="opp-facts">
            <dt>Looking for</dt>
            <dd>{CATEGORY_LABEL[row.category] ?? row.category}</dd>
            {row.needs.length ? (
              <>
                <dt>Needs</dt>
                <dd>{row.needs.join(", ")}</dd>
              </>
            ) : null}
            {row.company_types.length ? (
              <>
                <dt>Company type</dt>
                <dd>{row.company_types.join(", ")}</dd>
              </>
            ) : null}
            <dt>Where</dt>
            <dd>{row.regions.length ? row.regions.join(", ") : "Anywhere"}</dd>
            {row.industries.length ? (
              <>
                <dt>Industry</dt>
                <dd>{row.industries.join(", ")}</dd>
              </>
            ) : null}
            {row.timeframe ? (
              <>
                <dt>Timeframe</dt>
                <dd>{row.timeframe}</dd>
              </>
            ) : null}
            {row.commercial_terms ? (
              <>
                <dt>Terms</dt>
                <dd>{row.commercial_terms}</dd>
              </>
            ) : null}
            {row.qualifications ? (
              <>
                <dt>Qualifications</dt>
                <dd>{row.qualifications}</dd>
              </>
            ) : null}
          </dl>
          {row.status !== "matched" ? (
            <div className="unmet-grid">
              <form action={updateFollowupAction} className="stack" style={{ gap: 8 }}>
                <input type="hidden" name="interest" value={row.interest_id} />
                <select name="status" className="input" defaultValue={row.status} aria-label="Follow-up status">
                  {STATUS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <textarea
                  name="note"
                  className="input"
                  rows={2}
                  maxLength={2000}
                  defaultValue={row.admin_note ?? ""}
                  placeholder="Team notes (not shown to the company)"
                />
                <div>
                  <button type="submit" className="btn btn-line md">
                    Save
                  </button>
                </div>
              </form>
              <ManualMatchForm interestId={row.interest_id} companies={(orgs ?? []).filter((o) => o.name !== row.org_name)} />
            </div>
          ) : row.admin_note ? (
            <p className="muted" style={{ margin: 0 }}>
              Note: {row.admin_note}
            </p>
          ) : null}
        </section>
      ))}
    </div>
  );
}
