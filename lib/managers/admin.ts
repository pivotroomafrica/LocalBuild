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
    const taken = /already|registered|exists/i.test(error?.message ?? "");
    return { error: taken ? "An account with this email already exists." : "The account couldn't be created. Please try again." };
  }
  const { error: roleError } = await service.from("profiles").update({ role: "manager" }).eq("id", data.user.id);
  if (roleError) {
    await service.auth.admin.deleteUser(data.user.id);
    return { error: "The account couldn't be set up as a manager. Please try again." };
  }
  revalidatePath("/admin/managers");
  return { created: { name: names.full_name, email, password } };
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
