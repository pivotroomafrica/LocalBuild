"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { adminRemoveExpertPhotoAction } from "@/lib/admin/actions";

/** Admin: remove this expert's photo, after a confirm. */
export function RemoveExpertPhoto({ expertProfileId, name }: { expertProfileId: string; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  return (
    <div className="stack" style={{ gap: 6 }}>
      <button
        type="button"
        className="btn btn-line md"
        disabled={pending}
        onClick={() => {
          if (!window.confirm(`Remove ${name || "this expert"}'s photo? Their profile will show their initials instead.`)) return;
          setError(null);
          start(async () => {
            const result = await adminRemoveExpertPhotoAction(expertProfileId);
            if (result.error) setError(result.error);
            else router.refresh();
          });
        }}
      >
        <span className="ms" aria-hidden="true">
          hide_image
        </span>
        {pending ? "Removing…" : "Remove photo"}
      </button>
      {error ? (
        <p className="notice err" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
