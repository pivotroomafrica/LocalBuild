import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicOrigin } from "@/lib/utils/publicOrigin";
import { homePathFor, safeNext } from "@/lib/auth/home";
import { isAdminUser, isOpenDuringWaitlist, waitlistModeOn } from "@/lib/waitlist/gate";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/auth/reset-password",
  "/auth/complete-profile",
  "/dev",
  "/expert",
  "/admin",
  "/manager",
  "/auth/new-password",
  "/preview",
];
const AUTH_PREFIXES = ["/auth/login", "/auth/signup"];
const ADMIN_PREFIX = "/admin";

/**
 * Refreshes the Supabase auth session on every request and enforces route
 * protection. Called from proxy.ts (Next.js 16's renamed middleware
 * convention). This is the source of truth for authentication state — the
 * app must not rely on client-only React state to decide access.
 */
export async function updateSession(request: NextRequest) {
  // The OAuth / email-link callback exchanges its one-time code itself. Don't
  // touch the session here: with a stale or partial session cookie the
  // client would tear the session down, and that also deletes the pending
  // PKCE code verifier the callback needs (sign-in then silently fails).
  if (request.nextUrl.pathname === "/auth/callback") {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // IMPORTANT: do not run any logic between createServerClient and
  // supabase.auth.getUser() — it must run to refresh the session.
  const {
    data: { user: sessionUser },
  } = await supabase.auth.getUser();
  // An account counts as signed in only once it is confirmed, even if the
  // auth project ever stops requiring confirmation: its email, or for
  // phone sign-ups (no email) its phone number, checked by the SMS code.
  const user = sessionUser?.email_confirmed_at || sessionUser?.phone_confirmed_at ? sessionUser : null;

  const { pathname } = request.nextUrl;
  // Public address, not request.url (which is the internal one behind a proxy).
  const origin = publicOrigin(request);

  // Path-segment-boundary match, not a plain substring prefix: a plain
  // pathname.startsWith("/expert") would also match "/experts" and
  // "/experts/[slug]" (the PUBLIC directory) since "/experts" literally
  // starts with the string "/expert" -- that bug silently forced every
  // logged-out visitor to /auth/login before ever reaching the public
  // marketplace pages.
  const matchesPrefix = (path: string, prefix: string) =>
    path === prefix || path.startsWith(`${prefix}/`);

  // Waitlist mode (070): everything but the open pages shows /waitlist,
  // for everyone except admins.
  const waitlistOn = await waitlistModeOn(supabase);
  if (waitlistOn && !isOpenDuringWaitlist(pathname) && !(user && (await isAdminUser(supabase, user.id)))) {
    const rewrite = NextResponse.rewrite(new URL("/waitlist", request.url), { request });
    supabaseResponse.cookies.getAll().forEach((cookie) => rewrite.cookies.set(cookie));
    rewrite.headers.set("x-robots-tag", "noindex");
    return rewrite;
  }
  // With the waitlist off, its page goes back to the home page (admins can
  // still open it to preview).
  if (!waitlistOn && pathname === "/waitlist" && !(user && (await isAdminUser(supabase, user.id)))) {
    return NextResponse.redirect(new URL("/", origin));
  }

  const isProtected = PROTECTED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
  const isAuthPage = AUTH_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));

  if (!user && isProtected) {
    const redirectUrl = new URL("/auth/login", origin);
    redirectUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // Signed in with a temporary password (account managers, 075): choose
  // their own before anything else. Only the server can set this flag.
  if (
    user &&
    user.app_metadata?.must_change_password === true &&
    !pathname.startsWith("/auth/new-password") &&
    !pathname.startsWith("/api/")
  ) {
    return NextResponse.redirect(new URL("/auth/new-password", origin));
  }

  // Account managers' area: managers (and admins) only.
  if (user && matchesPrefix(pathname, "/manager")) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (!profile || (profile.role !== "manager" && profile.role !== "admin")) {
      return NextResponse.redirect(new URL("/", origin));
    }
  }

  // Layer 1 of 3 for /admin (spec: "hiding a link is NOT security" — the
  // router itself must actively check, not just omit a nav link). Layer 2
  // is requireAdminPage()'s notFound() in every admin Server Component;
  // layer 3 is is_admin()-gated RLS in the database, which holds even if
  // both application layers had a bug. A logged-in non-admin is sent home
  // rather than shown a 404 here — middleware can't render the app's
  // not-found UI, and a plain redirect reveals no more than "you can't be
  // here," same as the page-layer notFound() a moment later would.
  if (user && pathname.startsWith(ADMIN_PREFIX)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile || profile.role !== "admin") {
      return NextResponse.redirect(new URL("/", origin));
    }
  }

  if (user && isAuthPage) {
    // Preserve an intended destination (e.g. /become-an-expert -> Apply
    // sends an already-logged-in visitor here with ?next=/expert/application)
    // instead of always bouncing to /dashboard/profile.
    const next = safeNext(request.nextUrl.searchParams.get("next")) ?? (await homePathFor(supabase, user.id));
    return NextResponse.redirect(new URL(next, origin));
  }

  return supabaseResponse;
}
