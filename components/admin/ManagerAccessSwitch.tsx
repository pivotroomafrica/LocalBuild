"use client";

import { useActionState } from "react";
import { setManagerAccessAction, type AccessState } from "@/lib/managers/admin";

/**
 * On/off switch: account-manager access for an existing account (075).
 * Same look as the waitlist switch; asks before changing.
 */
export function ManagerAccessSwitch({ userId, name, initialOn }: { userId: string; name: string; initialOn: boolean }) {
  const [state, action, pending] = useActionState<AccessState, FormData>(setManagerAccessAction, {});
  const on = state.on ?? initialOn;

  return (
    <form
      action={action}
      onSubmit={(event) => {
        const message = on
          ? `Turn OFF account-manager access for ${name}? They can no longer add experts. Experts they already added stay as they are.`
          : `Turn ON account-manager access for ${name}? They'll be able to add experts by phone. They keep their own password.`;
        if (!window.confirm(message)) event.preventDefault();
      }}
      className={on ? "wls wls-on" : "wls"}
    >
      <input type="hidden" name="id" value={userId} />
      <input type="hidden" name="on" value={on ? "0" : "1"} />
      <div className="wls-text">
        <p className="wls-state">
          <span className="wls-dot" aria-hidden="true" />
          Manager access: <strong>{on ? "ON" : "OFF"}</strong>
        </p>
        <p className="wls-help">
          {on
            ? "They can sign in to the manager area and add experts who aren't comfortable online."
            : "Turn on to let this person add and enroll experts for Pivotroom. They keep their own password."}
        </p>
      </div>
      <button
        type="submit"
        role="switch"
        aria-checked={on}
        aria-label="Account manager access"
        className="wls-toggle"
        disabled={pending}
      >
        <span className="wls-knob" />
      </button>
      {state.error ? (
        <p className="notice err" role="alert" style={{ margin: 0, flexBasis: "100%" }}>
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
