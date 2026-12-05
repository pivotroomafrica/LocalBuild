"use client";

import { useActionState, useEffect, useState } from "react";
import { checkDeliveryAction, resendConfirmationAction, type ResendState } from "@/lib/auth/actions";
import { suggestEmail } from "@/lib/auth/emailTypos";

/**
 * Shown under every "check your email" message. Shows the address back
 * (most missing emails are a typo, and people blame the site), with
 * spam, resend, and "use a different email" options.
 */
export function CheckEmailHelp({
  email,
  next,
  onChangeEmail,
  canResend = true,
}: {
  email?: string;
  next?: string;
  /** Takes them back to the form to fix the address. */
  onChangeEmail?: () => void;
  canResend?: boolean;
}) {
  const [state, resend, pending] = useActionState<ResendState, FormData>(resendConfirmationAction, {});
  const typo = email ? suggestEmail(email) : null;
  const bounced = useBounceWatch(email, state.sent ? 1 : 0);

  return (
    <div className="ce-help">
      {email ? <p className="ce-addr">{email}</p> : null}

      {bounced ? (
        <p className="ce-bounce" role="alert">
          <span className="ms" aria-hidden="true">
            error
          </span>
          <span>
            We couldn&apos;t deliver to this address. It may be misspelt.
            {onChangeEmail ? (
              <>
                {" "}
                <button type="button" onClick={onChangeEmail}>
                  Fix it
                </button>
              </>
            ) : null}
          </span>
        </p>
      ) : typo ? (
        <p className="ce-typo" role="alert">
          <span className="ms" aria-hidden="true">
            warning
          </span>
          <span>
            Did you mean <strong>{typo}</strong>?
            {onChangeEmail ? (
              <>
                {" "}
                <button type="button" onClick={onChangeEmail}>
                  Fix it
                </button>
              </>
            ) : null}
          </span>
        </p>
      ) : null}

      {!bounced ? <p className="ce-tip">Not there? Check the spelling or spam.</p> : null}

      <div className="ce-actions">
        {canResend && email && !bounced ? (
          <form action={resend}>
            <input type="hidden" name="email" value={email} />
            {next ? <input type="hidden" name="next" value={next} /> : null}
            <button type="submit" className="ce-link" disabled={pending || state.sent}>
              {pending ? "Sending…" : state.sent ? "Sent again" : "Resend"}
            </button>
          </form>
        ) : null}
        {onChangeEmail ? (
          <button type="button" className="ce-link" onClick={onChangeEmail}>
            Change email
          </button>
        ) : null}
      </div>
      {state.error ? (
        <p className="ce-err" role="alert">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Watches for a bounce report for a couple of minutes after an email is
 * sent (bounces usually arrive within seconds). `round` restarts it.
 */
function useBounceWatch(email: string | undefined, round: number) {
  const [bounced, setBounced] = useState(false);
  useEffect(() => {
    if (!email) return;
    let stopped = false;
    let tries = 0;
    const check = async () => {
      if (stopped) return;
      tries += 1;
      try {
        const result = await checkDeliveryAction(email);
        if (stopped) return;
        if (result.bounced) {
          setBounced(true);
          return;
        }
      } catch {
        /* offline: try again next time */
      }
      if (tries < 16) timer = window.setTimeout(check, tries < 6 ? 5000 : 10000);
    };
    let timer = window.setTimeout(check, 3000);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [email, round]);
  return bounced;
}
