import { NextResponse, type NextRequest } from "next/server";
import { verifyStandardWebhook, webhookHeaders } from "@/lib/webhooks/standard";
import { sendSms } from "@/lib/sms/smsEthiopia";

/**
 * Supabase Auth "Send SMS" hook: Supabase makes the 6-digit sign-in code
 * and calls this to deliver it; we text it through SMS Ethiopia.
 * Authenticated by Supabase's signature (SEND_SMS_HOOK_SECRET, the
 * "v1,whsec_..." secret shown when the hook is set up). The code itself
 * is never logged.
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  if (!verifyStandardWebhook(rawBody, webhookHeaders(request.headers), process.env.SEND_SMS_HOOK_SECRET)) {
    console.warn("send-sms hook: invalid or missing signature");
    return hookError(401, "Invalid signature");
  }

  let payload: { user?: { phone?: string }; sms?: { otp?: string } };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return hookError(400, "Invalid JSON");
  }
  const phone = payload.user?.phone ?? "";
  const otp = payload.sms?.otp ?? "";
  if (!phone || !/^\d{4,10}$/.test(otp)) return hookError(400, "Missing phone or code");

  const result = await sendSms(phone, `${otp} is your Pivotroom code. Don't share it with anyone.`);
  if (!result.ok) return hookError(502, result.error);
  return NextResponse.json({});
}

/** The error shape Supabase Auth expects from a hook. */
function hookError(status: number, message: string) {
  return NextResponse.json({ error: { http_code: status, message } }, { status });
}
