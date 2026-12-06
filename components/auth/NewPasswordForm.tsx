"use client";

import { useActionState } from "react";
import { chooseNewPasswordAction, type NewPasswordState } from "@/lib/auth/newPassword";
import { TextField } from "@/components/ui/TextField";
import { Button } from "@/components/ui/Button";
import { FormMessage } from "@/components/ui/FormMessage";

export function NewPasswordForm() {
  const [state, action, pending] = useActionState<NewPasswordState, FormData>(chooseNewPasswordAction, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      {state.error ? <FormMessage variant="error">{state.error}</FormMessage> : null}
      <TextField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        hint="At least 8 characters"
        autoFocus
        required
      />
      <TextField label="Type it again" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
      <Button type="submit" isLoading={pending} loadingText="Saving…">
        Save and continue
      </Button>
    </form>
  );
}
