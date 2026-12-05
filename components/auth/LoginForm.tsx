"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signInAction, type AuthActionState } from "@/lib/auth/actions";
import { TextField } from "@/components/ui/TextField";
import { Button } from "@/components/ui/Button";
import { FormMessage } from "@/components/ui/FormMessage";
import { AuthMethods, BackToMethods, type AuthMethod } from "@/components/auth/AuthMethods";
import { PhoneAuth } from "@/components/auth/PhoneAuth";

const initialState: AuthActionState = {};

/** Sign in: first the ways to continue (Google, LinkedIn and phone when
 * switched on in Supabase, then email); the email form opens only when
 * "Continue with email" is chosen. */
export function LoginForm({ linkedin = false, phone = false }: { linkedin?: boolean; phone?: boolean }) {
  const searchParams = useSearchParams();
  // Empty = go to the person's own dashboard after signing in.
  const next = searchParams.get("next") ?? "";
  const justReset = searchParams.get("reset") === "success";

  const [state, formAction, isPending] = useActionState(signInAction, initialState);
  // Straight to the email form after a password reset or ?method=email.
  const [method, setMethod] = useState<AuthMethod | null>(
    justReset || searchParams.get("method") === "email" ? "email" : null,
  );

  const signupHref =
    next ? `/auth/signup?next=${encodeURIComponent(next)}` : "/auth/signup";

  const signupLine = (
    <p className="text-center text-sm text-[var(--color-text-muted)]">
      Don&apos;t have an account?{" "}
      <Link href={signupHref} className="font-medium text-[var(--color-accent)] hover:underline">
        Sign up
      </Link>
    </p>
  );

  if (method === null) {
    return (
      <div className="flex flex-col gap-5">
        <AuthMethods next={next || undefined} linkedin={linkedin} phone={phone} verb="Continue" onPick={setMethod} />
        {signupLine}
      </div>
    );
  }

  if (method === "phone") {
    return (
      <div className="flex flex-col gap-4">
        <BackToMethods onBack={() => setMethod(null)} />
        <PhoneAuth mode="login" next={next || undefined} />
        {signupLine}
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <BackToMethods onBack={() => setMethod(null)} />

      {justReset ? (
        <FormMessage variant="success">Your password has been updated. Log in below.</FormMessage>
      ) : null}
      {state.error ? <FormMessage variant="error">{state.error}</FormMessage> : null}

      <input type="hidden" name="next" value={next} />

      <TextField label="Email" name="email" type="email" autoComplete="email" autoFocus required />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />

      <div className="-mt-2 text-right">
        <Link
          href="/auth/forgot-password"
          className="text-sm text-[var(--color-accent)] hover:underline"
        >
          Forgot password?
        </Link>
      </div>

      <Button type="submit" isLoading={isPending} loadingText="Signing in…">
        Sign in
      </Button>

      {signupLine}
    </form>
  );
}
