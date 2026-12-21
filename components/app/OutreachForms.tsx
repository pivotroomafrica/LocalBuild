"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import {
  draftOutreachAction,
  proposeMeetingAction,
  reportOutreachAction,
  sendOutreachMessageAction,
  startOutreachAction,
  type OutreachState,
} from "@/lib/outreach/actions";

function Notice({ state }: { state: OutreachState }) {
  if (state.error)
    return (
      <p className="notice err" role="alert">
        {state.error}
      </p>
    );
  if (state.ok)
    return (
      <p className="notice ok" role="status">
        {state.ok}
      </p>
    );
  return null;
}

/** First message to a matched company: starts from a plain draft; "Write
 * with AI" replaces it with a tailored one. Always editable. */
export function ReachOutForm({ opportunityId, initial, company }: { opportunityId: string; initial: string; company: string }) {
  const [state, action, pending] = useActionState<OutreachState, FormData>(startOutreachAction, {});
  const [text, setText] = useState(initial);
  const [drafting, startDraft] = useTransition();
  const [draftNote, setDraftNote] = useState<string | null>(null);

  return (
    <form action={action} className="app-form">
      <Notice state={state} />
      <input type="hidden" name="opportunity" value={opportunityId} />
      <div className="field">
        <label htmlFor="reach-body">Your message to {company}</label>
        <textarea
          id="reach-body"
          name="body"
          className="input"
          rows={10}
          minLength={20}
          maxLength={2000}
          required
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      {draftNote ? <p className="muted" style={{ margin: 0, fontSize: 13 }}>{draftNote}</p> : null}
      <div className="app-form-inline" style={{ flexWrap: "wrap" }}>
        <button
          type="button"
          className="btn btn-line md"
          disabled={drafting}
          onClick={() =>
            startDraft(async () => {
              const result = await draftOutreachAction(opportunityId);
              if (result.ok) {
                setText(result.text);
                setDraftNote(result.byAi ? "Written with AI — check it and change anything before sending." : "AI isn't available right now; here's a plain draft to edit.");
              } else setDraftNote(result.error);
            })
          }
        >
          {drafting ? "Writing…" : "Write with AI"}
        </button>
        <button type="submit" className="btn btn-ink md" disabled={pending}>
          {pending ? "Sending…" : "Send request"}
        </button>
      </div>
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>
        {company}&apos;s team sees your message and your company&apos;s name — not your interest or why it matched. They can
        accept or decline. Contact details are only shared if you choose to.
      </p>
    </form>
  );
}

export function MessageComposer({ threadId }: { threadId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<OutreachState, FormData>(sendOutreachMessageAction, {});
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);
  return (
    <form ref={formRef} action={action} className="msg-compose">
      {state.error ? <Notice state={state} /> : null}
      <input type="hidden" name="thread" value={threadId} />
      <textarea name="body" className="input" rows={3} maxLength={4000} required placeholder="Write a message…" aria-label="Message" />
      <button type="submit" className="btn btn-ink md" disabled={pending}>
        {pending ? "Sending…" : "Send"}
      </button>
    </form>
  );
}

export function MeetingForm({ threadId, minDate }: { threadId: string; minDate: string }) {
  const [state, action, pending] = useActionState<OutreachState, FormData>(proposeMeetingAction, {});
  return (
    <form action={action} className="app-form">
      <Notice state={state} />
      <input type="hidden" name="thread" value={threadId} />
      <div className="app-form-inline" style={{ flexWrap: "wrap" }}>
        <div className="field">
          <label htmlFor="m-date">Date</label>
          <input id="m-date" name="date" type="date" className="input" min={minDate} required />
        </div>
        <div className="field">
          <label htmlFor="m-time">Time (Addis)</label>
          <input id="m-time" name="time" type="time" className="input" required />
        </div>
      </div>
      <div className="field">
        <label htmlFor="m-place">Where (optional)</label>
        <input id="m-place" name="place" className="input" maxLength={200} placeholder="Office address, or a video call link" />
      </div>
      <button type="submit" className="btn btn-line md" disabled={pending}>
        {pending ? "Sending…" : "Propose meeting"}
      </button>
    </form>
  );
}

export function ReportForm({ threadId }: { threadId: string }) {
  const [state, action, pending] = useActionState<OutreachState, FormData>(reportOutreachAction, {});
  if (state.ok) return <Notice state={state} />;
  return (
    <form action={action} className="app-form">
      <Notice state={state} />
      <input type="hidden" name="thread" value={threadId} />
      <input name="reason" className="input" required minLength={3} maxLength={1000} placeholder="What happened?" aria-label="What happened?" />
      <button type="submit" className="btn btn-line md" disabled={pending}>
        Report to Pivotroom
      </button>
    </form>
  );
}
