import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";

export const metadata = { title: "Messages — Pivotroom" };

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Addis_Ababa" });

type Thread = {
  id: string;
  direction: string;
  status: string;
  other_name: string;
  other_verified: boolean;
  interest_title: string | null;
  last_message_at: string;
  preview: string | null;
  unread: boolean;
};

/** Requests and conversations with other companies (086). */
export default async function MessagesPage() {
  const { current } = await requireOrg();
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_outreach_threads", { p_org: current.id });
  const threads = (data ?? []) as Thread[];
  const groups: { title: string; hint?: string; items: Thread[] }[] = [
    { title: "Requests to answer", hint: "Companies that want to talk to you. Accept to start a conversation.", items: threads.filter((t) => t.direction === "received" && t.status === "pending") },
    { title: "Conversations", items: threads.filter((t) => t.status === "accepted") },
    { title: "Waiting for an answer", items: threads.filter((t) => t.direction === "sent" && t.status === "pending") },
    { title: "Closed", items: threads.filter((t) => ["declined", "closed"].includes(t.status)) },
  ].filter((g) => g.items.length);

  return (
    <div className="app-page">
      <h1 className="app-h1">Messages</h1>
      <p className="app-sub">
        Reach out from an <Link href="/app/opportunities">opportunity</Link>. Requests from other companies show here for
        your company&apos;s owner and admins.
      </p>
      {groups.length ? (
        groups.map((group) => (
          <section key={group.title} className="stack" style={{ gap: 10, marginBottom: 20 }}>
            <h2 className="app-h2">{group.title}</h2>
            {group.hint ? <p className="muted" style={{ margin: 0 }}>{group.hint}</p> : null}
            <div className="app-note-list">
              {group.items.map((t) => (
                <Link key={t.id} href={`/app/messages/${t.id}`} className={`app-note${t.unread ? " unread" : ""}`}>
                  <strong>
                    {t.other_name}
                    {t.other_verified ? <span className="opp-verified"> ✓ Verified</span> : null}
                  </strong>
                  {t.interest_title ? <span className="muted" style={{ fontSize: 13 }}>For &ldquo;{t.interest_title}&rdquo;</span> : null}
                  {t.preview ? <p>{t.preview}</p> : null}
                  <time className="muted" dateTime={t.last_message_at}>
                    {fmt.format(new Date(t.last_message_at))}
                  </time>
                </Link>
              ))}
            </div>
          </section>
        ))
      ) : (
        <section className="app-card">
          <p className="muted" style={{ margin: 0 }}>
            No messages yet. Open an opportunity and choose <strong>Reach out</strong> to write to a company.
          </p>
        </section>
      )}
    </div>
  );
}
