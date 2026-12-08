import { createClient } from "@/lib/supabase/server";
import { CreateManagerForm, ManagerRowActions } from "@/components/admin/ManagerForms";

export const metadata = { title: "Account managers" };

/** Admin: account managers (075) who enroll non-technical experts. */
export default async function AdminManagersPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_managers");
  const managers = data ?? [];

  return (
    <div className="stack" style={{ gap: 28 }}>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="ws-h1">Account managers</h1>
        <p className="muted" style={{ margin: 0 }}>
          Partners who enroll experts who aren&apos;t comfortable online. Their experts meet clients in person; our team
          calls them to arrange each meeting.
        </p>
      </div>

      <section className="panel stack" style={{ gap: 14 }}>
        <h2 className="ws-h2">Add an account manager</h2>
        <CreateManagerForm />
      </section>

      <section className="stack" style={{ gap: 12 }}>
        <h2 className="ws-h2" style={{ margin: 0 }}>
          Managers <span className="muted">({managers.length})</span>
        </h2>
        {error ? (
          <p className="notice err" style={{ margin: 0 }}>
            The list couldn&apos;t be loaded. Please refresh.
          </p>
        ) : managers.length === 0 ? (
          <p className="notice" style={{ margin: 0 }}>
            No account managers yet.
          </p>
        ) : (
          <div className="wlt-wrap">
            <table className="wlt">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Contact</th>
                  <th>Experts</th>
                  <th>Access</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {managers.map((m) => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 600 }}>{m.full_name}</td>
                    <td>
                      <a href={`mailto:${m.email}`}>{m.email}</a>
                      {m.phone ? <div className="muted">{m.phone}</div> : null}
                    </td>
                    <td className="num">
                      {m.experts} enrolled
                      <div className="muted">{m.approved} approved</div>
                    </td>
                    <td>{m.account_status === "active" ? "Active" : <span className="wlt-bounced">Paused</span>}</td>
                    <td>
                      <div className="stack" style={{ gap: 8 }}>
                        <ManagerRowActions id={m.id} active={m.account_status === "active"} />
                        <a href={`/admin/people/${m.id}`} className="muted" style={{ fontSize: 13 }}>
                          Manager access switch →
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
