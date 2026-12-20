import { createServiceRoleClient } from "@/lib/supabase/service";
import { getChapaClient } from "@/lib/chapa/factory";
import { getChapaMode } from "@/lib/chapa/config";

export const PLAN_TX_PREFIX = "PR-PL-";

export function isPlanTxRef(txRef: string): boolean {
  return txRef.startsWith(PLAN_TX_PREFIX);
}

export type PlanFinalizeOutcome = {
  status: string;
  orgId: string | null;
  newlyPaid: boolean;
  error?: string;
};

/**
 * Plan orders' equivalent of verifyAndFinalizeChapaTransaction: always asks
 * Chapa's Verify API itself (never trusts a callback's own status), then
 * hands the verified facts to finalize_plan_order() (081, service_role
 * only), which checks amount, currency and tx_ref before applying the plan.
 * Idempotent: calling it again for the same tx_ref gives the same result.
 */
export async function verifyAndFinalizePlanOrder(txRef: string): Promise<PlanFinalizeOutcome> {
  const verify = await getChapaClient().verifyTransaction(txRef);
  if (!verify.ok) return { status: "initiated", orgId: null, newlyPaid: false, error: verify.error };

  const mode = getChapaMode();
  const { data, error } = await createServiceRoleClient().rpc("finalize_plan_order", {
    p_tx_ref: txRef,
    p_verified_status: verify.status,
    p_verified_amount: verify.amount ? Number(verify.amount) : null,
    p_verified_currency: verify.currency ?? null,
    p_verified_tx_ref: verify.txRef ?? undefined,
    p_provider_reference: verify.reference ?? undefined,
    p_provider_mode: mode === "mock" ? "test" : mode,
  });
  if (error || !data || data.length === 0) {
    return { status: "initiated", orgId: null, newlyPaid: false, error: error?.message ?? "finalize_plan_order returned no row." };
  }
  return { status: data[0].final_status, orgId: data[0].org_id, newlyPaid: data[0].newly_paid };
}
