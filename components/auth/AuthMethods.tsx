"use client";

import { AuthDivider, GoogleButton } from "@/components/auth/GoogleButton";
import { LinkedInButton } from "@/components/auth/LinkedInButton";

export type AuthMethod = "email" | "phone";

const METHOD_BUTTON =
  "flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-5 text-[15px] font-semibold text-[var(--color-text)] transition-colors hover:border-[var(--color-border-hover)] hover:bg-[var(--color-mist)]";

/**
 * The first screen of sign-in and sign-up: every way to continue, with the
 * email form only opening when "Continue with email" is chosen.
 */
export function AuthMethods({
  next,
  linkedin,
  phone,
  verb,
  onPick,
}: {
  next?: string;
  linkedin: boolean;
  phone: boolean;
  /** "Continue" (sign in) or "Sign up". */
  verb: "Continue" | "Sign up";
  onPick: (method: AuthMethod) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <GoogleButton next={next} label={`${verb} with Google`} />
      {linkedin ? <LinkedInButton next={next} label={`${verb} with LinkedIn`} /> : null}
      {phone ? (
        <button type="button" className={METHOD_BUTTON} onClick={() => onPick("phone")}>
          <span className="ms" aria-hidden="true" style={{ fontSize: 20 }}>
            smartphone
          </span>
          {verb} with phone
        </button>
      ) : null}
      <AuthDivider />
      <button type="button" className={METHOD_BUTTON} onClick={() => onPick("email")}>
        <span className="ms" aria-hidden="true" style={{ fontSize: 20 }}>
          mail
        </span>
        {verb} with email
      </button>
    </div>
  );
}

/** "← Other options": back to the list of ways to continue. */
export function BackToMethods({ onBack }: { onBack: () => void }) {
  return (
    <button type="button" className="auth-back" onClick={onBack}>
      <span className="ms" aria-hidden="true">
        arrow_back
      </span>
      Other options
    </button>
  );
}
