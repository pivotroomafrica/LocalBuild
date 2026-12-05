import { verifyStandardWebhook, type WebhookHeaders } from "@/lib/webhooks/standard";
import { createServiceRoleClient } from "@/lib/supabase/service";

/**
 * Bounce tracking: Resend tells us (by webhook) when an email to an
 * address can't be delivered. Most of these are typos in the address,
 * often before the @, which nothing can spot in advance.
 */

/** Resend's signature check (Standard Webhooks; see lib/webhooks/standard.ts). */
export function verifyResendSignature(
  rawBody: string,
  headers: WebhookHeaders,
  secret: string | undefined,
): boolean {
  return verifyStandardWebhook(rawBody, headers, secret);
}

export type Bounce = { email: string; reason: string | null; at: string };

/** How far back a bounce still counts for "we couldn't deliver" messages. */
const RECENT_DAYS = 14;

/**
 * The latest unresolved, real delivery failure for this address, if any.
 * Temporary problems (a full mailbox, a slow server) are not counted.
 */
export async function findRecentBounce(email: string): Promise<Bounce | null> {
  const address = email.trim().toLowerCase();
  if (!address.includes("@")) return null;
  try {
    const supabase = createServiceRoleClient();
    const since = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const { data } = await supabase
      .from("email_bounces")
      .select("email, reason, bounce_type, event, created_at")
      .eq("email", address)
      .is("resolved_at", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(5);
    const hit = (data ?? []).find(
      (row) => row.event !== "bounced" || !row.bounce_type || !/transient/i.test(row.bounce_type),
    );
    return hit ? { email: hit.email, reason: hit.reason, at: hit.created_at } : null;
  } catch (error) {
    console.error("findRecentBounce", error instanceof Error ? error.message : error);
    return null;
  }
}
