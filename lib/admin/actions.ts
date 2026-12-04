"use server";

import { readNames } from "@/lib/auth/names";
import { revalidatePath } from "next/cache";
import { invalidatePublicExperts } from "@/lib/public/cached";
import { createClient } from "@/lib/supabase/server";
import { requireAdminForAction } from "@/lib/admin/data";
import { getExpertApplicationDataById, getMissingRequiredFields } from "@/lib/expert/data";
import { validateReviewMessage } from "@/lib/validation/expert";
import { HIDEABLE_FIELDS, parseExpertiseFields, parseIdentityFields, parseResponseTime } from "@/lib/expert/profileFields";
import { syncExpertCategories } from "@/lib/expert/categorySync";
import { notifyExpertOutcome } from "@/lib/notify/account";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { kickJobs } from "@/lib/jobs/inProcess";

export type AdminActionState = {
  error?: string;
  success?: boolean;
};

const GENERIC_ERROR = "We couldn't complete that action. Please try again.";
const STALE_STATE_ERROR =
  "This application's status changed since the page loaded. Refresh to see its current status.";

function revalidateExpertPages(expertProfileId: string) {
  // Every admin expert-state change can affect what the public directory
  // and profile pages show (publish/unpublish/suspend/restore).
  invalidatePublicExperts();
  revalidatePath("/admin/experts");
  revalidatePath(`/admin/experts/${expertProfileId}`);
  // Path-based, not user-scoped -- safe to call unconditionally, and
  // necessary so the applicant's own Overview page reflects the new
  // status on next load.
  revalidatePath("/expert/application");
}

/**
 * Request Changes: submitted -> changes_requested. Requires a non-empty
 * message (validated here AND by expert_review_message_required_check in
 * the database -- two independent layers, same rule). The `.eq(
 * "application_status", "submitted")` in the WHERE clause is the
 * optimistic-concurrency check spec section 39 requires: if another
 * admin already acted on this application between page load and this
 * click, zero rows match and the caller gets a clear "state changed"
 * message instead of a silent no-op or a confusing generic error.
 */
export async function requestChangesAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const expertProfileId = String(formData.get("expert_profile_id") ?? "");
  if (!expertProfileId) return { error: GENERIC_ERROR };

  const message = validateReviewMessage(String(formData.get("message") ?? ""));
  if (!message.valid) return { error: message.error };

  const { data, error } = await supabase
    .from("expert_profiles")
    .update({ application_status: "changes_requested", review_message: message.value })
    .eq("id", expertProfileId)
    .eq("application_status", "submitted")
    .select("id, user_id, updated_at");

  if (error) return { error: GENERIC_ERROR };
  if (!data || data.length === 0) return { error: STALE_STATE_ERROR };

  notifyExpertOutcome(data[0].user_id, "changes_requested", message.value, `${expertProfileId}:${data[0].updated_at}`);
  revalidateExpertPages(expertProfileId);
  return { success: true };
}

/** Reject: submitted -> rejected. Terminal for V1. Requires a non-empty
 * reason, stored in the same review_message column as Request Changes
 * (spec: one current review message, no separate internal-notes system). */
export async function rejectApplicationAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const expertProfileId = String(formData.get("expert_profile_id") ?? "");
  if (!expertProfileId) return { error: GENERIC_ERROR };

  const message = validateReviewMessage(String(formData.get("message") ?? ""));
  if (!message.valid) return { error: message.error };

  const { data, error } = await supabase
    .from("expert_profiles")
    .update({ application_status: "rejected", review_message: message.value })
    .eq("id", expertProfileId)
    .eq("application_status", "submitted")
    .select("id, user_id");

  if (error) return { error: GENERIC_ERROR };
  if (!data || data.length === 0) return { error: STALE_STATE_ERROR };

  notifyExpertOutcome(data[0].user_id, "rejected", message.value, expertProfileId);
  revalidateExpertPages(expertProfileId);
  return { success: true };
}

/**
 * Approve: submitted -> approved, profile_status -> ready (never
 * published -- approval and publication are separate actions, spec
 * section 24). Re-runs the exact same completeness check submission
 * itself uses (getMissingRequiredFields) against a fresh server-side read
 * of the application -- the admin UI's own checklist display is never
 * trusted as the actual gate, per spec section 25 ("do NOT trust the
 * Overview checklist alone").
 */
