"use server";

import { createClient } from "@/lib/supabase/server";
import { isSmsConfigured, sendSms } from "./smsEthiopia";
import { validatePhone } from "@/lib/validation/profile";

export type TestSmsState = { ok?: boolean; error?: string };

/** Admin only: sends one test text through SMS Ethiopia. */
export async function sendTestSmsAction(_prev: TestSmsState, formData: FormData): Promise<TestSmsState> {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) return { error: "Only admins can send test messages." };
  if (!isSmsConfigured()) {
    return { error: "SMS Ethiopia isn't set up yet: add SMSETHIOPIA_URL, SMSETHIOPIA_USERNAME and SMSETHIOPIA_PASSWORD in cPanel." };
  }
  const phone = validatePhone(String(formData.get("phone") ?? ""));
  if (!phone.valid || !phone.value) return { error: "Enter a valid phone number." };
  const result = await sendSms(phone.value, "Pivotroom test message: SMS Ethiopia is working.");
  return result.ok ? { ok: true } : { error: result.error };
}
