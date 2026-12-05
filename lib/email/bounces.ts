import { createHmac, timingSafeEqual } from "node:crypto";
import { createServiceRoleClient } from "@/lib/supabase/service";

/**
 * Bounce tracking: Resend tells us (by webhook) when an email to an
 * address can't be delivered. Most of these are typos in the address,
 * often before the @, which nothing can spot in advance.
 */

const TOLERANCE_SECONDS = 5 * 60;

/**
 * Resend signs webhooks the Standard Webhooks / Svix way: HMAC-SHA256 of
 * "<id>.<timestamp>.<raw body>" keyed with the base64 secret after
 * "whsec_", sent as one or more space-separated "v1,<base64>" values.
 */
export function verifyResendSignature(
  rawBody: string,
  headers: { id: string | null; timestamp: string | null; signature: string | null },
  secret: string | undefined,
): boolean {
  if (!secret || !headers.id || !headers.timestamp || !headers.signature) return false;
  const timestamp = Number(headers.timestamp);
  if (!Number.isFinite(timestamp)) return false;
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > TOLERANCE_SECONDS) return false;

  let key: Buffer;
  try {
    key = Buffer.from(secret.startsWith("whsec_") ? secret.slice(6) : secret, "base64");
  } catch {
    return false;
  }
  const expected = createHmac("sha256", key).update(`${headers.id}.${timestamp}.${rawBody}`).digest("base64");
  const expectedBytes = Buffer.from(expected);
  return headers.signature.split(" ").some((part) => {
    const [version, value] = part.split(",", 2);
    if (version !== "v1" || !value) return false;
    const given = Buffer.from(value);
    return given.length === expectedBytes.length && timingSafeEqual(given, expectedBytes);
  });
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
