import { NextResponse, type NextRequest } from "next/server";
import { verifyResendSignature } from "@/lib/email/bounces";
import { createServiceRoleClient } from "@/lib/supabase/service";

/**
 * Resend webhook: records emails that couldn't be delivered (073), so the
 * site can tell people their address may be misspelt. Authenticated by
 * Resend's signature only (RESEND_WEBHOOK_SECRET); the raw body is read
 * before parsing because the signature covers those exact bytes.
 *
 * Subscribe it in Resend to: email.bounced, email.failed,
 * email.suppressed, email.complained and email.delivered.
 */

type ResendEvent = {
  type?: string;
  data?: {
    email_id?: string;
    to?: string[] | string;
    subject?: string;
    bounce?: { type?: string; subType?: string; message?: string };
    failed?: { reason?: string };
    suppressed?: { type?: string; message?: string };
  };
};

const FAILURES: Record<string, "bounced" | "failed" | "suppressed" | "complained"> = {
  "email.bounced": "bounced",
  "email.failed": "failed",
  "email.suppressed": "suppressed",
  "email.complained": "complained",
};

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const ok = verifyResendSignature(
    rawBody,
    {
      id: request.headers.get("svix-id") ?? request.headers.get("webhook-id"),
      timestamp: request.headers.get("svix-timestamp") ?? request.headers.get("webhook-timestamp"),
      signature: request.headers.get("svix-signature") ?? request.headers.get("webhook-signature"),
    },
    process.env.RESEND_WEBHOOK_SECRET,
  );
  if (!ok) {
    console.warn("Resend webhook: invalid or missing signature");
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let event: ResendEvent;
  try {
    event = JSON.parse(rawBody) as ResendEvent;
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const recipients = (Array.isArray(event.data?.to) ? event.data.to : [event.data?.to])
    .filter((value): value is string => typeof value === "string" && value.includes("@"))
    .map((value) => value.trim().toLowerCase().slice(0, 254));
  if (!event.type || recipients.length === 0) return NextResponse.json({ ok: true });

  let supabase;
  try {
    supabase = createServiceRoleClient();
  } catch {
    return NextResponse.json({ error: "not configured" }, { status: 500 });
  }

  // A later successful delivery means the address works: clear old failures.
  if (event.type === "email.delivered") {
    await supabase
      .from("email_bounces")
      .update({ resolved_at: new Date().toISOString() })
      .in("email", recipients)
      .is("resolved_at", null);
    return NextResponse.json({ ok: true });
  }

  const kind = FAILURES[event.type];
  if (!kind) return NextResponse.json({ ok: true });

  const data = event.data ?? {};
  const reason =
    data.bounce?.message ?? data.failed?.reason ?? data.suppressed?.message ?? (kind === "complained" ? "Marked as spam" : null);
  const rows = recipients.map((email) => ({
    email,
    event: kind,
    bounce_type: data.bounce?.type ?? data.suppressed?.type ?? null,
    bounce_subtype: data.bounce?.subType ?? null,
    reason: reason ? reason.slice(0, 500) : null,
    subject: data.subject ? data.subject.slice(0, 200) : null,
    resend_email_id: data.email_id ?? null,
  }));
  const { error } = await supabase
    .from("email_bounces")
    .upsert(rows, { onConflict: "resend_email_id,event,email", ignoreDuplicates: true });
  if (error) {
    console.error("Resend webhook: insert failed", error.message);
    // 500 so Resend retries later.
    return NextResponse.json({ error: "store failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
