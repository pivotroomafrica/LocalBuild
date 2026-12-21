import Link from "next/link";
import { ThemeSwitch } from "@/components/theme/ThemeSwitch";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/lib/auth/actions";
import { SignOutIconButton } from "@/components/site/SignOutIconButton";
import { AccountMenu, SiteLogo } from "@/components/site/SiteChrome";
import { MegaNav } from "@/components/site/MegaNav";
import { siteNav } from "@/lib/site/nav";
import { MobileMenu, MobileTabBar } from "@/components/site/MobileNav";
import { initialsOf } from "@/components/site/format";
import { WorkspaceSidebarNav, type SidebarItem } from "@/components/app/WorkspaceSidebarNav";
import { cookies } from "next/headers";
import { ACTING_COOKIE, readActing } from "@/lib/managers/cookies";
import { ReturnToManagerButton } from "@/components/manager/ReturnToManagerButton";

export type WorkspaceArea = "client" | "expert" | "admin" | "manager";

function sinceLabel(iso: string | null | undefined): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
}

/**
 * Signed-in workspace frame (website design): a plain header and a left
 * sidebar with who you are and the sections of this area; admin uses the
 * dark sidebar. Links come from the CURRENT user's real role and expert
 * application -- route protection still lives in each page's require*
 * helper; this is navigation only.
 */
