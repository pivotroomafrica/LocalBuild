"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { describeSupabaseError } from "@/lib/supabase/errors";
import { toEthiopianLocal } from "@/lib/sms/smsEthiopia";
import { ORG_COOKIE } from "@/lib/org/context";

export type OrgFormState = { error?: string; ok?: string; goTo?: string };

const SIZE_RANGES = ["1-10", "11-50", "51-200", "201-1000", "1000+"];
const GENERIC = "That didn't work. Please try again.";

/** Database errors raised on purpose (errcode 22023) carry a message meant
 * for people; anything else gets the generic line. */
function friendly(error: { message?: string; code?: string } | null): string {
  if (error?.code === "22023" && error.message) return error.message;
  return GENERIC;
}

function text(formData: FormData, key: string, max: number): string {
  return String(formData.get(key) ?? "")
    .trim()
    .slice(0, max);
}

async function setCurrentOrg(orgId: string) {
  const secure = process.env.NODE_ENV === "production";
  (await cookies()).set(ORG_COOKIE, orgId, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

/** Creates a company with the signed-in person as owner, then opens it. */
export async function createOrganizationAction(_prev: OrgFormState, formData: FormData): Promise<OrgFormState> {
  const name = text(formData, "name", 150);
  if (name.length < 2) return { error: "Enter your company's name." };
  const size = text(formData, "size_range", 20);
  const website = text(formData, "website", 300);
  if (website && !/^(https?:\/\/)?[^\s.]+\.[^\s]{2,}$/i.test(website)) {
    return { error: "That website doesn't look right. Check it, or leave it empty." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_organization", {
    p_name: name,
    p_industry: text(formData, "industry", 100) || undefined,
    p_size_range: SIZE_RANGES.includes(size) ? size : undefined,
    p_country: text(formData, "country", 100) || undefined,
    p_city: text(formData, "city", 100) || undefined,
    p_website: website || undefined,
  });
  if (error || !data) {
    console.error(`createOrganizationAction: ${describeSupabaseError(error)}`);
    return { error: friendly(error) };
  }
  await setCurrentOrg(data);
  return { goTo: "/app" };
}

/** Switches the workspace shown in the app (only to one the person is in). */
export async function switchOrgAction(formData: FormData) {
  const orgId = String(formData.get("org") ?? "");
  const supabase = await createClient();
  const { data: orgs } = await supabase.rpc("my_organizations");
  if ((orgs ?? []).some((org) => org.id === orgId)) await setCurrentOrg(orgId);
  revalidatePath("/app", "layout");
}

/** Adds a teammate who already has an account, or leaves an invite. */
export async function inviteMemberAction(_prev: OrgFormState, formData: FormData): Promise<OrgFormState> {
  const orgId = String(formData.get("org") ?? "");
  const contact = text(formData, "contact", 200);
  const role = formData.get("role") === "admin" ? "admin" : "member";
  if (!contact) return { error: "Enter an email address or an Ethiopian phone number." };

  let email: string | undefined;
  let phone: string | undefined;
  if (contact.includes("@")) {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact)) return { error: "That email doesn't look right." };
    email = contact.toLowerCase();
  } else {
    const local = toEthiopianLocal(contact);
    if (!local) return { error: "Use an email, or an Ethiopian phone number (09… or 07…)." };
    phone = `251${local}`;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("org_add_or_invite", {
    p_org: orgId,
    p_email: email,
    p_phone: phone,
    p_role: role,
  });
  if (error) {
    console.error(`inviteMemberAction: ${describeSupabaseError(error)}`);
    return { error: error.code === "42501" ? "Only the owner or an admin can add people." : friendly(error) };
  }
  revalidatePath("/app/team");
  const messages: Record<string, string> = {
    added: `${contact} already has a Pivotroom account, so they're in your team now.`,
    invited: `Invite saved. ${contact} joins your team as soon as they sign in to Pivotroom with it.`,
    already_member: `${contact} is already in your team.`,
    already_invited: `${contact} is already invited.`,
  };
  return { ok: messages[data ?? ""] ?? "Done." };
}

export async function removeMemberAction(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("org_remove_member", {
    p_org: String(formData.get("org") ?? ""),
    p_user: String(formData.get("user") ?? ""),
  });
  if (error) console.error(`removeMemberAction: ${describeSupabaseError(error)}`);
  revalidatePath("/app/team");
}

export async function revokeInviteAction(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("org_revoke_invite", { p_invite: String(formData.get("invite") ?? "") });
  if (error) console.error(`revokeInviteAction: ${describeSupabaseError(error)}`);
  revalidatePath("/app/team");
}

/** Owner/admin edits the company profile (RLS + column grants enforce it). */
export async function updateOrganizationAction(_prev: OrgFormState, formData: FormData): Promise<OrgFormState> {
  const orgId = String(formData.get("org") ?? "");
  const name = text(formData, "name", 150);
  if (name.length < 2) return { error: "Enter your company's name." };
  const size = text(formData, "size_range", 20);
  const list = (key: string) =>
    text(formData, key, 1000)
      .split(/\n|,/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 12)
      .map((item) => item.slice(0, 80));

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organizations")
    .update({
      name,
      industry: text(formData, "industry", 100) || null,
      size_range: SIZE_RANGES.includes(size) ? size : null,
      country: text(formData, "country", 100) || null,
      city: text(formData, "city", 100) || null,
      website: text(formData, "website", 300) || null,
      description: text(formData, "description", 2000) || null,
      offers: list("offers"),
      needs: list("needs"),
      company_type: text(formData, "company_type", 60) || null,
      products_services: list("products_services"),
      regions_served: list("regions_served"),
    })
    .eq("id", orgId)
    .select("id");
  if (error || !data?.length) {
    if (error) console.error(`updateOrganizationAction: ${describeSupabaseError(error)}`);
    return { error: error ? friendly(error) : "Only the owner or an admin can edit the company." };
  }
  revalidatePath("/app", "layout");
  return { ok: "Saved." };
}
