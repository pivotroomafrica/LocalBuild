import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { WorkspaceShell } from "@/components/app/WorkspaceShell";

/** Account managers' area (075). Middleware checks the role first; this
 * is the second check, and the database functions check a third time. */
export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login?next=/manager");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "manager" && profile?.role !== "admin") notFound();
  return <WorkspaceShell area="manager">{children}</WorkspaceShell>;
}
