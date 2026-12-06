import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "My experts" };

const STATUS: Record<string, { label: string; tone: string }> = {
  draft: { label: "Profile not finished", tone: "warn" },
  submitted: { label: "Sent for review", tone: "info" },
  changes_requested: { label: "Changes requested", tone: "warn" },
  approved: { label: "Approved", tone: "good" },
  rejected: { label: "Not accepted", tone: "muted" },
};

/** An account manager's experts and where each one is. */
export default async function ManagerHomePage() {
  const supabase = await createClient();
  const { data: experts } = await supabase.rpc("manager_experts");
  const rows = experts ?? [];

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="mgr-head">
        <div className="stack" style={{ gap: 6 }}>
          <h1 className="ws-h1">My experts</h1>
          <p className="muted" style={{ margin: 0 }}>
            Experts you enrolled. They meet clients in person; our team arranges every meeting.
          </p>
        </div>
        <Link href="/manager/add" className="btn btn-ink lg">
          <span className="ms" aria-hidden="true">
            person_add
          </span>
          Add expert
        </Link>
      </div>

      {rows.length === 0 ? (
        <section className="panel stack" style={{ gap: 8, textAlign: "center", padding: "40px 24px" }}>
          <span className="ms" aria-hidden="true" style={{ fontSize: 40, color: "var(--pr-slate)" }}>
            groups
          </span>
          <h2 className="ws-h2">No experts yet</h2>
          <p className="muted" style={{ margin: 0 }}>
            Sit with the expert, have their phone nearby, and tap Add expert.
          </p>
        </section>
      ) : (
        <ul className="mgr-list">
          {rows.map((row) => {
            const status = row.is_published
              ? { label: "Live on Pivotroom", tone: "good" }
              : (STATUS[row.application_status] ?? STATUS.draft);
            const canContinue = row.application_status === "draft" || row.application_status === "changes_requested";
            return (
              <li key={row.expert_user_id} className="panel mgr-row">
                <div className="stack" style={{ gap: 4, minWidth: 0 }}>
                  <strong className="mgr-name">{row.full_name}</strong>
                  <span className="muted num">{row.phone ?? "—"}</span>
                </div>
                <span className={`mgr-pill ${status.tone}`}>{status.label}</span>
                {canContinue && row.phone ? (
                  <Link href={`/manager/add?phone=${encodeURIComponent(row.phone)}`} className="btn btn-line md">
                    Continue profile
                  </Link>
                ) : (
                  <span />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
