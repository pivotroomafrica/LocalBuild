import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout/AuthShell";
import { NewPasswordForm } from "@/components/auth/NewPasswordForm";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Choose your password — Pivotroom" };

/** Shown after signing in with a temporary password (account managers). */
export default async function NewPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");
  return (
    <AuthShell title="Choose your own password" subtitle="You signed in with a temporary password. Choose one only you know.">
      <NewPasswordForm />
    </AuthShell>
  );
}
