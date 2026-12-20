"use client";

import { useRef } from "react";
import { setOpportunityStatusAction } from "@/lib/interests/actions";
import { PIPELINE } from "@/lib/interests/constants";

/** Pipeline status picker: saves as soon as a new status is chosen. */
export function OpportunityStatus({ id, status }: { id: string; status: string }) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={setOpportunityStatusAction} className="opp-status">
      <input type="hidden" name="id" value={id} />
      <select aria-label="Pipeline status" name="status" className="input" defaultValue={status} onChange={() => form.current?.requestSubmit()}>
        {PIPELINE.map((step) => (
          <option key={step.value} value={step.value}>
            {step.label}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit" className="app-link-btn">
          Save
        </button>
      </noscript>
    </form>
  );
}
