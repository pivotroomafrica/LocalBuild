import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";
import { blockOutreachAction, respondOutreachAction, shareContactAction } from "@/lib/outreach/actions";
import { MeetingForm, MessageComposer, ReportForm } from "@/components/app/OutreachForms";

export const metadata = { title: "Conversation — Pivotroom" };

const fmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Addis_Ababa" });
const fmtIso = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Africa/Addis_Ababa" });

type Header = {
  id: string;
  side: "from" | "to";
  status: string;
  my_org_name: string;
  other_name: string;
  other_city: string | null;
  other_type: string | null;
  other_industry: string | null;
  other_verified: boolean;
  other_description: string | null;
  interest_title: string | null;
  opportunity_id: string | null;
};

/** One conversation with another company (086). */
export default async function ConversationPage({ params, searchParams }: PageProps<"/app/messages/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  await requireOrg();
  const supabase = await createClient();
  const { data: headerRaw } = await supabase.rpc("outreach_thread", { p_thread: id });
  const t = headerRaw as Header | null;
  if (!t) notFound();
  const [{ data: messages }] = await Promise.all([
    supabase.rpc("outreach_thread_messages", { p_thread: id }),
    supabase.rpc("mark_outreach_read", { p_thread: id }),
  ]);
  const canRespond = t.side === "to" && t.status === "pending";
  const open = t.status === "accepted";
  const minDate = fmtIso.format(new Date());

  return (
    <div className="app-page">
      <p className="app-sub" style={{ marginBottom: 4 }}>
        <Link href="/app/messages">← Messages</Link>
      </p>
      <h1 className="app-h1">
        {t.other_name}
        {t.other_verified ? <span className="opp-verified"> ✓ Verified</span> : null}
      </h1>
      <p className="app-sub">
        {[t.other_type, t.other_industry, t.other_city].filter(Boolean).join(" · ")}
        {t.interest_title ? ` · for “${t.interest_title}”` : ""}
      </p>
      {sp.sent && t.status === "pending" ? (
        <p className="notice ok" role="status">
          Request sent. You&apos;ll be notified when {t.other_name} answers.
        </p>
      ) : null}

      {t.side === "to" && t.other_description ? (
        <section className="app-card">
          <p style={{ margin: 0 }}>{t.other_description}</p>
        </section>
      ) : null}

      <section className="app-card msg-thread" aria-label="Messages">
        {(messages ?? []).map((m) =>
          m.kind === "system" ? (
            <p key={m.id} className="msg-system">
              {m.body} <span className="muted">· {fmt.format(new Date(m.created_at))}</span>
            </p>
          ) : (
            <div key={m.id} className={`msg${m.my_company ? " mine" : ""}${m.kind !== "text" ? ` msg-${m.kind}` : ""}`}>
              <p className="msg-meta">
                <strong>{m.mine ? "You" : m.sender_name}</strong> <span className="muted">{fmt.format(new Date(m.created_at))}</span>
              </p>
              {m.kind === "contact" ? <p className="msg-label">Contact details</p> : null}
              {m.kind === "meeting" ? <p className="msg-label">Meeting</p> : null}
              <p className="msg-body">{m.body}</p>
            </div>
          ),
        )}
      </section>

      {canRespond ? (
        <section className="app-card stack" style={{ gap: 10 }}>
          <p style={{ margin: 0 }}>
            <strong>{t.other_name}</strong> wants to talk to {t.my_org_name}. If you accept, you can write to each other here.
            Your contact details stay private unless you share them.
          </p>
          <div className="app-form-inline" style={{ flexWrap: "wrap" }}>
            <form action={respondOutreachAction}>
              <input type="hidden" name="thread" value={t.id} />
              <input type="hidden" name="accept" value="1" />
              <button type="submit" className="btn btn-ink md">
                Accept
              </button>
            </form>
            <form action={respondOutreachAction}>
              <input type="hidden" name="thread" value={t.id} />
              <input type="hidden" name="accept" value="0" />
              <button type="submit" className="btn btn-line md">
                Decline
              </button>
            </form>
          </div>
        </section>
      ) : t.status === "pending" ? (
        <p className="muted">Waiting for {t.other_name} to accept.</p>
      ) : t.status === "declined" ? (
        <p className="muted">This request was declined.</p>
      ) : t.status === "closed" ? (
        <p className="muted">This conversation is closed.</p>
      ) : null}

      {open ? (
        <>
          <section className="app-card">
            <MessageComposer threadId={t.id} />
          </section>
          <section className="app-card stack" style={{ gap: 12 }}>
            <form action={shareContactAction} className="app-form-inline" style={{ flexWrap: "wrap", alignItems: "center" }}>
              <input type="hidden" name="thread" value={t.id} />
              <button type="submit" className="btn btn-line md">
                Share my contact details
              </button>
              <span className="muted" style={{ fontSize: 13 }}>Sends your name, email and phone to {t.other_name}.</span>
            </form>
            <details>
              <summary>Propose a meeting</summary>
              <MeetingForm threadId={t.id} minDate={minDate} />
            </details>
          </section>
        </>
      ) : null}

      <details className="msg-safety">
        <summary>Something wrong?</summary>
        <div className="stack" style={{ gap: 10, marginTop: 10 }}>
          <ReportForm threadId={t.id} />
          {t.side === "to" && t.status !== "closed" ? (
            <form action={blockOutreachAction}>
              <input type="hidden" name="thread" value={t.id} />
              <button type="submit" className="app-link-btn">
                Block {t.other_name} (no more requests from them)
              </button>
            </form>
          ) : null}
        </div>
      </details>
    </div>
  );
}
