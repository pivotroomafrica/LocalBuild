"use client";

import { useActionState } from "react";
import { requestVerificationAction, type VerifyFormState } from "@/lib/org/verification";

/** TIN + business licence upload (Company settings). */
export function VerificationForm({ orgId, tin }: { orgId: string; tin: string | null }) {
  const [state, action, pending] = useActionState<VerifyFormState, FormData>(requestVerificationAction, {});
  if (state.ok) {
    return (
      <p className="notice ok" role="status">
        {state.ok}
      </p>
    );
  }
  return (
    <form action={action} className="app-form">
      {state.error ? (
        <p className="notice err" role="alert">
          {state.error}
        </p>
      ) : null}
      <input type="hidden" name="org" value={orgId} />
      <div className="field">
        <label htmlFor="verify-tin">TIN (10 digits)</label>
        <input
          id="verify-tin"
          name="tin"
          className="input"
          inputMode="numeric"
          autoComplete="off"
          required
          maxLength={14}
          defaultValue={tin ?? ""}
          placeholder="0012345678"
        />
      </div>
      <div className="field">
        <label htmlFor="verify-licence">Business licence (photo or PDF, up to 5 MB)</label>
        <input id="verify-licence" name="licence" type="file" className="input" required accept="image/jpeg,image/png,image/webp,application/pdf" />
      </div>
      <button type="submit" className="btn btn-ink md" disabled={pending}>
        {pending ? "Sending…" : "Send for verification"}
      </button>
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>
        Only the Pivotroom team sees your licence. Other companies only see the ✓ Verified mark.
      </p>
    </form>
  );
}
