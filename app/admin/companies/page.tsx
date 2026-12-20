import { createClient } from "@/lib/supabase/server";
import { setOrgPlanAction } from "@/lib/admin/weekly";
import { MATCHABLE_AT, profileCompleteness } from "@/lib/interests/completeness";
import { PLAN_LABEL } from "@/lib/interests/constants";
import "../weekly/weekly.css";

export const metadata = { title: "Companies" };

const VERIFICATION = ["unverified", "pending", "verified", "rejected"];

/** Admin: company workspaces — plan (until billing exists) and
 * verification, plus whether each company can appear in matching. */
export default async function AdminCompaniesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("organizations")
    .select(
      "id, name, industry, company_type, city, description, offers, products_services, regions_served, plan, verification_status, suspended_at, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  const orgs = data ?? [];

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="ws-h1">Companies</h1>
        <p className="muted" style={{ margin: 0 }}>
          A company appears in weekly opportunities when it is verified and its profile is at least {MATCHABLE_AT}%
          complete. Interests need a Starter, Growth or Scale plan.
        </p>
      </div>
      <section className="panel">
        {orgs.length ? (
          <div className="wk-sample wk-stack">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Profile</th>
                  <th>Plan · verification</th>
                </tr>
              </thead>
              <tbody>
                {orgs.map((org) => {
                  const { score } = profileCompleteness(org);
                  const matchable = org.verification_status === "verified" && score >= MATCHABLE_AT && !org.suspended_at;
                  return (
                    <tr key={org.id}>
                      <td data-label="Company">
                        <strong>{org.name}</strong>
                        <br />
                        <span className="muted">{[org.company_type, org.industry, org.city].filter(Boolean).join(" · ")}</span>
                      </td>
                      <td data-label="Profile">
                        {score}%{matchable ? " · in matching" : ""}
                      </td>
                      <td data-label="Plan · verification">
                        <form action={setOrgPlanAction} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <input type="hidden" name="org" value={org.id} />
                          <select name="plan" className="input" defaultValue={org.plan} aria-label={`Plan for ${org.name}`}>
                            {Object.entries(PLAN_LABEL).map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </select>
                          <select
                            name="verification"
                            className="input"
                            defaultValue={org.verification_status}
                            aria-label={`Verification for ${org.name}`}
                          >
                            {VERIFICATION.map((value) => (
                              <option key={value} value={value}>
                                {value}
                              </option>
                            ))}
                          </select>
                          <button type="submit" className="btn btn-line md">
                            Save
                          </button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            No companies yet.
          </p>
        )}
      </section>
    </div>
  );
}
