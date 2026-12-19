import { createClient } from "@/lib/supabase/server";
import { requireOrg, canManageOrg } from "@/lib/org/context";
import { InviteForm } from "@/components/app/OrgForms";
import { removeMemberAction, revokeInviteAction } from "@/lib/org/actions";

export const metadata = { title: "Team — Pivotroom" };

export default async function TeamPage() {
  const { current, userId } = await requireOrg();
  const supabase = await createClient();
  const manage = canManageOrg(current);
  const [{ data: team }, { data: invites }] = await Promise.all([
    supabase.rpc("org_team", { p_org: current.id }),
    manage
      ? supabase
          .from("organization_invites")
          .select("id, email, phone, role, created_at")
          .eq("org_id", current.id)
          .eq("status", "pending")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { id: string; email: string | null; phone: string | null; role: string; created_at: string }[] }),
  ]);

  return (
    <div className="app-page">
      <h1 className="app-h1">Team</h1>
      <p className="app-sub">Everyone here shares {current.name}&apos;s requests, saved experts and sessions.</p>

      {manage ? (
        <section className="app-card">
          <h2>Add a teammate</h2>
          <InviteForm orgId={current.id} />
        </section>
      ) : null}

      <section className="app-card">
        <h2>Members</h2>
        {(team ?? []).map((member) => (
          <div key={member.user_id} className="app-team-row">
            <div className="app-team-who">
              <strong>
                {member.full_name || "Pivotroom member"}
                {member.user_id === userId ? " (you)" : ""}
              </strong>
            </div>
            <span className="app-badge">{member.role}</span>
            {member.role !== "owner" && (manage || member.user_id === userId) ? (
              <form action={removeMemberAction}>
                <input type="hidden" name="org" value={current.id} />
                <input type="hidden" name="user" value={member.user_id} />
                <button type="submit" className="app-link-btn">
                  {member.user_id === userId ? "Leave" : "Remove"}
                </button>
              </form>
            ) : null}
          </div>
        ))}
      </section>

      {manage && invites?.length ? (
        <section className="app-card">
          <h2>Waiting to join</h2>
          {invites.map((invite) => (
            <div key={invite.id} className="app-team-row">
              <div className="app-team-who">
                <strong>{invite.email ?? `+${invite.phone}`}</strong>
                <span className="muted" style={{ fontSize: 13 }}>
                  Joins when they sign in with this {invite.email ? "email" : "phone"}
                </span>
              </div>
              <span className="app-badge">{invite.role}</span>
              <form action={revokeInviteAction}>
                <input type="hidden" name="invite" value={invite.id} />
                <button type="submit" className="app-link-btn">
                  Cancel
                </button>
              </form>
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
