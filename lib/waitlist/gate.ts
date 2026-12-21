import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Waitlist mode (070): while platform_settings.waitlist_mode is on, every
 * request outside OPEN_PREFIXES is served the /waitlist page instead
 * (a server-side rewrite, so typing a link, refreshing or an old bookmark
 * all land there). Admins see the whole site. The database separately
 * refuses new bookings from non-admins, so the site can't be used by
 * calling its code directly either.
 */

/** Still reachable during the waitlist. */
const OPEN_PREFIXES = [
  // Android app link check (Google Play app).
  "/.well-known",
  "/waitlist",
  // Sign in / sign up, so experts and admins can get in.
  "/auth",
  // Account managers enroll experts during the waitlist too.
  "/manager",
  // Expert AI onboarding, application and (once approved) dashboard.
  "/expert",
  "/api/expert",
  // Existing bookings keep working from the links in their emails.
  "/dashboard/sessions",
  // Background services: payment confirmations, email/calendar jobs.
  "/api/jobs",
  "/api/payments",
  // Email delivery reports from Resend (bounces).
  "/api/webhooks",
  // Visitor counting for the admin Analytics page.
  "/api/analytics",
  // Supabase Auth hooks (sign-in codes by SMS).
  "/api/hooks",
  // Legal pages and static data the open pages use.
  "/terms",
  "/privacy",
  // Plain answers for search engines and AI assistants (AEO), so they can
  // learn what Pivotroom does even while the waitlist is on.
  "/guides",
  "/am/guides",
  "/llms.txt",
  "/llms-full.txt",
  "/indexnow-key.txt",
  // Link preview image (LinkedIn, Telegram, WhatsApp, X).
  "/opengraph-image",
  "/twitter-image",
  "/geo",
  "/flags",
  "/fonts",
  "/robots.txt",
  "/sitemap.xml",
  // The installable app (PWA): manifest, service worker, icons.
  "/manifest.webmanifest",
  "/sw.js",
  "/offline.html",
  "/icons",
  "/icon.svg",
  "/apple-icon.png",
  "/favicon.ico",
  "/brand",
];

const matches = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

export function isOpenDuringWaitlist(pathname: string): boolean {
  return OPEN_PREFIXES.some((prefix) => matches(pathname, prefix));
}

// The switch is read at most every 10 seconds per server process, so a
// change in Admin takes effect within seconds without a database call on
// every page view.
const MODE_TTL_MS = 10_000;
let cachedMode: { on: boolean; at: number } | null = null;

/**
 * Local preview only: with LOCAL_SHOW_FULL_SITE=1 in .env.local, `next dev`
 * shows the full site even while the live waitlist is on. Ignored by the
 * production build, so it can never open the live site. (The database
 * still refuses bookings from non-admins while the waitlist is on.)
 */
function localFullSitePreview(): boolean {
  return process.env.NODE_ENV === "development" && process.env.LOCAL_SHOW_FULL_SITE === "1";
}

export async function waitlistModeOn(supabase: SupabaseClient): Promise<boolean> {
  if (localFullSitePreview()) return false;
  if (cachedMode && Date.now() - cachedMode.at < MODE_TTL_MS) return cachedMode.on;
  const { data, error } = await supabase.rpc("waitlist_mode");
  // If it can't be read, keep the last known value (or off): the database
  // still refuses bookings while it is on.
  if (error) return cachedMode?.on ?? false;
  cachedMode = { on: data === true, at: Date.now() };
  return cachedMode.on;
}

/** Called after an admin flips the switch, so this process sees it at once. */
export function forgetWaitlistMode() {
  cachedMode = null;
}

const adminCache = new Map<string, { admin: boolean; at: number }>();

export async function isAdminUser(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const hit = adminCache.get(userId);
  if (hit && Date.now() - hit.at < 30_000) return hit.admin;
  const { data } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  const admin = data?.role === "admin";
  if (adminCache.size > 500) adminCache.clear();
  adminCache.set(userId, { admin, at: Date.now() });
  return admin;
}