export async function approveApplicationAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const expertProfileId = String(formData.get("expert_profile_id") ?? "");
  if (!expertProfileId) return { error: GENERIC_ERROR };

  const applicationData = await getExpertApplicationDataById(supabase, expertProfileId);
  if (!applicationData) return { error: "Application not found." };

  const missingFields = getMissingRequiredFields(applicationData);
  if (missingFields.length > 0) {
    return {
      error: `Cannot approve: this application is still missing ${missingFields.join(", ")}.`,
    };
  }

  const { data, error } = await supabase
    .from("expert_profiles")
    .update({ application_status: "approved", profile_status: "ready" })
    .eq("id", expertProfileId)
    .eq("application_status", "submitted")
    .select("id, user_id");

  if (error) return { error: GENERIC_ERROR };
  if (!data || data.length === 0) return { error: STALE_STATE_ERROR };

  notifyExpertOutcome(data[0].user_id, "approved", null, expertProfileId);
  revalidateExpertPages(expertProfileId);
  return { success: true };
}

/**
 * Publish: approved+ready -> approved+published. Re-validates
 * publish-readiness server-side (approved, profile complete, >=1
 * category, >=1 enabled duration, >=1 format, a slug -- every
 * expert_profiles row already has a slug from creation) rather than
 * trusting that the admin detail page's display of this data is still
 * accurate.
 */
export async function publishExpertAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const expertProfileId = String(formData.get("expert_profile_id") ?? "");
  if (!expertProfileId) return { error: GENERIC_ERROR };

  const applicationData = await getExpertApplicationDataById(supabase, expertProfileId);
  if (!applicationData) return { error: "Application not found." };

  if (applicationData.expertProfile.application_status !== "approved") {
    return { error: STALE_STATE_ERROR };
  }

  const missingFields = getMissingRequiredFields(applicationData);
  if (missingFields.length > 0) {
    return {
      error: `Cannot publish: this profile is still missing ${missingFields.join(", ")}.`,
    };
  }
  if (applicationData.categoryIds.length === 0) {
    return { error: "Cannot publish: select at least one expertise category first." };
  }
  const activeOfferings = applicationData.sessionOfferings.filter((o) => o.is_active);
  if (activeOfferings.length === 0) {
    return { error: "Cannot publish: at least one active session duration is required." };
  }
  if (!applicationData.expertProfile.online_enabled && !applicationData.expertProfile.in_person_enabled) {
    return { error: "Cannot publish: at least one session format (online or in person) is required." };
  }
  if (!applicationData.expertProfile.slug) {
    return { error: "Cannot publish: this profile has no public URL slug." };
  }
  // A live profile with no open times can't be booked. Read with the
  // service role: availability rows are the expert's own (RLS).
  const service = createServiceRoleClient();
  const today = new Date().toISOString().slice(0, 10);
  // Any of the three kinds counts: same weekdays every week (the monthly
  // plan, 060), same dates every month, or an upcoming specific date.
  const [{ count: weeklyCount }, { count: ruleCount }, { count: oneOffCount }] = await Promise.all([
    service
      .from("expert_weekly_availability_rules")
      .select("id", { count: "exact", head: true })
      .eq("expert_profile_id", expertProfileId),
    service
      .from("expert_monthly_availability_rules")
      .select("id", { count: "exact", head: true })
      .eq("expert_profile_id", expertProfileId),
    service
      .from("expert_one_off_availability")
      .select("id", { count: "exact", head: true })
      .eq("expert_profile_id", expertProfileId)
      .gte("available_date", today),
  ]);
  if (!weeklyCount && !ruleCount && !oneOffCount) {
    return { error: "Cannot publish yet: the expert hasn't set any hours clients can book. Ask them to add availability first." };
  }

  const { data, error } = await supabase
    .from("expert_profiles")
    .update({ profile_status: "published" })
    .eq("id", expertProfileId)
    .eq("application_status", "approved")
    .eq("profile_status", "ready")
    .select("id, user_id");

  if (error) return { error: GENERIC_ERROR };
  if (!data || data.length === 0) return { error: STALE_STATE_ERROR };

  notifyExpertOutcome(data[0].user_id, "published", null, expertProfileId);

  revalidateExpertPages(expertProfileId);
  revalidatePath("/experts");
  revalidatePath(`/experts/${applicationData.expertProfile.slug}`);
  return { success: true };
}

