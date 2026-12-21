import "server-only";

import { createServiceRoleClient } from "@/lib/supabase/service";
import type { OpenAIJsonResult } from "./openai";

/**
 * One row in interest_ai_requests per AI call (or skipped call). These rows
 * are the company's AI fair-use meter (org_ai_allowance, migration 087) and
 * the cost report, so every AI feature logs through here. Never throws.
 */
export async function logAiUsage(
  userId: string,
  orgId: string | null,
  outcome: string,
  result?: OpenAIJsonResult<unknown>,
): Promise<void> {
  try {
    const service = createServiceRoleClient();
    const { error } = await service.from("interest_ai_requests").insert({
      user_id: userId,
      org_id: orgId,
      outcome,
      model: result?.model ?? null,
      input_tokens: result?.ok ? result.inputTokens : null,
      output_tokens: result?.ok ? result.outputTokens : null,
      estimated_cost_usd: result?.ok ? result.costUsd : null,
    });
    if (error) console.error(`logAiUsage(${outcome}): ${error.message}`);
  } catch (error) {
    console.error(`logAiUsage(${outcome}): no service client`, error);
  }
}

/** AI calls a company made since `sinceIso` with the given outcome. */
export async function countAiUsage(orgId: string, outcome: string, sinceIso: string): Promise<number | null> {
  try {
    const service = createServiceRoleClient();
    const { count, error } = await service
      .from("interest_ai_requests")
      .select("id", { count: "exact", head: true })
      .eq("org_id", orgId)
      .eq("outcome", outcome)
      .gte("created_at", sinceIso);
    return error ? null : (count ?? 0);
  } catch {
    return null;
  }
}
