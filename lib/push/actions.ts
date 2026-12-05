"use server";

import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { isPushConfigured } from "./config";
import { sendPushToUser } from "./send";
import { deviceFamily } from "./platform";

type Result = { error?: string; ok?: boolean };

type IncomingSubscription = { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };

/** Saves this device's push subscription for the signed-in user.
 * `installedApp`: subscribed from the installed app (072). Then browser
 * subscriptions of this person on the same kind of device are removed, so
 * one phone doesn't get every notification twice (app and browser). */
export async function savePushSubscriptionAction(
  sub: IncomingSubscription,
  userAgent: string,
  installedApp = false,
): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in first." };

  const endpoint = typeof sub?.endpoint === "string" ? sub.endpoint : "";
  const p256dh = typeof sub?.keys?.p256dh === "string" ? sub.keys.p256dh : "";
  const auth = typeof sub?.keys?.auth === "string" ? sub.keys.auth : "";
  if (!endpoint.startsWith("https://") || endpoint.length > 2000 || !p256dh || !auth) {
    return { error: "That device couldn't be set up for notifications." };
  }

  // A device belongs to whoever is signed in on it now: the same device
  // re-subscribing, or after someone else used it, replaces its old row
  // whoever it belonged to (a person can't delete another's row, so this
  // uses the service role).
  try {
    await createServiceRoleClient().from("push_subscriptions").delete().eq("endpoint", endpoint);
  } catch {
    await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  }
  const { error } = await supabase.from("push_subscriptions").insert({
    user_id: user.id,
    endpoint,
    p256dh: p256dh.slice(0, 200),
    auth: auth.slice(0, 100),
    user_agent: userAgent.slice(0, 400) || null,
    installed_app: installedApp,
  });
  if (error) {
    console.error("savePushSubscriptionAction:", error.message);
    return { error: "Notifications couldn't be turned on. Please try again." };
  }
  if (installedApp) {
    const family = deviceFamily(userAgent);
    const { data: others } = await supabase
      .from("push_subscriptions")
      .select("id, user_agent")
      .eq("user_id", user.id)
      .eq("installed_app", false);
    const stale = (others ?? []).filter((row) => deviceFamily(row.user_agent) === family).map((row) => row.id);
    if (stale.length > 0) await supabase.from("push_subscriptions").delete().in("id", stale);
  }
  return { ok: true };
}

/** Removes this device's subscription. */
export async function removePushSubscriptionAction(endpoint: string): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !endpoint) return { ok: true };
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint).eq("user_id", user.id);
  return { ok: true };
}

/** Sends a test notification to the signed-in user's devices. */
export async function sendTestPushAction(): Promise<Result> {
  if (!isPushConfigured()) return { error: "Notifications aren't set up on the server yet." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in first." };
  const sent = await sendPushToUser(user.id, {
    title: "Notifications are on",
    body: "This is how Pivotroom will tell you about bookings, changes and reminders.",
    url: "/dashboard",
    tag: "test",
  });
  return sent > 0 ? { ok: true } : { error: "We couldn't reach this device. Try turning notifications off and on again." };
}

/**
 * Run when the site opens on a device with notifications allowed: if this
 * device's subscription belongs to a different account than the one
 * signed in now, it is removed, so one person's notifications (an
 * admin's above all) never reach a device someone else is using.
 * Returns foreign: true so the browser also drops its subscription.
 */
export async function checkPushOwnerAction(endpoint: string): Promise<{ foreign?: boolean; mine?: boolean }> {
  if (typeof endpoint !== "string" || !endpoint.startsWith("https://") || endpoint.length > 2000) return {};
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return {};
  try {
    const service = createServiceRoleClient();
    const { data: row } = await service.from("push_subscriptions").select("id, user_id").eq("endpoint", endpoint).maybeSingle();
    if (!row) return {};
    if (row.user_id === user.id) return { mine: true };
    await service.from("push_subscriptions").delete().eq("id", row.id);
    return { foreign: true };
  } catch (error) {
    console.error("checkPushOwnerAction:", error instanceof Error ? error.message : error);
    return {};
  }
}
