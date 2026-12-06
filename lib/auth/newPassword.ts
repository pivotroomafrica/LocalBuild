"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { validatePassword } from "@/lib/validation/profile";
import { homePathFor } from "@/lib/auth/home";

export type NewPasswordState = { error?: string };

/**
 * First sign-in with a temporary password (account managers, 075): they
 * choose their own, then the server clears the "must change" flag.
 */
export async function chooseNewPasswordAction(_prev: NewPasswordState, formData: FormData): Promise<NewPasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const result = validatePassword(password);
  if (!result.valid) return { error: result.error };
  if (password !== confirm) return { error: "The two passwords don't match." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { error } = await supabase.auth.updateUser({ password: result.value });
  if (error) {
    return {
      error: /different|same/i.test(error.message)
        ? "Choose a password different from the temporary one."
        : "Your password couldn't be saved. Please try again.",
    };
  }
  try {
    await createServiceRoleClient().auth.admin.updateUserById(user.id, {
      app_metadata: { must_change_password: false },
    });
  } catch {
    return { error: "Your password was saved, but the server couldn't finish. Please try again." };
  }
  // A fresh session token without the old flag.
  await supabase.auth.refreshSession();
  revalidatePath("/", "layout");
  redirect(await homePathFor(supabase, user.id));
}
