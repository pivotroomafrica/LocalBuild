"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org/context";
import { getChapaClient } from "@/lib/chapa/factory";
import { getAppUrl, getChapaMode, isChapaConfigured } from "@/lib/chapa/config";
import { PLAN_INFO, PERIOD_LABEL, isPaidPlan, isPeriod } from "./plans";

export type BillingFormState = { error?: string; ok?: string; goTo?: string };

const GENERIC = "We couldn't start the payment. Please try again.";

/** Only messages migration 081 wrote for people (errcode 22023) are shown. */
function safe(message: string | undefined): string {
  if (!message) return GENERIC;
  const known = ["owner or admins", "Choose a plan", "Choose how to pay", "waiting for our confirmation", "reference from your bank", "can't be changed"];
  return known.some((k) => message.includes(k)) ? message : GENERIC;
}

function splitName(fullName: string): { firstName: string; lastName: string } {
  const t = fullName.trim();
  const i = t.indexOf(" ");
  if (i === -1) return { firstName: t || "Customer", lastName: "Pivotroom" };
  return { firstName: t.slice(0, i), lastName: t.slice(i + 1) };
}

/**
 * Starts paying for a plan. Chapa: creates the order, initializes the
 * transaction with the order's tx_ref and sends the browser to Chapa's own
 * checkout page. Bank transfer: creates the order so the billing page can
 * show the transfer code and the reference form.
 */
export async function startPlanPaymentAction(_prev: BillingFormState, formData: FormData): Promise<BillingFormState> {
  const plan = formData.get("plan");
  const period = formData.get("period");
  const method = formData.get("method");
  if (!isPaidPlan(plan) || !isPeriod(period)) return { error: "Choose a plan and a period." };
  if (method !== "chapa" && method !== "bank") return { error: "Choose how to pay." };

  const context = await getOrgContext();
  const org = context?.current;
  if (!context || !org) return { error: "You must be logged in to do that." };
  if (org.role === "member") return { error: "Only your company's owner or admins can pay for a plan." };

  let appUrl = "";
  if (method === "chapa") {
    if (!isChapaConfigured()) return { error: "Paying with Chapa isn't available right now. Please pay by bank transfer." };
    try {
      appUrl = getAppUrl();
    } catch {
      return { error: "Paying with Chapa isn't available right now. Please pay by bank transfer." };
    }
  }

  const supabase = await createClient();
  const mode = getChapaMode();
  const { data: order, error } = await supabase
    .rpc("create_plan_order", {
      p_org: org.id,
      p_plan: plan,
      p_period: period,
      p_method: method,
      p_provider_mode: mode === "mock" ? "test" : mode,
    })
    .maybeSingle();
  if (error || !order) return { error: safe(error?.message) };

  if (method === "bank") {
    revalidatePath("/app/billing");
    return { goTo: `/app/billing?order=${encodeURIComponent(order.order_id)}` };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("full_name, phone").eq("id", context.userId).maybeSingle();
  const { firstName, lastName } = splitName(profile?.full_name ?? context.fullName ?? "");
  const digits = (profile?.phone ?? "").replace(/[^\d+]/g, "");

  const init = await getChapaClient().initializeTransaction({
    amount: Number(order.amount).toFixed(2),
    currency: order.currency,
    email: user?.email ?? "",
    firstName,
    lastName,
    phoneNumber: /^\+?\d{7,15}$/.test(digits) ? digits : undefined,
    txRef: order.tx_ref,
    callbackUrl: `${appUrl}/api/payments/chapa/webhook`,
    returnUrl: `${appUrl}/app/billing?tx_ref=${encodeURIComponent(order.tx_ref)}`,
    title: "Pivotroom",
    description: `${PLAN_INFO[plan].name} plan, ${PERIOD_LABEL[period]}`,
  });
  if (!init.ok) {
    await supabase.rpc("mark_plan_order_failed", { p_order: order.order_id, p_reason: "initialization_failed" });
    console.error("startPlanPaymentAction: Chapa initialize failed", init.error);
    return { error: GENERIC };
  }
  return { goTo: init.checkoutUrl };
}

/** Bank transfer: the customer tells us their transfer reference. */
export async function submitBankReferenceAction(_prev: BillingFormState, formData: FormData): Promise<BillingFormState> {
  const orderId = String(formData.get("order") ?? "");
  const reference = String(formData.get("reference") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_plan_bank_reference", { p_order: orderId, p_reference: reference });
  if (error) return { error: safe(error.message) };
  revalidatePath("/app/billing");
  return { ok: "Thank you. We'll check the transfer and update your plan, usually within one working day." };
}

/** Pivotroom admins: confirm or reject a bank transfer / payment under review. */
export async function reviewPlanOrderAction(formData: FormData): Promise<void> {
  const orderId = String(formData.get("order") ?? "");
  const approve = formData.get("decision") === "approve";
  const note = String(formData.get("note") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_review_plan_order", { p_order: orderId, p_approve: approve, p_note: note });
  if (error) console.error("reviewPlanOrderAction failed", error.message);
  revalidatePath("/admin/plans");
}
