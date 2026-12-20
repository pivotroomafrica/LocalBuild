"use client";

import { useActionState } from "react";
import { addManualMatchAction, type WeeklyActionResult } from "@/lib/admin/weekly";

/** Admin: add a company the team found (it must be on Pivotroom and verified). */
export function ManualMatchForm({ interestId, companies }: { interestId: string; companies: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<WeeklyActionResult | null, FormData>(addManualMatchAction, null);
  return (
    <form action={action} className="stack" style={{ gap: 8 }}>
      {state ? (
        <p className={`notice ${state.ok ? "ok" : "err"}`} role={state.ok ? "status" : "alert"}>
          {state.ok ? state.message : state.error}
        </p>
      ) : null}
      <input type="hidden" name="interest" value={interestId} />
      <select name="company" className="input" defaultValue="" aria-label="Company found">
        <option value="">Company found (verified on Pivotroom)…</option>
        {companies.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <input name="reason" className="input" maxLength={400} placeholder="Why they fit (shown to the employee)" />
      <div>
        <button type="submit" className="btn btn-ink md" disabled={pending}>
          {pending ? "Adding…" : "Add as match"}
        </button>
      </div>
    </form>
  );
}
