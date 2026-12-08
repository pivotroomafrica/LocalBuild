"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { sendExpertCodeAction, verifyExpertCodeAction, type EnrollState } from "@/lib/managers/enroll";
import { PhoneField } from "@/components/ui/PhoneField";
import { NameFields } from "@/components/auth/NameFields";
import { FormMessage } from "@/components/ui/FormMessage";
import { Button } from "@/components/ui/Button";

/**
 * Add (or continue) a managed expert: their name and phone, a code texted
 * to the expert's phone, then the normal expert interview opens.
 */
export function AddExpertForm({ continuingPhone }: { continuingPhone?: string }) {
  const [sendState, send, sending] = useActionState<EnrollState, FormData>(sendExpertCodeAction, {});
  // On success the browser loads the interview at once, in the same step.
  const [verifyState, verify, verifying] = useActionState<EnrollState, FormData>(async (prev, formData) => {
    const result = await verifyExpertCodeAction(prev, formData);
    if (result.goTo) window.location.assign(result.goTo);
    return result;
  }, {});
  const [changing, setChanging] = useState(0);
  const [seen, setSeen] = useState(sendState);
  const [wait, setWait] = useState(0);
  if (sendState !== seen) {
    setSeen(sendState);
    if (sendState.sentTo) setWait(30);
  }
  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  const sentTo = sendState.sentTo && changing === 0 ? sendState.sentTo : null;

  if (sentTo) {
    return (
      <div className="stack" style={{ gap: 18 }}>
        <ol className="mgr-steps" aria-label="Steps">
          <li className="done">Details</li>
          <li className="on">Code</li>
          <li>Interview</li>
        </ol>
        <form action={verify} className="stack" style={{ gap: 16 }}>
          <input type="hidden" name="phone" value={sentTo} />
          <p style={{ margin: 0, fontSize: 17 }}>
            We texted a 6-digit code to <strong className="num">{sentTo}</strong>. Ask the expert to read it out.
          </p>
          {verifyState.error ? <FormMessage variant="error">{verifyState.error}</FormMessage> : null}
          <input
            name="code"
            className="otp-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            placeholder="••••••"
            aria-label="6-digit code"
            autoFocus
            required
          />
          <Button type="submit" isLoading={verifying || Boolean(verifyState.goTo)} loadingText="Checking…">
            Start the interview
          </Button>
        </form>
        <div className="otp-links">
          <button type="button" onClick={() => setChanging((n) => n + 1)}>
            Change number
          </button>
          <form action={send}>
            <input type="hidden" name="phone" value={sentTo} />
            <input type="hidden" name="first_name" value={sendState.firstName ?? ""} />
            <input type="hidden" name="last_name" value={sendState.lastName ?? ""} />
            <input type="hidden" name="consent" value="on" />
            <button type="submit" disabled={wait > 0 || sending}>
              {sending ? "Sending…" : wait > 0 ? `Send again in ${wait}s` : "Send a new code"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <form
      key={changing}
      action={(formData) => {
        setChanging(0);
        return send(formData);
      }}
      className="stack"
      style={{ gap: 18 }}
    >
      <ol className="mgr-steps" aria-label="Steps">
        <li className="on">Details</li>
        <li>Code</li>
        <li>Interview</li>
      </ol>
      {continuingPhone ? (
        <input type="hidden" name="phone" value={continuingPhone} />
      ) : (
        <>
          <NameFields defaults={{ first: sendState.firstName, last: sendState.lastName }} />
          <PhoneField label="Expert's phone number" required />
          <label className="flex items-start gap-3 text-[15px] leading-snug">
            <input type="checkbox" name="consent" required className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-accent)]" />
            <span>
              The expert agrees to Pivotroom&apos;s{" "}
              <Link href="/terms" target="_blank" className="font-medium text-[var(--color-accent)] underline">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" target="_blank" className="font-medium text-[var(--color-accent)] underline">
                Privacy Policy
              </Link>{" "}
              and wants to join.
            </span>
          </label>
        </>
      )}
      {continuingPhone ? (
        <p style={{ margin: 0, fontSize: 17 }}>
          We&apos;ll text a code to <strong className="num">{continuingPhone}</strong> so you can open their profile again.
        </p>
      ) : null}
      {sendState.error ? <FormMessage variant="error">{sendState.error}</FormMessage> : null}
      <Button type="submit" isLoading={sending} loadingText="Sending code…">
        Text the code to the expert
      </Button>
    </form>
  );
}
