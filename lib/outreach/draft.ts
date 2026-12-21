import "server-only";

import { openAIJson } from "@/lib/ai/openai";
import { countAiUsage, logAiUsage } from "@/lib/ai/usage";

/** AI-written first messages: at most this many per company per day. */
export const AI_DRAFTS_PER_DAY = 20;

export type DraftFacts = {
  fromPerson: string | null;
  fromCompany: string;
  toCompany: string;
  lookingFor: string | null;
  /** Extra facts the AI may use (needs, why it matched, what they offer). */
  extra: Record<string, unknown>;
};

/**
 * Writes the first message to another company with AI, or returns null when
 * AI isn't available (no key, daily cap reached, error, too short) so the
 * caller shows its plain template. Shared by outreach from opportunities
 * (086) and from search results (087).
 */
export async function writeOutreachDraft(userId: string, orgId: string, facts: DraftFacts): Promise<string | null> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const used = await countAiUsage(orgId, "outreach_ai", since);
  if (used === null || used >= AI_DRAFTS_PER_DAY) return null;

  const result = await openAIJson<{ message: string }>({
    system:
      "You write the first message from one Ethiopian company to another on a B2B network. Plain, polite, specific, 70-130 words, in English. " +
      "Say who is writing and what they are looking for, why the other company seems a fit (only from the facts given), and ask for a short call. " +
      "Never invent facts, numbers, prices or contact details. No subject line, no placeholders in brackets.",
    user: JSON.stringify({
      from_person: facts.fromPerson,
      from_company: facts.fromCompany,
      to_company: facts.toCompany,
      looking_for: facts.lookingFor,
      ...facts.extra,
    }),
    schemaName: "outreach_message",
    schema: {
      type: "object",
      properties: { message: { type: "string" } },
      required: ["message"],
      additionalProperties: false,
    },
    maxOutputTokens: 600,
  });
  if (!result.ok && result.reason === "no_key") return null;
  await logAiUsage(userId, orgId, result.ok ? "outreach_ai" : "outreach_fallback", result);
  const text = result.ok ? result.value.message.trim() : "";
  return text.length >= 20 ? text.slice(0, 2000) : null;
}
