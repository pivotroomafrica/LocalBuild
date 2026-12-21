"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SiteLogo } from "@/components/site/SiteChrome";

export type AppNavItem = { href: string; label: string; icon: string; exact?: boolean; badge?: number };
export type AppOrgOption = { id: string; name: string };
export type AppRecent = { id: string; label: string };

/**
 * The company app's left sidebar (Claude-style). Phones: a top bar with a
 * menu button that slides the same sidebar in as a drawer.
 */
export function AppSidebar({
  items,
  footerItems,
  orgs,
  currentOrgId,
  recent,
  userName,
  switchAction,
  signOut,
  themeSwitch,
}: {
  items: AppNavItem[];
  footerItems: AppNavItem[];
  orgs: AppOrgOption[];
  currentOrgId: string;
  recent: AppRecent[];
  userName: string;
  switchAction: (formData: FormData) => void | Promise<void>;
  signOut: React.ReactNode;
  themeSwitch: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const currentName = orgs.find((org) => org.id === currentOrgId)?.name ?? "";

  const isOn = (item: AppNavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const link = (item: AppNavItem) => (
    <Link key={item.href} href={item.href} className={`app-nav-link${isOn(item) ? " on" : ""}`}>
      <span className="ms" aria-hidden="true">
        {item.icon}
      </span>
      {item.label}
      {item.badge ? (
        <span className="app-nav-badge" aria-label={`${item.badge} new`}>
          {item.badge > 99 ? "99+" : item.badge}
        </span>
      ) : null}
    </Link>
  );

  return (
    <>
      <div className="app-topbar">
        <button type="button" className="app-icon-btn" onClick={() => setOpen(true)} aria-label="Open menu">
          <span className="ms" aria-hidden="true">
            menu
          </span>
        </button>
        <span className="app-topbar-org">{currentName}</span>
        <Link href="/app" className="app-icon-btn" aria-label="New request">
          <span className="ms" aria-hidden="true">
            edit_square
          </span>
        </Link>
      </div>

      {open ? <button type="button" className="app-scrim" aria-label="Close menu" onClick={() => setOpen(false)} /> : null}

      <aside
        className={`app-side${open ? " open" : ""}`}
        aria-label="Company app"
        // Close the drawer when a link inside it is followed.
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) setOpen(false);
        }}
      >
        <div className="app-side-head">
          <Link href="/app" className="logo" aria-label="Pivotroom home">
            <SiteLogo />
          </Link>
          <button type="button" className="app-icon-btn app-close" onClick={() => setOpen(false)} aria-label="Close menu">
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <Link href="/app" className="app-new">
          <span className="ms" aria-hidden="true">
            add
          </span>
          New request
        </Link>

        <nav className="app-nav">{items.map(link)}</nav>

        <div className="app-recent">
          <p className="app-side-label">Recent requests</p>
          {recent.length ? (
            <ul className="app-recent-list">
              {recent.map((r) => {
                const href = `/app/search/${r.id}`;
                return (
                  <li key={r.id}>
                    <Link href={href} className={pathname === href ? "on" : undefined} title={r.label}>
                      {r.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="app-side-empty">Your requests will show here.</p>
          )}
        </div>

        <div className="app-side-foot">
          <nav className="app-nav">{footerItems.map(link)}</nav>

          {orgs.length > 1 ? (
            <form action={switchAction} className="app-org-switch">
              <label className="sr-only" htmlFor="app-org">
                Company
              </label>
              <select
                id="app-org"
                name="org"
                defaultValue={currentOrgId}
                onChange={(event) => event.currentTarget.form?.requestSubmit()}
              >
                {orgs.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
            </form>
          ) : (
            <p className="app-org-name">{currentName}</p>
          )}

          <div className="app-user">
            <span className="app-user-name">{userName}</span>
            {themeSwitch}
            {signOut}
          </div>
        </div>
      </aside>
    </>
  );
}
