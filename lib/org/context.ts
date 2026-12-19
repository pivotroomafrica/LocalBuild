import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Which company workspace the person is currently in (Pivotroom v3). */
export const ORG_COOKIE = "pr-org";

export type OrgSummary = {
  id: string;
  name: string;
  slug: string;
  role: "owner" | "admin" | "member";
  verificationStatus: string;
  logoPath: string | null;
};

export type OrgContext = {
  userId: string;
  fullName: string;
  orgs: OrgSummary[];
  current: OrgSummary | null;
  /** Companies joined just now from pending invites (shown once). */
  joinedNow: string[];
};

/**
 * The signed-in person's companies, picking up any invites waiting for
 * their confirmed email/phone first. Memoized per request. Returns null
 * when nobody is signed in.
 */
export const getOrgContext = cache(async (): Promise<OrgContext | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: joined } = await supabase.rpc("claim_my_org_invites");
  const [{ data: rows }, { data: profile }] = await Promise.all([
    supabase.rpc("my_organizations"),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
  ]);

  const orgs: OrgSummary[] = (rows ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    role: (["owner", "admin", "member"].includes(row.role) ? row.role : "member") as OrgSummary["role"],
    verificationStatus: row.verification_status,
    logoPath: row.logo_path,
  }));
  const wanted = (await cookies()).get(ORG_COOKIE)?.value;
  const current = orgs.find((org) => org.id === wanted) ?? orgs[0] ?? null;

  return {
    userId: user.id,
    fullName: profile?.full_name?.trim() || user.email || "",
    orgs,
    current,
    joinedNow: Array.isArray(joined) ? joined.filter((name): name is string => typeof name === "string") : [],
  };
});

/** For pages inside the company app: signed in AND in a company. */
export async function requireOrg(): Promise<OrgContext & { current: OrgSummary }> {
  const context = await getOrgContext();
  if (!context) redirect("/auth/login?next=/app");
  if (!context.current) redirect("/app/onboarding");
  return context as OrgContext & { current: OrgSummary };
}

export const canManageOrg = (org: OrgSummary) => org.role === "owner" || org.role === "admin";
