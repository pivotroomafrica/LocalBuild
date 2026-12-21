import { AppSidebar, type AppNavItem } from "@/components/app/AppSidebar";
import { ThemeSwitch } from "@/components/theme/ThemeSwitch";
import { SignOutIconButton } from "@/components/site/SignOutIconButton";
import { switchOrgAction } from "@/lib/org/actions";
import { createClient } from "@/lib/supabase/server";
import { getRecentSearches } from "@/lib/search/data";
import type { OrgContext, OrgSummary } from "@/lib/org/context";
import "./app.css";

/**
 * Pivotroom v3 company app frame: Claude-style sidebar on the left (new
 * request, sections, company switcher, account) and the page in the
 * middle. Navigation only: each page still checks access itself
 * (requireOrg).
 */
export async function AppShell({
  context,
  children,
}: {
  context: OrgContext & { current: OrgSummary };
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const [{ data: profile }, { data: expert }, { data: unread }, { data: unreadMessages }, recent] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", context.userId).maybeSingle(),
    supabase.from("expert_profiles").select("application_status").eq("user_id", context.userId).maybeSingle(),
    supabase.rpc("my_unread_notifications"),
    supabase.rpc("my_unread_outreach", { p_org: context.current.id }),
    getRecentSearches(context.current.id, context.userId),
  ]);

  const items: AppNavItem[] = [
    { href: "/app", label: "Search", icon: "travel_explore", exact: true },
    { href: "/app/interests", label: "Interests", icon: "track_changes" },
    { href: "/app/opportunities", label: "Opportunities", icon: "handshake" },
    { href: "/app/messages", label: "Messages", icon: "forum", badge: unreadMessages ?? 0 },
    { href: "/app/notifications", label: "Notifications", icon: "notifications", badge: unread ?? 0 },
    { href: "/dashboard/sessions", label: "Sessions", icon: "event" },
    { href: "/app/team", label: "Team", icon: "group" },
  ];
  const footerItems: AppNavItem[] = [
    { href: "/app/billing", label: "Plan & billing", icon: "credit_card" },
    { href: "/app/settings", label: "Company settings", icon: "settings" },
    ...(expert
      ? [
          {
            href: expert.application_status === "approved" ? "/expert/dashboard" : "/expert/application",
            label: "My expert profile",
            icon: "work",
          },
        ]
      : []),
    ...(profile?.role === "admin" ? [{ href: "/admin", label: "Admin", icon: "admin_panel_settings" }] : []),
  ];

  return (
    <div className="pr app-shell">
      <AppSidebar
        items={items}
        footerItems={footerItems}
        orgs={context.orgs.map((org) => ({ id: org.id, name: org.name }))}
        currentOrgId={context.current.id}
        recent={recent.map((r) => ({ id: r.id, label: r.query }))}
        userName={context.fullName}
        switchAction={switchOrgAction}
        signOut={<SignOutIconButton />}
        themeSwitch={<ThemeSwitch compact />}
      />
      <main className="app-main">
        {context.joinedNow.length ? (
          <p className="notice ok app-joined" role="status">
            You&apos;ve joined {context.joinedNow.join(", ")}.
          </p>
        ) : null}
        {children}
      </main>
    </div>
  );
}
