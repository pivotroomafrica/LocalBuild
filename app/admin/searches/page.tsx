import { createClient } from "@/lib/supabase/server";
import { closeFollowupAction } from "@/lib/search/actions";
import { PLAN_LABEL } from "@/lib/interests/constants";
import "../weekly/weekly.css";

export const metadata = { title: "Search requests" };

const fmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Addis_Ababa",
});

/** Admin: paid companies asked us to look outside the app after a search
 * found nothing that fits (087). Close each with a note the person sees. */
export default async function AdminSearchRequestsPage() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_search_followups");
  const rows = data ?? [];

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="ws-h1">Search requests</h1>
        <p className="muted" style={{ margin: 0 }}>
          After a search, paid companies can ask us to look for suitable companies outside the app. Find them, invite them
          to join and get verified, then close the request with a short note — the person sees it on their search.
        </p>
      </div>
      {!rows.length ? (
        <section className="panel">
          <p className="muted" style={{ margin: 0 }}>No open requests right now.</p>
        </section>
      ) : null}
      {rows.map((row) => (
        <section key={row.id} className="panel stack" style={{ gap: 10 }}>
          <div>
            <h2 className="ws-h2" style={{ margin: 0 }}>
              &ldquo;{row.query}&rdquo;
            </h2>
            <p className="muted" style={{ margin: "4px 0 0" }}>
              {row.org_name} · {PLAN_LABEL[row.org_plan] ?? row.org_plan} · {row.user_name} · asked{" "}
              {fmt.format(new Date(row.followup_at))}
            </p>
          </div>
          {row.summary ? <p style={{ margin: 0 }}>{row.summary}</p> : null}
          <form action={closeFollowupAction} className="stack" style={{ gap: 8 }}>
            <input type="hidden" name="search" value={row.id} />
            <label className="field">
              <span>Note for the company</span>
              <textarea
                name="note"
                className="input"
                rows={2}
                required
                minLength={5}
                maxLength={1000}
                placeholder="e.g. We invited two distributors in Adama; you'll see them in search once they're verified."
              />
            </label>
            <div>
              <button type="submit" className="btn btn-ink sm">
                Close request
              </button>
            </div>
          </form>
        </section>
      ))}
    </div>
  );
}
