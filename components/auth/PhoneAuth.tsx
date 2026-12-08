"use client";

import { useActionState, useEffect, useState } from "react";
import { sendPhoneCodeAction, verifyPhoneCodeAction, type PhoneAuthState } from "@/lib/auth/actions";
import { PhoneField } from "@/components/ui/PhoneField";
import { Button } from "@/components/ui/Button";
import { FormMessage } from "@/components/ui/FormMessage";
import { NameFields } from "@/components/auth/NameFields";
import { TermsField } from "@/components/auth/TermsField";

/**
 * Sign in or create an account with a phone number: a 6-digit code by
 * text message (Supabase phone auth). Shown only when phone sign-in is
 * switched on in Supabase (lib/auth/providers.ts).
 */
export function PhoneAuth({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const [sendState, send, sending] = useActionState<PhoneAuthState, FormData>(sendPhoneCodeAction, {});
  // On success the browser moves on at once, in the same step, so nothing
  // re-drawing on the page can stop it.
  const [verifyState, verify, verifying] = useActionState<PhoneAuthState, FormData>(async (prev, formData) => {
    const result = await verifyPhoneCodeAction(prev, formData);
    if (result.goTo) window.location.assign(result.goTo);
    return result;
  }, {});
  const [changing, setChanging] = useState(0);
  const [seenSend, setSeenSend] = useState(sendState);
  const [wait, setWait] = useState(0);

  // A fresh code was sent: show the code step, with a short wait before
  // another can be asked for.
  if (sendState !== seenSend) {
    setSeenSend(sendState);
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
      <div className="flex flex-col gap-4">
        <form action={verify} className="flex flex-col gap-4">
          <input type="hidden" name="phone" value={sentTo} />
          <input type="hidden" name="next" value={next ?? ""} />
          <p className="m-0 text-[15px] text-[var(--color-text-muted)]">
            Enter the 6-digit code we texted to <strong className="text-[var(--color-text)]">{sentTo}</strong>.
          </p>
          {verifyState.error ? <FormMessage variant="error">{verifyState.error}</FormMessage> : null}
          <input
            name="code"
            className="otp-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]*"
            maxLength={7}
            placeholder="••••••"
            aria-label="6-digit code"
            autoFocus
            required
          />
          <Button type="submit" isLoading={verifying || Boolean(verifyState.goTo)} loadingText="Checking…">
            Continue
          </Button>
        </form>
        <div className="otp-links">
          <button type="button" onClick={() => setChanging((n) => n + 1)}>
            Change number
          </button>
          <form action={send}>
            <input type="hidden" name="mode" value="login" />
            <input type="hidden" name="phone" value={sentTo} />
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
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="mode" value={mode} />
      {mode === "signup" ? <NameFields /> : null}
      <PhoneField label="Phone number" defaultValue={sendState.sentTo ?? undefined} required />
      {mode === "signup" ? <TermsField /> : null}
      {sendState.error ? <FormMessage variant="error">{sendState.error}</FormMessage> : null}
      <Button type="submit" isLoading={sending} loadingText="Sending code…">
        Send code
      </Button>
      <p className="m-0 text-center text-sm text-[var(--color-text-muted)]">We&apos;ll text you a 6-digit code.</p>
    </form>
  );
}
