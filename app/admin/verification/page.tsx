import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdminPage } from "@/lib/admin/data";
import { reviewVerificationAction } from "@/lib/org/verification";
import { licenceLink } from "@/lib/org/licence";
import { MATCHABLE_AT, profileCompleteness } from "@/lib/interests/completeness";
import "../weekly/weekly.css";

export const metadata = { title: "Verification" };

const fmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Addis_Ababa",
});

/** Admin: companies that sent their TIN and business licence (085). The
 * licence opens through a 30-minute private link. */
export default async function AdminVerificationPage() {
  const supabase = await createClient();
  await requireAdminPage(supabase); // the licence links use the service role
  const columns =
    "id, name, tin, industry, company_type, city, description, offers, products_services, regions_served, licence_path, verification_status, verification_requested_at, verification_note, verified_at";
  const [{ data: pending }, { data: recent }] = await Promise.all([
    supabase.from("organizations").select(columns).eq("verification_status", "pending").order("verification_requested_at", { ascending: true }),
    supabase
      .from("organizations")
      .select("id, name, verification_status, verification_note, verified_at, verification_requested_at")
      .in("verification_status", ["verified", "rejected"])
      .not("verification_requested_at", "is", null)
      .order("verification_requested_at", { ascending: false })
      .limit(10),
  ]);
  const links = await Promise.all((pending ?? []).map((org) => licenceLink(org.licence_path)));

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="ws-h1">Verification</h1>
        <p className="muted" style={{ margin: 0 }}>
          Check that the licence is readable, current, and matches the company name and TIN. Approve to show the
          ✓ Verified mark; verified companies with a {MATCHABLE_AT}% complete profile appear in weekly opportunities.
          Declining needs a reason the company will see. <Link href="/admin/companies">All companies</Link>
        </p>
      </div>

      {pending?.length ? (
        pending.map((org, index) => {
          const { score, missing } = profileCompleteness(org);
          return (
            <section key={org.id} className="panel stack" style={{ gap: 10 }}>
              <div className="wk-head">
                <h2 className="ws-h2" style={{ margin: 0 }}>
                  {org.name}
                </h2>
                <span className="wk-status wk-prepared">To check</span>
              </div>
              <dl className="opp-facts">
                <div>
                  <dt>TIN</dt>
                  <dd>{org.tin ?? "—"}</dd>
                </div>
                <div>
                  <dt>Sent</dt>
                  <dd>{org.verification_requested_at ? fmt.format(new Date(org.verification_requested_at)) : "—"}</dd>
                </div>
                <div>
                  <dt>Business</dt>
                  <dd>{[org.company_type, org.industry, org.city].filter(Boolean).join(" · ") || "—"}</dd>
                </div>
                <div>
                  <dt>Profile</dt>
                  <dd>
                    {score}% complete{missing.length ? ` (missing: ${missing.join(", ")})` : ""}
                  </dd>
                </div>
              </dl>
              <p style={{ margin: 0 }}>
                {links[index] ? (
                  <a href={links[index]!} target="_blank" rel="noopener noreferrer">
                    Open the business licence
                  </a>
                ) : (
                  <span className="muted">The licence can&apos;t be opened (the server&apos;s storage key may be missing).</span>
                )}
              </p>
              <div className="vf-actions">
                <form action={reviewVerificationAction}>
                  <input type="hidden" name="org" value={org.id} />
                  <button type="submit" name="decision" value="approve" className="btn btn-ink md">
                    Approve
                  </button>
                </form>
                <form action={reviewVerificationAction} className="vf-decline">
                  <input type="hidden" name="org" value={org.id} />
                  <input
                    name="note"
                    className="input"
                    required
                    minLength={5}
                    maxLength={500}
                    placeholder="Why not? e.g. the licence photo is blurry"
                    aria-label="Reason for declining"
                  />
                  <button type="submit" name="decision" value="decline" className="btn md">
                    Decline
                  </button>
                </form>
              </div>
            </section>
          );
        })
      ) : (
        <section className="panel">
          <p className="muted" style={{ margin: 0 }}>Nothing to check right now.</p>
        </section>
      )}

      {recent?.length ? (
        <section className="panel stack" style={{ gap: 12 }}>
          <h2 className="ws-h2">Recently checked</h2>
          <div className="wk-sample wk-stack">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Result</th>
                  <th>Sent</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((org) => (
                  <tr key={org.id}>
                    <td data-label="Company">{org.name}</td>
                    <td data-label="Result">
                      {org.verification_status === "verified" ? "✓ Verified" : `Declined — ${org.verification_note ?? ""}`}
                    </td>
                    <td data-label="Sent">
                      {org.verification_requested_at ? fmt.format(new Date(org.verification_requested_at)) : "—"}
                    </td>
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
