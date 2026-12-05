/**
 * Text messages through SMS Ethiopia. Their API (per their developer
 * examples, github.com/jaktechet/sms-ethiopia-developer-doc): a JSON POST
 * to the single-send URL given with the account:
 *   { "username": "...", "password": "...", "to": "9xxxxxxxxx", "text": "..." }
 *
 * Configuration (cPanel environment variables, never in code):
 *   SMSETHIOPIA_URL       the single-send URL from SMS Ethiopia
 *   SMSETHIOPIA_USERNAME  account username
 *   SMSETHIOPIA_PASSWORD  account password
 */

export type SmsResult = { ok: true } | { ok: false; error: string };

export function isSmsConfigured(): boolean {
  return Boolean(process.env.SMSETHIOPIA_URL && process.env.SMSETHIOPIA_USERNAME && process.env.SMSETHIOPIA_PASSWORD);
}

/** "+251911234567", "251911234567" or "0911234567" -> "911234567";
 * null for numbers outside Ethiopia. */
export function toEthiopianLocal(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  let local: string;
  if (digits.startsWith("251")) local = digits.slice(3);
  else if (digits.startsWith("0")) local = digits.slice(1);
  else local = digits;
  return /^[79]\d{8}$/.test(local) ? local : null;
}

export async function sendSms(phone: string, text: string): Promise<SmsResult> {
  const url = process.env.SMSETHIOPIA_URL;
  const username = process.env.SMSETHIOPIA_USERNAME;
  const password = process.env.SMSETHIOPIA_PASSWORD;
  if (!url || !username || !password) return { ok: false, error: "SMS Ethiopia isn't set up (SMSETHIOPIA_* settings)." };

  const to = toEthiopianLocal(phone);
  if (!to) return { ok: false, error: "Only Ethiopian (+251) numbers can get text messages." };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ username, password, to, text }),
      signal: AbortSignal.timeout(15_000),
    });
    const raw = await response.text();
    let body: Record<string, unknown> | null = null;
    try {
      body = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      /* not JSON */
    }
    // A 2xx is success unless the body plainly says otherwise.
    const saysFailed =
      body != null &&
      (body.success === false ||
        body.status === false ||
        (typeof body.status === "string" && /fail|error|invalid/i.test(body.status)) ||
        body.error != null);
    if (!response.ok || saysFailed) {
      const detail = raw.slice(0, 300).replace(password, "***");
      console.error("sms: SMS Ethiopia refused", response.status, detail);
      return { ok: false, error: `SMS Ethiopia replied ${response.status}: ${detail}` };
    }
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("sms: SMS Ethiopia unreachable", message);
    return { ok: false, error: `SMS Ethiopia couldn't be reached: ${message}` };
  }
}
