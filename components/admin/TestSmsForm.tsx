"use client";

import { useActionState } from "react";
import { sendTestSmsAction, type TestSmsState } from "@/lib/sms/actions";
import { PhoneField } from "@/components/ui/PhoneField";

export function TestSmsForm() {
  const [state, action, pending] = useActionState<TestSmsState, FormData>(sendTestSmsAction, {});
  return (
    <form action={action} className="stack" style={{ gap: 12, maxWidth: 420 }}>
      <PhoneField label="Send a test text to" required />
      <button type="submit" className="btn btn-ink md" disabled={pending} style={{ alignSelf: "flex-start" }}>
        {pending ? "Sending…" : "Send test text"}
      </button>
      {state.ok ? (
        <p className="notice ok" role="status" style={{ margin: 0 }}>
          Sent. If it arrives, SMS Ethiopia is working.
        </p>
      ) : null}
      {state.error ? (
        <p className="notice err" role="alert" style={{ margin: 0, overflowWrap: "anywhere" }}>
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
