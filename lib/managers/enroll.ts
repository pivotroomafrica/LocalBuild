"use server";

import { cookies } from "next/headers";
import { createClient as createStatelessClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { readNames } from "@/lib/auth/names";
import { validatePhone } from "@/lib/validation/profile";
import { toEthiopianLocal } from "@/lib/sms/smsEthiopia";
import type { Database } from "@/types/database";
import { ACTING_COOKIE, RETURN_COOKIE, actingValue, readActing } from "./cookies";

/**
 * Assisted enrollment (075). An account manager adds an expert by phone:
 *   1. sendExpertCodeAction texts the expert a sign-in code.
 *   2. The expert reads it out; verifyExpertCodeAction checks it, records
 *      the expert as this manager's, and switches this browser into the
 *      expert's account so the manager can do the normal expert interview
 *      with them. The manager's own session is kept in an httpOnly cookie.
 *   3. returnToManagerAction switches back.
 * The expert's code is their consent each time; a manager can never open
 * an expert's account without it.
 */


export type EnrollState = {
  error?: string;
  /** The code was sent; the form now asks for it. */
  sentTo?: string;
  firstName?: string;
  lastName?: string;
  /** The session was switched: the browser loads this page in full. */
  goTo?: string;
};

/** A client that never touches this browser's cookies (the code is
 * checked without signing the manager out). */
function statelessClient() {
  return createStatelessClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

async function currentManager() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return profile?.role === "manager" || profile?.role === "admin" ? { supabase, user } : null;
}

function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("rate") || m.includes("security purposes") || m.includes("too many")) {
    return "Too many codes were sent to this number. Please wait a minute and try again.";
  }
  if (m.includes("expired") || m.includes("invalid") || m.includes("token")) {
    return "That code isn't right or has expired. Check it with the expert, or send a new one.";
  }
  return "We couldn't send a text to this number. Check the number and try again.";
}

/** True when this manager began enrolling this account (it was created by
 * their first code and not yet linked, e.g. when asking for a new code). */
async function startedBy(userId: string, managerId: string): Promise<boolean> {
  const { data } = await createServiceRoleClient().auth.admin.getUserById(userId);
  return data.user?.user_metadata?.enrolled_by_manager === managerId;
}

export async function sendExpertCodeAction(_prev: EnrollState, formData: FormData): Promise<EnrollState> {
  const manager = await currentManager();
  if (!manager) return { error: "Please sign in as an account manager." };

  const phoneResult = validatePhone(String(formData.get("phone") ?? ""));
  if (!phoneResult.valid || !phoneResult.value) return { error: "Enter the expert's phone number." };
  const phone = phoneResult.value;
  if (!toEthiopianLocal(phone)) return { error: "Enter an Ethiopian number (+251 9… or +251 7…)." };

  const service = createServiceRoleClient();
  // Someone already uses this number: only their own manager may continue.
  const { data: existing } = await service.from("profiles").select("id").eq("phone", phone).maybeSingle();
  let data: Record<string, unknown> | undefined;
  let firstName = "";
  let lastName = "";
  if (existing) {
    const { data: link } = await service
      .from("managed_experts")
      .select("manager_id")
      .eq("expert_user_id", existing.id)
      .maybeSingle();
    if (link ? link.manager_id !== manager.user.id : !(await startedBy(existing.id, manager.user.id))) {
      return { error: "This number already has a Pivotroom account. Ask our team if you need help with it." };
    }
  } else {
    const names = readNames(formData);
    if ("error" in names) return { error: names.error.replace("your", "the expert's") };
    if (formData.get("consent") !== "on") {
      return { error: "Please confirm the expert agrees to the Terms and Privacy Policy." };
    }
    data = { ...names, phone, terms_accepted: true, enrolled_by_manager: manager.user.id };
    firstName = names.first_name;
    lastName = names.last_name;
  }

  const { error } = await statelessClient().auth.signInWithOtp({
    phone,
    options: { shouldCreateUser: !existing, data, channel: "sms" },
  });
  if (error) return { error: friendly(error.message), firstName, lastName };
  return { sentTo: phone, firstName, lastName };
}

export async function verifyExpertCodeAction(_prev: EnrollState, formData: FormData): Promise<EnrollState> {
  const manager = await currentManager();
  if (!manager) return { error: "Please sign in as an account manager." };
  const phone = String(formData.get("phone") ?? "");
  const token = String(formData.get("code") ?? "").replace(/\D/g, "");
  if (!phone) return { error: "Please send a code first." };
  if (token.length < 6) return { error: "Enter the 6-digit code from the expert's phone.", sentTo: phone };

  const { data, error } = await statelessClient().auth.verifyOtp({ phone, token, type: "sms" });
  if (error || !data.session || !data.user) return { error: friendly(error?.message ?? "invalid"), sentTo: phone };
  const expertId = data.user.id;

  const service = createServiceRoleClient();
  const { data: link } = await service.from("managed_experts").select("manager_id").eq("expert_user_id", expertId).maybeSingle();
  if (link && link.manager_id !== manager.user.id) {
    return { error: "This expert is already enrolled by another account manager." };
  }
  if (!link && !(await startedBy(expertId, manager.user.id))) {
    return { error: "This number already has a Pivotroom account. Ask our team if you need help with it." };
  }
  if (!link) {
    const { error: linkError } = await service
      .from("managed_experts")
      .insert({ expert_user_id: expertId, manager_id: manager.user.id });
    if (linkError) return { error: "The expert couldn't be added. Please try again.", sentTo: phone };
  }

  // Keep the manager's own session so "Back to my account" can return.
  const {
    data: { session: managerSession },
  } = await manager.supabase.auth.getSession();
  if (!managerSession?.refresh_token) return { error: "Your session expired. Please sign in again." };
  const { data: expertProfile } = await service.from("profiles").select("full_name").eq("id", expertId).maybeSingle();

  const jar = await cookies();
  const secure = process.env.NODE_ENV === "production";
  jar.set(RETURN_COOKIE, managerSession.refresh_token, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 60 * 60 * 12 });
  jar.set(ACTING_COOKIE, actingValue(expertId, expertProfile?.full_name ?? "the expert"), {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  // Switch this browser into the expert's account for the interview.
  const { error: switchError } = await manager.supabase.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
  if (switchError) return { error: "Couldn't open the expert's profile. Please try again.", sentTo: phone };
  // No revalidatePath: the browser loads the interview in full next.
  return { goTo: "/expert/onboarding" };
}

/** Leaves the expert's account and signs the manager back in. Returns
 * the page to load in full (see ReturnToManagerButton). */
export async function returnToManagerAction(): Promise<string> {
  const jar = await cookies();
  const refreshToken = jar.get(RETURN_COOKIE)?.value;
  const acting = readActing(jar.get(ACTING_COOKIE)?.value);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  jar.delete(RETURN_COOKIE);
  jar.delete(ACTING_COOKIE);
  // Only the expert being filled in can switch back to the manager:
  // anyone else signed in on this browser keeps their own account.
  if (!user || !acting || acting.expertId !== user.id) return user ? "/" : "/auth/login";
  await supabase.auth.signOut({ scope: "local" });
  if (refreshToken) {
    const { error } = await supabase.auth.refreshSession({ refresh_token: refreshToken });
    if (!error) return "/manager";
  }
  return "/auth/login?next=/manager";
}
