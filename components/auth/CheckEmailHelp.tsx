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
      {email ? (
        <p className="ce-sent">
          We sent it to
          <strong className="ce-addr">{email}</strong>
        </p>
      ) : null}

      {typo ? (
        <p className="ce-typo" role="alert">
          <span className="ms" aria-hidden="true">
            warning
          </span>
          <span>
            This address may have a typo. Did you mean <strong>{typo}</strong>? If so, the email can&apos;t reach you.
            {onChangeEmail ? (
              <>
                {" "}
                <button type="button" onClick={onChangeEmail}>
                  Fix my email
                </button>
              </>
            ) : null}
          </span>
        </p>
      ) : null}

      <div className="ce-box">
        <p className="ce-box-title">No email after 5 minutes?</p>
        <ol className="ce-list">
          <li>
            <strong>Check the spelling of your email, letter by letter.</strong> Most missing emails are a small typo,
            like <em>gmial.com</em> instead of <em>gmail.com</em>, a missing letter, or an extra dot.
          </li>
          <li>
            Look in your <strong>Spam</strong>, <strong>Junk</strong> or <strong>Promotions</strong> folder.
          </li>
          <li>Wait a minute, then send it again below.</li>
        </ol>
        <div className="ce-actions">
          {canResend && email ? (
            <form action={resend}>
              <input type="hidden" name="email" value={email} />
              {next ? <input type="hidden" name="next" value={next} /> : null}
              <button type="submit" className="btn btn-line md" disabled={pending || state.sent}>
                <span className="ms" aria-hidden="true">
                  {state.sent ? "check" : "send"}
                </span>
                {pending ? "Sending…" : state.sent ? "Sent again" : "Send it again"}
              </button>
            </form>
          ) : null}
          {onChangeEmail ? (
            <button type="button" className="btn btn-line md" onClick={onChangeEmail}>
              <span className="ms" aria-hidden="true">
                edit
              </span>
              Use a different email
            </button>
          ) : null}
        </div>
        {state.error ? (
          <p className="ce-err" role="alert">
            {state.error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