export async function WorkspaceShell({ area, children }: { area: WorkspaceArea; children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let fullName = user?.email ?? "";
  let isAdmin = false;
  let isManager = false;
  let memberSince: string | null = null;
  let expert: {
    application_status: string;
    profile_status: string;
    slug: string;
    approved_at: string | null;
  } | null = null;
  let adminCounts = { applications: 0, payments: 0, receipts: 0, unmet: 0, plans: 0, verify: 0, searches: 0 };

  if (user) {
    const [{ data: profile }, { data: expertProfile }] = await Promise.all([
      supabase.from("profiles").select("full_name, role, created_at").eq("id", user.id).maybeSingle(),
      supabase
        .from("expert_profiles")
        .select("application_status, profile_status, slug, approved_at")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);
    fullName = profile?.full_name || fullName;
    isAdmin = profile?.role === "admin";
    isManager = profile?.role === "manager";
    memberSince = profile?.created_at ?? null;
    expert = expertProfile;

    if (area === "admin" && isAdmin) {
      const [{ count: applications }, { count: payments }, { count: receipts }, { count: unmet }, { count: plans }, { count: verify }, { count: searches }] = await Promise.all([
        supabase
          .from("expert_profiles")
          .select("id", { count: "exact", head: true })
          .eq("application_status", "submitted"),
        supabase
          .from("payments")
          .select("id", { count: "exact", head: true })
          .in("payment_status", ["pending_verification", "requires_review"]),
        supabase.from("receipt_requests").select("id", { count: "exact", head: true }).eq("status", "requested"),
        supabase.from("interest_followups").select("interest_id", { count: "exact", head: true }).eq("status", "open"),
        supabase
          .from("plan_orders")
          .select("id", { count: "exact", head: true })
          .eq("status", "requires_review"),
        supabase.from("organizations").select("id", { count: "exact", head: true }).eq("verification_status", "pending"),
        supabase.from("app_searches").select("id", { count: "exact", head: true }).eq("followup_status", "open"),
      ]);
      adminCounts = {
        applications: applications ?? 0,
        payments: payments ?? 0,
        receipts: receipts ?? 0,
        unmet: unmet ?? 0,
        plans: plans ?? 0,
        verify: verify ?? 0,
        searches: searches ?? 0,
      };
    }
  }

  const isApprovedExpert = expert?.application_status === "approved";
  const sections = siteNav({ isApprovedExpert });

  let items: SidebarItem[];
  let subtitle: string | null;
  if (area === "admin") {
    items = [
      { href: "/admin", label: "Overview", icon: "space_dashboard", exact: true, dock: true },
      { href: "/admin/board", label: "Board", icon: "view_kanban" },
      { href: "/admin/experts", label: "Applications", icon: "how_to_reg", badge: adminCounts.applications, dock: true },
      { href: "/admin/bookings", label: "Bookings", icon: "event", dock: true },
      { href: "/admin/payments", label: "Payments", icon: "payments", badge: adminCounts.payments, dock: true },
      { href: "/admin/receipts", label: "Receipts", icon: "receipt_long", badge: adminCounts.receipts },
      { href: "/admin/people", label: "Clients & experts", icon: "group" },
      { href: "/admin/companies", label: "Companies", icon: "domain" },
      { href: "/admin/verification", label: "Verification", icon: "verified", badge: adminCounts.verify },
      { href: "/admin/plans", label: "Plan payments", icon: "credit_card", badge: adminCounts.plans },
      { href: "/admin/weekly", label: "Weekly matching", icon: "event_repeat" },
      { href: "/admin/unmet", label: "Unmet interests", icon: "person_search", badge: adminCounts.unmet },
      { href: "/admin/searches", label: "Search requests", icon: "manage_search", badge: adminCounts.searches },
      { href: "/admin/ngos", label: "NGOs", icon: "volunteer_activism" },
      { href: "/admin/waitlist", label: "Waitlist", icon: "hourglass_top" },
      { href: "/admin/analytics", label: "Analytics", icon: "monitoring" },
      { href: "/admin/managers", label: "Account managers", icon: "supervisor_account" },
    ];
    subtitle = "Admin";
  } else if (area === "manager") {
    items = [
      { href: "/manager", label: "My experts", icon: "groups", exact: true, dock: true },
      { href: "/manager/add", label: "Add expert", icon: "person_add", dock: true },
    ];
    subtitle = "Account manager";
  } else if (area === "expert" && isApprovedExpert) {
    items = [
      { href: "/expert/dashboard", label: "Overview", icon: "space_dashboard", dock: true },
      { href: "/expert/sessions", label: "Sessions", icon: "event", dock: true },
      { href: "/expert/availability", label: "Availability", icon: "schedule", dock: true },
      { href: "/expert/earnings", label: "Earnings", icon: "account_balance_wallet", dock: true },
      // The profile editor itself (not the application's review page);
      // stays highlighted on every /expert/application page.
      { href: "/expert/application/profile", label: "Profile", icon: "badge", dock: true, match: "/expert/application" },
    ];
    subtitle = sinceLabel(expert?.approved_at) ? `Expert since ${sinceLabel(expert?.approved_at)}` : "Expert";
  } else if (area === "expert") {
    items = [{ href: "/expert/application", label: "Your application", icon: "assignment" }];
    subtitle = "Expert applicant";
  } else {
    items = [
      { href: "/dashboard", label: "Overview", icon: "space_dashboard", exact: true, dock: true },
      { href: "/dashboard/sessions", label: "Sessions", icon: "event", dock: true },
      { href: "/dashboard/payments", label: "Payments", icon: "payments", dock: true },
      { href: "/dashboard/profile", label: "Profile", icon: "person", dock: true },
    ];
    subtitle = sinceLabel(memberSince) ? `Client since ${sinceLabel(memberSince)}` : null;
  }

  const switchTo: SidebarItem[] = [
    ...(area !== "client" ? [{ href: "/dashboard", label: "My sessions as a client", icon: "swap_horiz" }] : []),
    ...(area !== "expert" && expert
      ? [
          {
            href: isApprovedExpert ? "/expert/dashboard" : "/expert/application",
            label: isApprovedExpert ? "Expert dashboard" : "Expert application",
            icon: "work",
          },
        ]
      : []),
    ...(area !== "admin" && isAdmin ? [{ href: "/admin", label: "Admin", icon: "admin_panel_settings" }] : []),
    ...(area !== "manager" && isManager ? [{ href: "/manager", label: "Account manager", icon: "supervisor_account" }] : []),
  ];

  const dark = area === "admin";
  // An account manager filling in an expert's profile (075).
  // Shown only while that expert's own account is the one signed in.
  const acting = readActing((await cookies()).get(ACTING_COOKIE)?.value);
  const actingFor = acting && user && acting.expertId === user.id ? acting.name : null;
  // Phones: a floating bar at the bottom with this area's sections (an
  // applicant, with one page, keeps the site's own bottom bar).
  const docked = items.length >= 3 || area === "manager";
  // Clients also get "Find an expert" in the middle of their bar.
  const dockCenter: SidebarItem | undefined =
    area === "client" ? { href: "/experts", label: "Find", icon: "search", dock: true } : undefined;
  const publicProfileHref =
    area === "expert" && expert?.profile_status === "published" ? `/experts/${expert.slug}` : null;

  return (
    <div className={`pr ws${dark ? " ws-dark" : ""}${docked ? "" : " has-tabbar"}`}>
      <header className="pr-head ws-head">
        <div className="ws-bar">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <Link href="/" className="logo" aria-label="Pivotroom home">
              <SiteLogo tone={dark ? "white" : "ink"} />
            </Link>
            {area !== "client" ? (
              <span className="ws-badge">{area === "admin" ? "Admin" : area === "manager" ? "Manager" : "Expert"}</span>
            ) : null}
          </span>
          {/* Clients and experts get the same main menu as the public site. */}
          {area !== "admin" ? <MegaNav sections={sections} /> : null}
          <span className="ws-acts">
            <ThemeSwitch compact />
            {publicProfileHref ? (
              <Link href={publicProfileHref} className="btn btn-line even">
                Public profile{" "}
                <span className="ms ao" aria-hidden="true">
                  arrow_outward
                </span>
              </Link>
            ) : null}
            {area !== "admin" ? <AccountMenu isApprovedExpert={isApprovedExpert} isAdmin={isAdmin} /> : null}
            <SignOutIconButton />
          </span>
          <MobileMenu
            who={{ isLoggedIn: true, isApprovedExpert, isAdmin }}
            sections={sections}
            areaItems={items.map(({ href, label, icon }) => ({ href, label, icon }))}
          />
        </div>
      </header>
      <div className="ws-body">
        <aside className="ws-side" aria-label="Workspace">
          <div className="ws-who">
            <span className="ws-av" aria-hidden="true">
              {initialsOf(fullName || "?")}
            </span>
            <span className="stack" style={{ minWidth: 0, lineHeight: 1.3 }}>
              <span className="ws-name">{fullName}</span>
              {subtitle ? <span className="ws-sub">{subtitle}</span> : null}
            </span>
          </div>
          <WorkspaceSidebarNav items={items} switchTo={switchTo} picker={docked} dockCenter={dockCenter} />
          <form data-signout action={signOutAction} className="ws-signout">
            <button type="submit" className="ws-link">
              <span className="ms" aria-hidden="true">
                logout
              </span>
              Sign out
            </button>
          </form>
        </aside>
        <main className="ws-main">
          {actingFor ? (
            <div className="acting-bar" role="status">
              <span>
                <span className="ms" aria-hidden="true">
                  support_agent
                </span>
                <span>
                  You&apos;re filling in <strong>{actingFor}</strong>&apos;s profile for them.
                </span>
              </span>
              <ReturnToManagerButton />
            </div>
          ) : null}
          {children}
        </main>
      </div>
      {!docked ? <MobileTabBar isLoggedIn isApprovedExpert={isApprovedExpert} isAdmin={isAdmin} /> : null}
    </div>
  );
}
