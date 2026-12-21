import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { setLaunchDateAction } from "@/lib/admin/weekly";
import { PrepareButton, ReleaseControls, RunProgress, StartControls } from "@/components/admin/WeeklyControls";
import "./weekly.css";

export const metadata = { title: "Weekly matching" };

type Preview = {
  active_interests?: number;
  by_plan?: Record<string, number>;
  new_or_edited_interests?: number;
  matchable_companies?: number;
  new_or_updated_companies?: number;
  pairs_to_score?: number;
  expected_explanation_calls?: number;
  est_cost_etb_low?: number;
  est_cost_etb_high?: number;
  last_run_cost_etb?: number | null;
  month_cost_etb?: number;
  stale_interests_to_pause?: number;
};

const STATUS: Record<string, string> = {
  prepared: "Ready to start",
  running: "Matching…",
  done: "Finished — check and release",
  released: "Released",
  skipped: "Skipped",
};

const fmtDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const fmtTime = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Addis_Ababa",
});
const fmtDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Addis_Ababa" });
const fmtIso = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Africa/Addis_Ababa" });
const n = (value: number | null | undefined) => (value ?? 0).toLocaleString("en-US");

/** Admin: this week's interest matching. Saturday 20:00 the run is prepared
 * (pg_cron or "Prepare"); nothing runs until an admin clicks Start. */
