import { createServiceRoleClient } from "@/lib/supabase/service";
import { sendPushToUser } from "@/lib/push/send";
import { isSmsConfigured, sendSms } from "@/lib/sms/smsEthiopia";

/**
 * Sends due app notifications (084): push for every due row, SMS where the
 * row carries one (plan ends tomorrow). The database claims each row once
 * (claim_due_pushes / claim_due_sms) and keeps quiet hours, so this can run
 * from every app process's job loop. Best effort: never throws.
 */
export async function dispatchNotifications(): Promise<{ pushed: number; texted: number }> {
  let pushed = 0;
  let texted = 0;
  try {
    const supabase = createServiceRoleClient();
    const { data: pushes } = await supabase.rpc("claim_due_pushes", { p_limit: 100 });
    for (const row of pushes ?? []) {
      const sent = await sendPushToUser(row.user_id, {
        title: row.title,
        body: row.body,
        url: row.url,
        tag: `pivotroom-${row.kind}`,
      });
      if (sent) pushed += 1;
    }
    if (isSmsConfigured()) {
      const { data: texts } = await supabase.rpc("claim_due_sms", { p_limit: 50 });
      for (const row of texts ?? []) {
        const result = await sendSms(row.sms_to, row.sms_text);
        if (result.ok) texted += 1;
        else console.error("notify: SMS not sent", result.error);
      }
    }
  } catch (error) {
    console.error("notify:", error instanceof Error ? error.message : error);
  }
  return { pushed, texted };
}
