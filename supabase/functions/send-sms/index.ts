// Supabase Auth "Send SMS" hook, running inside Supabase (Edge Function).
//
// Supabase makes the 6-digit sign-in code and calls this function, which
// texts it through SMSEthiopia. Running here, next to Supabase, means the
// call never has to pass the web host's firewall (which blocked it when
// the hook pointed at pivotroom.africa/api/hooks/send-sms).
//
// Secrets (Supabase -> Edge Functions -> Secrets):
//   SEND_SMS_HOOK_SECRET   the "v1,whsec_..." secret of the Send SMS hook
//   SMSETHIOPIA_API_KEY    SMSEthiopia dashboard -> Console -> API Keys
//   SMSETHIOPIA_URL        optional, defaults to the send URL below
// The code itself is never logged.

const DEFAULT_URL = "https://smsethiopia.com/api/sms/send";
const TOLERANCE_SECONDS = 5 * 60;

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

function bytesToBase64(bytes: ArrayBuffer): string {
  let binary = "";
  for (const b of new Uint8Array(bytes)) binary += String.fromCharCode(b);
  return btoa(binary);
}

/** Standard Webhooks signature check (what Supabase hooks use). */
async function verify(body: string, headers: Headers, secrets: string | undefined): Promise<boolean> {
  const id = headers.get("webhook-id");
  const timestamp = headers.get("webhook-timestamp");
  const signature = headers.get("webhook-signature");
  if (!secrets || !id || !timestamp || !signature) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > TOLERANCE_SECONDS) return false;

  const given = signature
    .split(" ")
    .map((part) => part.split(","))
    .filter(([version, value]) => version === "v1" && value)
    .map(([, value]) => value);

  for (const raw of secrets.split("|")) {
    const secret = raw.trim().replace(/^v1,/, "").replace(/^whsec_/, "");
    if (!secret) continue;
    const key = await crypto.subtle.importKey("raw", base64ToBytes(secret), { name: "HMAC", hash: "SHA-256" }, false, [
      "sign",
    ]);
    const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${ts}.${body}`));
    const expected = bytesToBase64(mac);
    if (given.some((value) => value.length === expected.length && value === expected)) return true;
  }
  return false;
}

/** "+251911234567", "251911234567" or "0911234567" -> "911234567". */
function ethiopianLocal(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  const local = digits.startsWith("251") ? digits.slice(3) : digits.startsWith("0") ? digits.slice(1) : digits;
  return /^[79]\d{8}$/.test(local) ? local : null;
}

function hookError(status: number, message: string) {
  return new Response(JSON.stringify({ error: { http_code: status, message } }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return hookError(405, "Method not allowed");
  const body = await req.text();
  if (!(await verify(body, req.headers, Deno.env.get("SEND_SMS_HOOK_SECRET")))) {
    console.warn("send-sms: invalid or missing signature");
    return hookError(401, "Invalid signature");
  }

  let payload: { user?: { phone?: string }; sms?: { otp?: string } };
  try {
    payload = JSON.parse(body);
  } catch {
    return hookError(400, "Invalid JSON");
  }
  const otp = payload.sms?.otp ?? "";
  const local = ethiopianLocal(payload.user?.phone ?? "");
  if (!/^\d{4,10}$/.test(otp)) return hookError(400, "Missing code");
  if (!local) return hookError(400, "Only Ethiopian (+251) numbers can get text messages.");

  const apiKey = Deno.env.get("SMSETHIOPIA_API_KEY")?.trim();
  if (!apiKey) return hookError(500, "SMSETHIOPIA_API_KEY is not set");

  try {
    const response = await fetch(Deno.env.get("SMSETHIOPIA_URL")?.trim() || DEFAULT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", KEY: apiKey, API_KEY: apiKey },
      body: JSON.stringify({ msisdn: `251${local}`, text: `${otp} is your Pivotroom code. Don't share it with anyone.` }),
      signal: AbortSignal.timeout(12_000),
    });
    const raw = await response.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      /* not JSON */
    }
    const refused =
      parsed != null &&
      (parsed.sent === false ||
        parsed.success === false ||
        parsed.status === false ||
        (typeof parsed.status === "string" && /fail|error|invalid/i.test(parsed.status)) ||
        parsed.error != null ||
        parsed.error_code != null);
    if (!response.ok || refused) {
      const detail = raw.slice(0, 300).split(apiKey).join("***");
      console.error("send-sms: SMSEthiopia refused", response.status, detail);
      return hookError(502, `SMSEthiopia replied ${response.status}: ${detail}`);
    }
    // SMSEthiopia's reply (never the code or key), so a text that was
    // accepted but never arrived can be traced in the function logs.
    console.log("send-sms: SMSEthiopia accepted", response.status, raw.slice(0, 300).split(apiKey).join("***").split(otp).join("******"));
    return new Response("{}", { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    console.error("send-sms: SMSEthiopia unreachable", String(error));
    return hookError(502, "SMSEthiopia couldn't be reached");
  }
});