/** Unpublish: published -> ready. Disappears from the public directory
 * and profile page immediately (both are backed by views filtered to
 * profile_status = 'published'). Application stays approved -- this is a
 * visibility toggle, not a re-review. */
export async function unpublishExpertAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const expertProfileId = String(formData.get("expert_profile_id") ?? "");
  if (!expertProfileId) return { error: GENERIC_ERROR };

  const { data: current } = await supabase
    .from("expert_profiles")
    .select("slug")
    .eq("id", expertProfileId)
    .maybeSingle();

  const { data, error } = await supabase
    .from("expert_profiles")
    .update({ profile_status: "ready" })
    .eq("id", expertProfileId)
    .eq("application_status", "approved")
    .eq("profile_status", "published")
    .select("id");

  if (error) return { error: GENERIC_ERROR };
  if (!data || data.length === 0) return { error: STALE_STATE_ERROR };

  revalidateExpertPages(expertProfileId);
  revalidatePath("/experts");
  if (current?.slug) revalidatePath(`/experts/${current.slug}`);
  return { success: true };
}

/** Suspend: ready or published -> suspended. Minimal operational safety
 * control (spec section 27) -- disappears from public immediately if it
 * was published. Only reachable once an application has been approved. */
export async function suspendExpertAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const expertProfileId = String(formData.get("expert_profile_id") ?? "");
  if (!expertProfileId) return { error: GENERIC_ERROR };

  const { data: current } = await supabase
    .from("expert_profiles")
    .select("slug, profile_status")
    .eq("id", expertProfileId)
    .maybeSingle();

  if (!current || (current.profile_status !== "ready" && current.profile_status !== "published")) {
    return { error: STALE_STATE_ERROR };
  }

  const { data, error } = await supabase
    .from("expert_profiles")
    .update({ profile_status: "suspended" })
    .eq("id", expertProfileId)
    .eq("application_status", "approved")
    .eq("profile_status", current.profile_status)
    .select("id");

  if (error) return { error: GENERIC_ERROR };
  if (!data || data.length === 0) return { error: STALE_STATE_ERROR };

  revalidateExpertPages(expertProfileId);
  revalidatePath("/experts");
  if (current.slug) revalidatePath(`/experts/${current.slug}`);
  return { success: true };
}

/**
 * Admin "Release Reservation" (pre-next-phase repair, spec section 6) --
 * terminates a stuck/rejected held/awaiting_payment booking so the slot
 * opens immediately. admin_release_booking_reservation() (041) re-checks
 * is_admin() and the booking's current status internally; never usable
 * on a confirmed session, and payment history is left untouched.
 */
export async function adminReleaseBookingReservationAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const bookingId = String(formData.get("booking_id") ?? "");
  const bookingReference = String(formData.get("booking_reference") ?? "");
  if (!bookingId) return { error: GENERIC_ERROR };

  const { error } = await supabase.rpc("admin_release_booking_reservation", { p_booking_id: bookingId });
  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("not an active reservation") || message.includes("booking not found")) {
      return { error: error.message };
    }
    return { error: GENERIC_ERROR };
  }

  revalidatePath("/admin/bookings");
  if (bookingReference) revalidatePath(`/admin/bookings/${bookingReference}`);
  revalidatePath("/admin/payments");
  return { success: true };
}

/** Restore: suspended -> ready. The reverse of Suspend -- without this,
 * suspending a profile would be a one-way dead end, which is not
 * "minimal operational safety," it's a trap. Does not republish by
 * itself: a restored profile goes back to Ready, and Publish is a
 * separate, deliberate action, same as the original approve -> publish
 * split. */
