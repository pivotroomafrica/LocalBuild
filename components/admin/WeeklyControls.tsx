"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  explainWeeklyAction,
  prepareWeeklyAction,
  processWeeklyBatchAction,
  releaseWeeklyAction,
  skipWeeklyAction,
  startWeeklyAction,
} from "@/lib/admin/weekly";

function Message({ error, ok }: { error?: string | null; ok?: string | null }) {
  if (error) {
    return (
      <p className="notice err" role="alert">
        {error}
      </p>
    );
  }
  if (ok) {
    return (
      <p className="notice ok" role="status">
        {ok}
      </p>
    );
  }
  return null;
}

export function PrepareButton({ label = "Prepare this week's run" }: { label?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="stack" style={{ gap: 8 }}>
      <Message error={error} />
      <button
        type="button"
        className="btn btn-line md"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await prepareWeeklyAction();
            if (!result.ok) setError(result.error);
            else router.refresh();
          })
        }
      >
        {pending ? "Preparing…" : label}
      </button>
    </div>
  );
}

/** "Start matching" (once per week) and "Skip this week". */
export function StartControls({ runId }: { runId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [paidOnly, setPaidOnly] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [skipping, setSkipping] = useState(false);
  const [reason, setReason] = useState("");

  return (
    <div className="stack" style={{ gap: 12 }}>
      <Message error={error} />
      <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input type="checkbox" checked={paidOnly} onChange={(e) => setPaidOnly(e.target.checked)} />
        Only interests from paid plans
      </label>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          type="button"
          className="btn btn-ink md"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const result = await startWeeklyAction(runId, paidOnly);
              if (!result.ok) setError(result.error);
              else router.refresh();
            })
          }
        >
          {pending ? "Starting…" : "Start matching"}
        </button>
        <button type="button" className="btn btn-line md" disabled={pending} onClick={() => setSkipping((s) => !s)}>
          Skip this week
        </button>
      </div>
      {skipping ? (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            className="input"
            style={{ flex: 1, minWidth: 220 }}
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (e.g. holiday week)"
          />
          <button
            type="button"
            className="btn btn-line md"
            disabled={pending || reason.trim().length < 3}
            onClick={() =>
              start(async () => {
                const result = await skipWeeklyAction(runId, reason);
                if (!result.ok) setError(result.error);
                else router.refresh();
              })
            }
          >
            Confirm skip
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Runs batches until the run is finished, with a progress bar. Resumes
 * if the page is reloaded while a run is in progress. */
export function RunProgress({ runId, done, total }: { runId: string; done: number; total: number }) {
  const router = useRouter();
  const [state, setState] = useState({ done, total, opportunities: 0 });
  const [error, setError] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);

  useEffect(() => {
    pausedRef.current = paused;
    if (paused) return;
    let cancelled = false;
    (async () => {
      while (!cancelled && !pausedRef.current) {
        const result = await processWeeklyBatchAction(runId);
        if (cancelled) return;
        if (!result.ok) {
          setError(result.error);
          setPaused(true);
          return;
        }
        setState({ done: result.interestsDone, total: result.total, opportunities: result.opportunities });
        if (result.done) {
          router.refresh();
          return;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [runId, paused, router]);

  const pct = state.total ? Math.round((state.done / state.total) * 100) : 100;
  return (
    <div className="stack" style={{ gap: 10 }}>
      <Message error={error} />
      <div className="wk-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <p className="muted" style={{ margin: 0 }}>
        {state.done} of {state.total} interests matched · {state.opportunities} opportunities so far
      </p>
      <div>
        <button type="button" className="btn btn-line md" onClick={() => setPaused((p) => !p)}>
          {paused ? "Continue" : "Pause"}
        </button>
      </div>
    </div>
  );
}

/** After the run: optional AI explanations, then release for Monday. */
export function ReleaseControls({ runId, canExplain }: { runId: string; canExplain: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  return (
    <div className="stack" style={{ gap: 12 }}>
      <Message error={error} ok={ok} />
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {canExplain ? (
          <button
            type="button"
            className="btn btn-line md"
            disabled={pending}
            onClick={() =>
              start(async () => {
                setError(null);
                const result = await explainWeeklyAction(runId);
                if (!result.ok) setError(result.error);
                else {
                  setOk(
                    `${result.explained} explanations written (${result.costEtb} ETB).` +
                      (result.remaining ? ` ${result.remaining} left — click again.` : ""),
                  );
                  router.refresh();
                }
              })
            }
          >
            {pending ? "Writing…" : "Write AI explanations"}
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn-ink md"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const result = await releaseWeeklyAction(runId);
              if (!result.ok) setError(result.error);
              else {
                setOk(result.message ?? "Released.");
                router.refresh();
              }
            })
          }
        >
          Release for Monday 8:00
        </button>
      </div>
    </div>
  );
}
