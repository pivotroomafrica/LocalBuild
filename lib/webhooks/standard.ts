import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Standard Webhooks (https://www.standardwebhooks.com/) signature check,
 * used by Resend (bounces) and Supabase Auth hooks (send SMS): an
 * HMAC-SHA256 of "<id>.<timestamp>.<raw body>" keyed with the base64
 * secret, sent as space-separated "v1,<base64>" values.
 *
 * `secrets` accepts "whsec_..." or Supabase's "v1,whsec_..." form, and
 * several secrets separated by "|" (key rotation).
 */
const TOLERANCE_SECONDS = 5 * 60;

export type WebhookHeaders = { id: string | null; timestamp: string | null; signature: string | null };

export function webhookHeaders(headers: Headers): WebhookHeaders {
  return {
    id: headers.get("webhook-id") ?? headers.get("svix-id"),
    timestamp: headers.get("webhook-timestamp") ?? headers.get("svix-timestamp"),
    signature: headers.get("webhook-signature") ?? headers.get("svix-signature"),
  };
}

export function verifyStandardWebhook(rawBody: string, headers: WebhookHeaders, secrets: string | undefined): boolean {
  if (!secrets || !headers.id || !headers.timestamp || !headers.signature) return false;
  const timestamp = Number(headers.timestamp);
  if (!Number.isFinite(timestamp)) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - timestamp) > TOLERANCE_SECONDS) return false;

  const given = headers.signature
    .split(" ")
    .map((part) => part.split(",", 2))
    .filter(([version, value]) => version === "v1" && value)
    .map(([, value]) => Buffer.from(value));

  return secrets
    .split("|")
    .map((secret) => secret.trim().replace(/^v1,/, "").replace(/^whsec_/, ""))
    .filter(Boolean)
    .some((secret) => {
      const expected = Buffer.from(
        createHmac("sha256", Buffer.from(secret, "base64"))
          .update(`${headers.id}.${timestamp}.${rawBody}`)
          .digest("base64"),
      );
      return given.some((value) => value.length === expected.length && timingSafeEqual(value, expected));
    });
}
