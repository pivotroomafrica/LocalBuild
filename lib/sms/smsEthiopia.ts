/**
 * Text messages through SMSEthiopia (smsethiopia.com).
 *
 * Current API (SMSEthiopia's site; the same call is used in other
 * production projects): POST https://smsethiopia.com/api/sms/send with the
 * API key in a `KEY` header and a JSON body
 *   { "msisdn": "251911234567", "text": "..." }
 * The key comes from the SMSEthiopia dashboard (Console -> API Keys); the
 * sender name and SMS package come from the campaign the key belongs to.
 * On the free test campaign, only numbers verified (whitelisted) in the
 * dashboard receive texts.
 *
 * Configuration (cPanel environment variables, never in code):
 *   SMSETHIOPIA_API_KEY   the API key (main method)
 *   SMSETHIOPIA_URL       optional; defaults to the send URL above
 * Older accounts given a username and password instead can set
 *   SMSETHIOPIA_URL, SMSETHIOPIA_USERNAME, SMSETHIOPIA_PASSWORD.
 */

export type SmsResult = { ok: true } | { ok: false; error: string };

const DEFAULT_URL = "https://smsethiopia.com/api/sms/send";

function settings() {
  const apiKey = process.env.SMSETHIOPIA_API_KEY?.trim();
  const url = process.env.SMSETHIOPIA_URL?.trim();
  const username = process.env.SMSETHIOPIA_USERNAME?.trim();
  const password = process.env.SMSETHIOPIA_PASSWORD?.trim();
  if (apiKey) return { mode: "key" as const, url: url || DEFAULT_URL, apiKey };
  if (url && username && password) return { mode: "login" as const, url, username, password };
  return null;
}

export function isSmsConfigured(): boolean {
  return settings() !== null;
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

/** A 2xx reply is success unless its body plainly says otherwise. */
function refused(body: Record<string, unknown> | null): boolean {
  if (!body) return false;
  return (
    body.sent === false ||
    body.success === false ||
    body.status === false ||
    (typeof body.status === "string" && /fail|error|invalid/i.test(body.status)) ||
    body.error != null ||
    body.error_code != null
  );
}

/** Plain-language hint for the admin test page. */
function hint(status: number): string {
  if (status === 401 || status === 403) return " Check the API key (Console → API Keys in SMSEthiopia).";
  if (status === 404) return " Check the send URL.";
  return " If you're on the free test package, only numbers verified in the SMSEthiopia dashboard receive texts.";
}

export async function sendSms(phone: string, text: string): Promise<SmsResult> {
  const config = settings();
  if (!config) return { ok: false, error: "SMSEthiopia isn't set up (add SMSETHIOPIA_API_KEY in cPanel)." };

  const local = toEthiopianLocal(phone);
  if (!local) return { ok: false, error: "Only Ethiopian (+251) numbers can get text messages." };

  const secret = config.mode === "key" ? config.apiKey : config.password;
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  let body: string;
  if (config.mode === "key") {
    // SMSEthiopia's docs name the header KEY (some say API_KEY): send both.
    headers.KEY = config.apiKey;
    headers.API_KEY = config.apiKey;
    body = JSON.stringify({ msisdn: `251${local}`, text });
  } else {
    body = JSON.stringify({ username: config.username, password: config.password, to: local, text });
  }

  try {
    const response = await fetch(config.url, { method: "POST", headers, body, signal: AbortSignal.timeout(15_000) });
    const raw = await response.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      /* not JSON */
    }
    if (!response.ok || refused(parsed)) {
      const detail = raw.slice(0, 300).split(secret).join("***");
      console.error("sms: SMSEthiopia refused", response.status, detail);
      return { ok: false, error: `SMSEthiopia replied ${response.status}: ${detail || "(empty)"}.${hint(response.status)}` };
    }
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("sms: SMSEthiopia unreachable", message);
    return { ok: false, error: `SMSEthiopia couldn't be reached: ${message}` };
  }
}
