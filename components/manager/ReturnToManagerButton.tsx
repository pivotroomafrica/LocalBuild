"use client";

import { useTransition } from "react";
import { returnToManagerAction } from "@/lib/managers/enroll";

/** "Back to my account": switches back to the manager, then loads their
 * page in full so the restored session is certainly used. */
export function ReturnToManagerButton() {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-ink md"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const url = await returnToManagerAction();
          window.location.assign(url);
        })
      }
    >
      {pending ? "Switching…" : "Back to my account"}
    </button>
  );
}