export default async function AdminWeeklyPage() {
  const supabase = await createClient();
  const { data: runs } = await supabase
    .from("weekly_runs")
    .select("*")
    .order("week_start", { ascending: false })
    .limit(10);
  const latest = runs?.[0] ?? null;
  const open = latest && ["prepared", "running", "done"].includes(latest.status) ? latest : null;
  const { data: livePreview } = open?.status === "prepared" || !open ? await supabase.rpc("weekly_preview", { p_paid_only: true }) : { data: null };
  const preview = (open?.status === "prepared" ? livePreview : (open?.preview ?? livePreview)) as Preview | null;
  const { data: sample } = open?.status === "done" ? await supabase.rpc("weekly_qa_sample", { p_run: open.id, p_n: 20 }) : { data: null };
  const { data: settings } = await supabase.from("platform_settings").select("launched_at").maybeSingle();
  const launchedAt = settings?.launched_at ? new Date(settings.launched_at) : null;
  const capFrom = launchedAt ? new Date(launchedAt) : null;
  if (capFrom) capFrom.setMonth(capFrom.getMonth() + 6);
  const launchDay = launchedAt ? fmtIso.format(launchedAt) : "";
  const aiOn = Boolean(process.env.OPENAI_API_KEY?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY);

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="ws-h1">Weekly matching</h1>
        <p className="muted" style={{ margin: 0 }}>
          Every Saturday at 20:00 (Addis) this week&apos;s run is prepared. Matching only starts when you click{" "}
          <strong>Start matching</strong>. Check a sample on Sunday, then release: companies see results Monday at 8:00.
          If nobody starts it by Sunday 18:00, it starts by itself (paid plans, template reasons, no AI), and a
          finished run nobody released is released Monday 07:55. <Link href="/admin/companies">Company plans &amp; verification</Link>
        </p>
      </div>

      <section className="panel stack" style={{ gap: 14 }}>
        <div className="wk-head">
          <h2 className="ws-h2">
            {open ? `Week of ${fmtDate.format(new Date(open.week_start))}` : "This week"}
          </h2>
          {open ? (
            <span className={`wk-status wk-${open.status}`}>
              {STATUS[open.status]}
              {open.auto_started ? " · started automatically" : ""}
            </span>
          ) : null}
        </div>

        {preview ? (
          <div className="wk-grid">
            <Stat label="Active interests" value={n(preview.active_interests)} sub={planLine(preview.by_plan)} />
            <Stat label="New or edited interests" value={n(preview.new_or_edited_interests)} />
            <Stat label="Matchable companies" value={n(preview.matchable_companies)} sub={`${n(preview.new_or_updated_companies)} new or updated`} />
            <Stat label="Pairs to score" value={n(preview.pairs_to_score)} sub="Database only — no AI cost" />
            <Stat
              label="AI explanations (optional)"
              value={`~${n(preview.expected_explanation_calls)}`}
              sub={`Est. ${preview.est_cost_etb_low ?? 0}–${preview.est_cost_etb_high ?? 0} ETB`}
            />
            <Stat
              label="Last run · this month"
              value={`${preview.last_run_cost_etb ?? 0} ETB`}
              sub={`${preview.month_cost_etb ?? 0} ETB this month`}
            />
          </div>
        ) : null}
        {preview?.stale_interests_to_pause ? (
          <p className="muted" style={{ margin: 0 }}>
            {preview.stale_interests_to_pause} interests had no activity for 90 days and will be paused.
          </p>
        ) : null}

        {!open ? (
          <PrepareButton />
        ) : open.status === "prepared" ? (
          <>
            <p className="muted" style={{ margin: 0 }}>
              Prepared {fmtTime.format(new Date(open.prepared_at))}. Numbers above are live. If nobody starts it, it
              starts by itself on Sunday at 18:00 with paid plans only.
            </p>
            <StartControls runId={open.id} />
          </>
        ) : open.status === "running" ? (
          <RunProgress runId={open.id} done={open.interests_done} total={open.interests_total} />
        ) : (
          <>
            <p style={{ margin: 0 }}>
              Matched {n(open.interests_done)} interests against companies ({n(open.pairs_scored)} pairs) and found{" "}
              <strong>{n(open.opportunities_created)} new opportunities</strong>. AI explanations: {n(open.explanations)} ·
              cost {open.cost_etb} ETB.
            </p>
            {open.unmet_interests ? (
              <p style={{ margin: 0 }}>
                {n(open.unmet_interests)} {open.unmet_interests === 1 ? "interest has" : "interests have"} no match in
                Pivotroom yet — added to <Link href="/admin/unmet">Unmet interests</Link>. After release, those employees
                are told we&apos;re looking outside the app.
              </p>
            ) : null}
            {open.ran_out_interests ? (
              <p style={{ margin: 0 }}>
                {n(open.ran_out_interests)} {open.ran_out_interests === 1 ? "interest has" : "interests have"} now seen
                every company that fits — also in <Link href="/admin/unmet">Unmet interests</Link> (marked &ldquo;Ran
                out&rdquo;). Recruiting companies like these gives them new matches.
              </p>
            ) : null}
            {open.resurfaced ? (
              <p style={{ margin: 0 }}>
                {n(open.resurfaced)} {open.resurfaced === 1 ? "company was" : "companies were"} shown again because they
                added a region or product an interest asks for.
              </p>
            ) : null}
            {sample?.length ? (
              <div className="wk-sample wk-stack">
                <h3>Check a sample ({sample.length})</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Interest</th>
                      <th>Matched company</th>
                      <th>Score</th>
                      <th>Reason shown</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sample.map((row) => (
                      <tr key={row.opportunity_id}>
                        <td data-label="Interest">
                          {row.interest_title}
                          <br />
                          <span className="muted">{row.interest_org}</span>
                        </td>
                        <td data-label="Matched company">{row.company_name}</td>
                        <td data-label="Score">{Number(row.score).toFixed(2)}</td>
                        <td data-label="Reason shown">{row.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted" style={{ margin: 0 }}>
                No new opportunities this week. Releasing still closes the week.
              </p>
            )}
            <ReleaseControls runId={open.id} canExplain={aiOn && open.opportunities_created > 0} />
          </>
        )}
      </section>

      <section className="panel stack" style={{ gap: 10 }}>
        <h2 className="ws-h2">Free companies in results</h2>
        <p className="muted" style={{ margin: 0 }}>
          A free company appears in other companies&apos; results at most 3 times a month, starting 6 months after
          launch. {capFrom ? `The limit starts on ${fmtDay.format(capFrom)}.` : "No launch date yet, so there is no limit."}{" "}
          The launch date is set when the waitlist is switched off; correct it here if needed.
        </p>
        <form action={setLaunchDateAction} className="wk-launch">
          <label>
            Launch date{" "}
            <input type="date" name="launch" defaultValue={launchDay} />
          </label>
          <button type="submit" className="btn btn-line md">
            Save
          </button>
        </form>
      </section>

      {runs?.length ? (
        <section className="panel stack" style={{ gap: 12 }}>
          <h2 className="ws-h2">Recent weeks</h2>
          <div className="wk-sample wk-stack">
            <table>
              <thead>
                <tr>
                  <th>Week</th>
                  <th>Status</th>
                  <th>Interests</th>
                  <th>Opportunities</th>
                  <th>Cost</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr key={run.id}>
                    <td data-label="Week">{fmtDate.format(new Date(run.week_start))}</td>
                    <td data-label="Status">
                      {STATUS[run.status]}
                      {run.auto_started || run.auto_released ? (
                        <span className="muted">
                          {" "}
                          ({[run.auto_started && "started", run.auto_released && "released"].filter(Boolean).join(" and ")}{" "}
                          automatically)
                        </span>
                      ) : null}
                      {run.skip_reason ? <span className="muted"> — {run.skip_reason}</span> : null}
                    </td>
                    <td data-label="Interests">{n(run.interests_done)}</td>
                    <td data-label="Opportunities">{n(run.opportunities_created)}</td>
                    <td data-label="Cost">{run.cost_etb} ETB</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function planLine(byPlan?: Record<string, number>) {
  if (!byPlan) return undefined;
  const parts = Object.entries(byPlan).map(([plan, count]) => `${count} ${plan}`);
  return parts.length ? parts.join(" · ") : undefined;
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="wk-stat">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
      {sub ? <span className="muted wk-sub">{sub}</span> : null}
    </div>
  );
}
