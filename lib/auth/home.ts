import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/** Where a signed-in person lands when no specific page was asked for:
 * admins on the admin overview, account managers on their experts list, approved experts on their dashboard,
 * everyone else on their client dashboard. */
export async function homePathFor(supabase: SupabaseClient<Database>, userId: string): Promise<string> {
  const [{ data: profile }, { data: expert }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", userId).maybeSingle(),
    supabase.from("expert_profiles").select("application_status").eq("user_id", userId).maybeSingle(),
  ]);
  if (profile?.role === "admin") return "/admin";
  if (profile?.role === "manager") return "/manager";
  if (expert?.application_status === "approved") return "/expert/dashboard";
  return "/dashboard";
}

/**
 * A same-site path from a `next` parameter, or null when none was given or
 * it could lead off the site. Browsers treat "\\" like "/", so "/\\evil.com"
 * would become "//evil.com"; backslashes, spaces and control characters are
 * refused anywhere in the path, and so is a second leading slash.
 */
export function safeNext(value: unknown): string | null {
  const next = typeof value === "string" ? value.trim() : "";
  if (!next.startsWith("/") || next.startsWith("//")) return null;
  if (/[\\\s\u0000-\u001f\u007f]/.test(next)) return null;
  if (next.length > 512) return null;
  return next;
}