export async function restoreExpertAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const expertProfileId = String(formData.get("expert_profile_id") ?? "");
  if (!expertProfileId) return { error: GENERIC_ERROR };

  const { data, error } = await supabase
    .from("expert_profiles")
    .update({ profile_status: "ready" })
    .eq("id", expertProfileId)
    .eq("application_status", "approved")
    .eq("profile_status", "suspended")
    .select("id");

  if (error) return { error: GENERIC_ERROR };
  if (!data || data.length === 0) return { error: STALE_STATE_ERROR };

  revalidateExpertPages(expertProfileId);
  return { success: true };
}

/**
 * Phase 9 (spec section 33) -- retries one FAILED integration_jobs row.
 * admin_retry_integration_job() (044) itself re-checks is_admin() and
 * status = 'failed' server-side regardless of what this action assumes;
 * a job that isn't currently failed (already retried by someone else,
 * already completed) is a safe no-op there, not an error here.
 */
export async function adminRetryIntegrationJobAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const jobId = String(formData.get("job_id") ?? "");
  const bookingReference = String(formData.get("booking_reference") ?? "");
  if (!jobId) return { error: GENERIC_ERROR };

  const { error } = await supabase.rpc("admin_retry_integration_job", { p_job_id: jobId });
  if (error) return { error: GENERIC_ERROR };

  if (bookingReference) revalidatePath(`/admin/bookings/${bookingReference}`);
  return { success: true };
}

/**
 * Phase 9 (spec section 10) -- controlled backfill for a booking
 * confirmed before Phase 9 shipped. Explicit, one booking at a time;
 * admin_backfill_booking_integrations() (044) itself re-checks is_admin()
 * and booking_status = 'confirmed'.
 */
export async function adminBackfillBookingIntegrationsAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const bookingId = String(formData.get("booking_id") ?? "");
  const bookingReference = String(formData.get("booking_reference") ?? "");
  if (!bookingId) return { error: GENERIC_ERROR };

  const { error } = await supabase.rpc("admin_backfill_booking_integrations", { p_booking_id: bookingId });
  if (error) return { error: error.message.includes("confirmed") ? error.message : GENERIC_ERROR };

  if (bookingReference) revalidatePath(`/admin/bookings/${bookingReference}`);
  return { success: true };
}

/**
 * Phase 10 (spec sections 4, 16-19) -- admin override/fallback reschedule,
 * bypassing the customer's own 24-hour cutoff. admin_reschedule_booking()
 * (045) itself re-checks is_admin() and booking_status = 'confirmed', and
 * can NEVER bypass double-booking protection -- the same exclusion
 * constraints original booking uses still apply. A mandatory reason is
 * required and stored in the same append-only booking_reschedules audit
 * trail as a customer-initiated reschedule.
 */
export async function adminRescheduleBookingAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const bookingReference = String(formData.get("booking_reference") ?? "");
  const newStartAt = String(formData.get("new_start_at") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!bookingReference || !newStartAt || !reason) {
    return { error: "A new time and a reason are both required." };
  }

  const { error } = await supabase.rpc("admin_reschedule_booking", {
    p_booking_reference: bookingReference,
    p_new_start_at: newStartAt,
    p_reason: reason,
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (
      message.includes("booking not found") ||
      message.includes("not confirmed") ||
      message.includes("no longer available") ||
      message.includes("just taken") ||
      message.includes("reason")
    ) {
      return { error: error.message };
    }
    return { error: GENERIC_ERROR };
  }

  kickJobs();
  revalidatePath(`/admin/bookings/${bookingReference}`);
  revalidatePath("/admin/bookings");
  return { success: true };
}

/**
 * Phase 10 (spec sections 4, 16-19) -- admin override/fallback
 * cancellation, bypassing the customer's own 24-hour cutoff.
 * admin_cancel_booking() (045) itself re-checks is_admin() and
 * booking_status = 'confirmed'. Does NOT touch payment_status or issue any
 * refund -- only sets the same objective financial_followup_required
 * boolean a customer/expert cancellation would.
 */
export async function adminCancelBookingAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const bookingReference = String(formData.get("booking_reference") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!bookingReference || !reason) return { error: "A reason is required." };

  const { error } = await supabase.rpc("admin_cancel_booking", {
    p_booking_reference: bookingReference,
    p_reason: reason,
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("booking not found") || message.includes("not confirmed") || message.includes("reason")) {
      return { error: error.message };
    }
    return { error: GENERIC_ERROR };
  }

  kickJobs();
  revalidatePath(`/admin/bookings/${bookingReference}`);
  revalidatePath("/admin/bookings");
  return { success: true };
}

