import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireOrg, canManageOrg } from "@/lib/org/context";
import { InviteForm } from "@/components/app/OrgForms";
import { removeMemberAction, revokeInviteAction } from "@/lib/org/actions";

export const metadata = { title: "Team — Pivotroom" };

export default async function TeamPage() {
  const { current, userId } = await requireOrg();
  const supabase = await createClient();
  const manage = canManageOrg(current);
  const [{ data: team }, { data: invites }, { data: seatsRaw }] = await Promise.all([
    supabase.rpc("org_team", { p_org: current.id }),
    manage
      ? supabase
          .from("organization_invites")
          .select("id, email, phone, role, created_at")
          .eq("org_id", current.id)
          .eq("status", "pending")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { id: string; email: string | null; phone: string | null; role: string; created_at: string }[] }),
    supabase.rpc("org_seats", { p_org: current.id }),
  ]);
  const seats = seatsRaw as { limit: number; members: number; invites: number } | null;
  const used = seats ? seats.members + seats.invites : 0;
  const full = seats ? used >= seats.limit : false;

  return (
    <div className="app-page">
      <h1 className="app-h1">Team</h1>
      <p className="app-sub">
        Everyone here shares {current.name}&apos;s requests, saved experts and sessions.
        {seats ? (
          <>
            {" "}
            <strong>
              {used > seats.limit
                ? `${used} people on a ${seats.limit}-seat plan`
                : `${used} of ${seats.limit} ${seats.limit === 1 ? "seat" : "seats"} used`}
            </strong>
            {seats.invites ? ` (${seats.invites} waiting to join)` : ""}.
          </>
        ) : null}
      </p>

      {manage ? (
        <section className="app-card">
          <h2>Add a teammate</h2>
          {full ? (
            <p className="muted" style={{ margin: 0 }}>
              {used > (seats?.limit ?? 0)
                ? `Your plan has ${seats?.limit} ${seats?.limit === 1 ? "seat" : "seats"} and your team is bigger, so everyone stays but nobody new can be added. `
                : "Every seat on your plan is used. Cancel an invite or remove someone to free a seat, or "}
              <Link href="/app/billing">{used > (seats?.limit ?? 0) ? "Choose a bigger plan" : "choose a bigger plan"}</Link>.
            </p>
          ) : (
            <InviteForm orgId={current.id} />
          )}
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
