"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { describeSupabaseError } from "@/lib/supabase/errors";
import { requireAdminForAction } from "@/lib/admin/data";

/** Company verification (085): TIN + business licence, reviewed by a
 * Pivotroom admin. The licence is stored privately by the server. */

export type VerifyFormState = { error?: string; ok?: string };

const BUCKET = "company-licences";
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"];

function cleanName(name: string): string {
  return name.trim().slice(-80).replace(/[^a-zA-Z0-9.\-_]/g, "_") || "licence";
}

function friendly(error: { message?: string; code?: string } | null): string {
  if (error?.code === "22023" && error.message) return error.message;
  if (error?.code === "42501") return "Only the owner or an admin of the company can do this.";
  return "That didn't work. Please try again.";
}

export async function requestVerificationAction(_prev: VerifyFormState, formData: FormData): Promise<VerifyFormState> {
  const orgId = String(formData.get("org") ?? "");
  const tin = String(formData.get("tin") ?? "").replace(/\D/g, "");
  const file = formData.get("licence");
  if (!/^\d{10}$/.test(tin)) return { error: "A TIN has 10 digits." };
  if (!(file instanceof File) || file.size === 0) return { error: "Add a photo or PDF of your business licence." };
  if (!TYPES.includes(file.type)) return { error: "Use a JPG, PNG, WebP or PDF file." };
  if (file.size > MAX_BYTES) return { error: "That file is over 5 MB. Please choose a smaller one." };

  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_org_admin", { p_org: orgId });
  if (!isAdmin) return { error: "Only the owner or an admin of the company can do this." };

  let service;
  try {
    service = createServiceRoleClient();
  } catch {
    return { error: "Uploads aren't set up on the server yet. Please try again later." };
  }
  const path = `${orgId}/${randomUUID()}-${cleanName(file.name)}`;
  const { error: uploadError } = await service.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (uploadError) {
    console.error("requestVerificationAction upload:", uploadError.message);
    return { error: "We couldn't upload the file. Please try again." };
  }

  const { error } = await supabase.rpc("request_org_verification", { p_org: orgId, p_tin: tin, p_licence_path: path });
  if (error) {
    await service.storage.from(BUCKET).remove([path]);
    console.error(`requestVerificationAction: ${describeSupabaseError(error)}`);
    return { error: friendly(error) };
  }
  revalidatePath("/app/settings");
  return { ok: "Sent. We usually check within one working day and will let you know." };
}

/** Pivotroom admin: approve or decline. */
export async function reviewVerificationAction(formData: FormData) {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return;
  const org = String(formData.get("org") ?? "");
  const approve = formData.get("decision") === "approve";
  const note = String(formData.get("note") ?? "").slice(0, 500);
  const { error } = await supabase.rpc("admin_review_org_verification", { p_org: org, p_approve: approve, p_note: note });
  if (error) console.error(`reviewVerificationAction: ${describeSupabaseError(error)}`);
  revalidatePath("/admin/verification");
  revalidatePath("/admin/companies");
}
