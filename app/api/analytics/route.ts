import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { isAdminUser } from "@/lib/waitlist/gate";

/**
 * Records one page view for the admin Analytics page (074). Sent by
 * components/analytics/VisitTracker. Stores no IP or personal data: the
 * visitor is a random id the browser keeps. Admins, bots and link
 * previews are not counted.
 */

const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|node-fetch|axios/i;

/** Ids and booking references in a path are folded, so pages group together. */
function cleanPath(raw: string): string | null {
  if (typeof raw !== "string" || !raw.startsWith("/")) return null;
  const path = raw.split(/[?#]/)[0].slice(0, 300);
  if (/^\/(admin|api|auth\/callback|_next)(\/|$)/.test(path)) return null;
  return (
    path
      .split("/")
      .map((part) =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(part) || /\d{4,}/.test(part) || /^PR-/i.test(part) ? ":id" : part,
      )
      .join("/")
      .replace(/\/+$/, "") || "/"
  );
}

function deviceOf(ua: string): "mobile" | "tablet" | "desktop" {
  if (/ipad|tablet|kindle|silk/i.test(ua)) return "tablet";
  if (/mobi|android|iphone|ipod/i.test(ua)) return "mobile";
  return "desktop";
}

export async function POST(request: NextRequest) {
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || BOTS.test(ua)) return new NextResponse(null, { status: 204 });

  let body: { path?: unknown; ref?: unknown; vid?: unknown };
  try {
    body = JSON.parse((await request.text()).slice(0, 2000));
  } catch {
    return new NextResponse(null, { status: 204 });
  }
  const path = cleanPath(String(body.path ?? ""));
  const visitor = typeof body.vid === "string" && /^[a-zA-Z0-9-]{8,64}$/.test(body.vid) ? body.vid : null;
  if (!path || !visitor) return new NextResponse(null, { status: 204 });

  let referrer: string | null = null;
  try {
    if (typeof body.ref === "string" && body.ref) {
      const host = new URL(body.ref).hostname.replace(/^www\./, "").slice(0, 200);
      if (host && host !== request.nextUrl.hostname.replace(/^www\./, "")) referrer = host;
    }
  } catch {
    /* not a URL */
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user && (await isAdminUser(supabase, user.id))) return new NextResponse(null, { status: 204 });

    await createServiceRoleClient().from("page_views").insert({
      visitor_id: visitor,
      path,
      referrer_host: referrer,
      device: deviceOf(ua),
      signed_in: Boolean(user),
    });
  } catch (error) {
    console.error("analytics:", error instanceof Error ? error.message : error);
  }
  return new NextResponse(null, { status: 204 });
}
