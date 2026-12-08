"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { readNames } from "@/lib/auth/names";
import { validatePhone } from "@/lib/validation/profile";
import { temporaryPassword } from "./password";

/**
 * Admin: account managers (075). A manager is created with a temporary
 * password the admin hands over; on first sign-in they must choose their
 * own (app_metadata.must_change_password, which only the server can set).
 */

export type CreateManagerState = {
  error?: string;
  created?: { name: string; email: string; password: string };
  /** The email already has an account: offer to switch manager access on. */
  existing?: { id: string; name: string; email: string; isManager: boolean };
};
export type ManagerActionState = { error?: string; password?: string; done?: string };

async function requireAdmin() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_admin");
  return data === true;
}

export async function createManagerAction(_prev: CreateManagerState, formData: FormData): Promise<CreateManagerState> {
  if (!(await requireAdmin())) return { error: "Only admins can add account managers." };
  const names = readNames(formData);
  if ("error" in names) return { error: names.error };
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  const phoneRaw = String(formData.get("phone") ?? "");
  const phone = phoneRaw.trim() ? validatePhone(phoneRaw) : null;
  if (phone && !phone.valid) return { error: phone.error };

  const password = temporaryPassword();
  let service;
  try {
    service = createServiceRoleClient();
  } catch {
    return { error: "The server isn't fully set up (service key missing)." };
  }
  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { ...names, phone: phone?.value ?? null, terms_accepted: true },
    app_metadata: { must_change_password: true },
  });
  if (error || !data.user) {
    if (/already|registered|exists/i.test(error?.message ?? "")) {
      const found = await findUserByEmail(service, email);
      if (found) {
        const { data: profile } = await service.from("profiles").select("full_name, role").eq("id", found).maybeSingle();
        if (profile?.role === "admin") return { error: "That email belongs to an admin, who can already do everything a manager can." };
        return {
          existing: { id: found, name: profile?.full_name ?? email, email, isManager: profile?.role === "manager" },
        };
      }
      return { error: "An account with this email already exists." };
    }
    return { error: "The account couldn't be created. Please try again." };
  }
  const { error: roleError } = await service.from("profiles").update({ role: "manager" }).eq("id", data.user.id);
  if (roleError) {
    await service.auth.admin.deleteUser(data.user.id);
    return { error: "The account couldn't be set up as a manager. Please try again." };
  }
  revalidatePath("/admin/managers");
  return { created: { name: names.full_name, email, password } };
}

/** The account id for an email (the auth admin API has no lookup by
 * email, so this pages through users; fine at Pivotroom's size). */
async function findUserByEmail(service: ReturnType<typeof createServiceRoleClient>, email: string): Promise<string | null> {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await service.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return null;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit.id;
    if (data.users.length < 1000) return null;
  }
  return null;
}

export type AccessState = { error?: string; on?: boolean };

/**
 * The switch: gives an existing account (client or expert) account-manager
 * access, or takes it away. They keep their own password and everything
 * else on their account; experts they enrolled stay linked to them.
 */
export async function setManagerAccessAction(_prev: AccessState, formData: FormData): Promise<AccessState> {
  if (!(await requireAdmin())) return { error: "Only admins can do this." };
  const id = String(formData.get("id") ?? "");
  const on = formData.get("on") === "1";
  let service;
  try {
    service = createServiceRoleClient();
  } catch {
    return { error: "The server isn't fully set up (service key missing)." };
  }
  const { data: profile } = await service.from("profiles").select("role").eq("id", id).maybeSingle();
  if (!profile) return { error: "That account wasn't found." };
  if (profile.role === "admin") return { error: "Admins already have full access." };
  const { error } = await service.from("profiles").update({ role: on ? "manager" : "customer" }).eq("id", id);
  if (error) return { error: "That didn't work. Please try again." };
  revalidatePath("/admin/managers");
  revalidatePath(`/admin/people/${id}`);
  return { on };
}

async function managerOrError(id: string) {
  const service = createServiceRoleClient();
  const { data } = await service.from("profiles").select("id, role").eq("id", id).maybeSingle();
  return data?.role === "manager" ? service : null;
}

/** A new temporary password; they must change it again when they sign in. */
export async function resetManagerPasswordAction(_prev: ManagerActionState, formData: FormData): Promise<ManagerActionState> {
  if (!(await requireAdmin())) return { error: "Only admins can do this." };
  const id = String(formData.get("id") ?? "");
  const service = await managerOrError(id);
  if (!service) return { error: "That account manager wasn't found." };
  const password = temporaryPassword();
  const { error } = await service.auth.admin.updateUserById(id, {
    password,
    app_metadata: { must_change_password: true },
  });
  if (error) return { error: "The password couldn't be reset. Please try again." };
  return { password };
}

/** Pauses or restores a manager's access. Their enrolled experts stay. */
export async function setManagerActiveAction(_prev: ManagerActionState, formData: FormData): Promise<ManagerActionState> {
  if (!(await requireAdmin())) return { error: "Only admins can do this." };
  const id = String(formData.get("id") ?? "");
  const active = formData.get("active") === "1";
  const service = await managerOrError(id);
  if (!service) return { error: "That account manager wasn't found." };
  const { error } = await service.auth.admin.updateUserById(id, { ban_duration: active ? "none" : "876000h" });
  if (error) return { error: "That didn't work. Please try again." };
  await service.from("profiles").update({ account_status: active ? "active" : "suspended" }).eq("id", id);
  revalidatePath("/admin/managers");
  return { done: active ? "Access restored." : "Access paused." };
}
