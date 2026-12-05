"use client";

import { useActionState } from "react";
import { resendConfirmationAction, type ResendState } from "@/lib/auth/actions";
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

  return (
    <div className="ce-help">
      {email ? <p className="ce-addr">{email}</p> : null}

      {typo ? (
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

      <p className="ce-tip">Not there? Check the spelling, then your spam folder.</p>

      <div className="ce-actions">
        {canResend && email ? (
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