/**
 * Admin edit of an expert's public details: the same onboarding questions
 * the expert answers (parseIdentityFields / parseExpertiseFields), so an
 * admin can tidy wording, fix a typo or change areas before approving or
 * publishing. Works in any status; a published profile updates at once.
 */
export async function adminSaveExpertProfileAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const expertProfileId = String(formData.get("expert_profile_id") ?? "");
  if (!expertProfileId) return { error: GENERIC_ERROR };

  const identity = parseIdentityFields(formData);
  if (!identity.ok) return { error: identity.error };
  const expertise = parseExpertiseFields(formData);
  if (!expertise.ok) return { error: expertise.error };
  const responseTime = parseResponseTime(formData);
  if (!responseTime.ok) return { error: responseTime.error };

  const categoryError = await syncExpertCategories(
    supabase,
    expertProfileId,
    formData.getAll("category_ids").map(String),
  );
  if (categoryError) return { error: categoryError };

  const { data, error } = await supabase
    .from("expert_profiles")
    .update({ ...identity.update, ...expertise.update, ...responseTime.update })
    .eq("id", expertProfileId)
    .select("slug, user_id");
  if (error) return { error: GENERIC_ERROR };
  if (!data || data.length === 0) return { error: "Expert not found." };

  // The name lives on the expert's account profile (admin policy, 053).
  if (formData.has("first_name")) {
    const names = readNames(formData);
    if ("error" in names) return { error: names.error.replace("your", "their") };
    const { error: nameError } = await supabase.from("profiles").update(names).eq("id", data[0].user_id);
    if (nameError) return { error: GENERIC_ERROR };
  }

  revalidateExpertPages(expertProfileId);
  revalidatePath(`/experts/${data[0].slug}`);
  return { success: true };
}

/**
 * Chooses which details the public profile, directory, reviews and
 * matching show. Ticked = shown; everything unticked is stored in
 * hidden_fields, which only admins can change (050) and every public read
 * function masks (050b).
 */
export async function adminSetExpertVisibilityAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const expertProfileId = String(formData.get("expert_profile_id") ?? "");
  if (!expertProfileId) return { error: GENERIC_ERROR };

  const shown = new Set(formData.getAll("shown").map(String));
  const hidden = HIDEABLE_FIELDS.map((field) => field.key).filter((key) => !shown.has(key));

  const { data, error } = await supabase
    .from("expert_profiles")
    .update({ hidden_fields: hidden })
    .eq("id", expertProfileId)
    .select("slug");
  if (error) return { error: GENERIC_ERROR };
  if (!data || data.length === 0) return { error: "Expert not found." };

  revalidateExpertPages(expertProfileId);
  revalidatePath(`/experts/${data[0].slug}`);
  return { success: true };
}

/**
 * Admin: remove an expert's photo (e.g. they'd rather not show one). The
 * file is deleted and their profile shows the branded initials tile.
 */
export async function adminRemoveExpertPhotoAction(expertProfileId: string): Promise<AdminActionState> {
  const supabase = await createClient();
  const auth = await requireAdminForAction(supabase);
  if (!auth.ok) return { error: auth.error };

  const { data: expert } = await supabase
    .from("expert_profiles")
    .select("profile_image_path")
    .eq("id", expertProfileId)
    .maybeSingle();
  if (!expert) return { error: "Expert not found." };

  // The admin check above passed; the service client deletes the file
  // (it sits in the expert's own storage folder) and clears the path.
  let service;
  try {
    service = createServiceRoleClient();
  } catch {
    return { error: "Photo removal isn't configured on the server (service key missing)." };
  }
  if (expert.profile_image_path) {
    await service.storage.from("expert-profile-images").remove([expert.profile_image_path]);
  }
  const { error } = await service
    .from("expert_profiles")
    .update({ profile_image_path: null })
    .eq("id", expertProfileId);
  if (error) return { error: "We couldn't remove the photo. Please try again." };

  revalidateExpertPages(expertProfileId);
  invalidatePublicExperts();
  return { success: true };
}
