"use client";

import { useActionState, useState } from "react";
import { runSearchAction, type SearchFormState } from "@/lib/search/actions";

/**
 * The home box for companies with AI search (087): describe the need in
 * plain words; Standard or Deep (Growth and Scale).
 */
export function SearchComposer({ deepAllowed, aiLeft }: { deepAllowed: boolean; aiLeft: boolean }) {
  const [state, action, pending] = useActionState<SearchFormState, FormData>(runSearchAction, {});
  const [deep, setDeep] = useState(false);

  return (
    <form action={action} className="app-composer-wrap">
      {state.error ? (
        <p className="notice err" role="alert">
          {state.error}
        </p>
      ) : null}
      <div className="app-composer app-composer-ai">
        <label htmlFor="app-q" className="sr-only">
          What does your company need?
        </label>
        <textarea
          id="app-q"
          name="q"
          rows={2}
          maxLength={500}
          required
          minLength={2}
          autoFocus
          placeholder="e.g. We need distributors for bottled juice in Adama and Shashemene"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <input type="hidden" name="mode" value={deep ? "deep" : "standard"} />
        <div className="app-composer-bar">
          <div className="app-mode" role="radiogroup" aria-label="Search mode">
            <button type="button" role="radio" aria-checked={!deep} className={!deep ? "on" : undefined} onClick={() => setDeep(false)}>
              Standard
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={deep}
              className={deep ? "on" : undefined}
              disabled={!deepAllowed}
              title={deepAllowed ? "AI picks and explains the best matches" : "Deep mode comes with Growth and Scale"}
              onClick={() => setDeep(true)}
            >
              Deep
            </button>
          </div>
          <button type="submit" className="app-send" aria-label="Search" disabled={pending}>
            <span className="ms" aria-hidden="true">
              {pending ? "progress_activity" : "arrow_upward"}
            </span>
          </button>
        </div>
      </div>
      <p className="app-hint" aria-live="polite">
        {pending
          ? deep
            ? "Searching and asking AI to pick the best matches… this can take up to 20 seconds."
            : "Searching experts and verified companies…"
          : !aiLeft
            ? "This month's AI allowance is used up — search still works with keywords until the 1st."
            : deepAllowed
              ? "Describe what you need in plain words. Deep mode picks the best matches and says why."
              : "Describe what you need in plain words. Deep mode comes with Growth and Scale."}
      </p>
    </form>
  );
}
