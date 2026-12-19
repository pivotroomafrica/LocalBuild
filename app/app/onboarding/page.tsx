import Link from "next/link";
import { redirect } from "next/navigation";
import { getOrgContext } from "@/lib/org/context";
import { CreateOrgForm } from "@/components/app/OrgForms";
import { SiteLogo } from "@/components/site/SiteChrome";
import "@/components/app/app.css";

export const metadata = { title: "Set up your company — Pivotroom" };

type Props = { searchParams: Promise<{ new?: string }> };

/** Company app, step one: create the workspace (or another one). */
export default async function AppOnboardingPage({ searchParams }: Props) {
  const context = await getOrgContext();
  if (!context) redirect("/auth/login?next=/app/onboarding");
  const { new: another } = await searchParams;
  if (context.orgs.length && another !== "1") redirect("/app");

  return (
    <div className="pr app-onboard">
      <div className="app-onboard-card">
        <Link href="/" className="logo" aria-label="Pivotroom home">
          <SiteLogo />
        </Link>
        <h1 className="app-h1" style={{ marginTop: 20 }}>
          Set up your company
        </h1>
        <p className="app-sub">
          Your team will find experts and companies here together. You can add teammates next.
        </p>
        <CreateOrgForm />
        {context.orgs.length ? (
          <p style={{ marginTop: 16 }}>
            <Link href="/app">← Back to {context.current?.name}</Link>
          </p>
        ) : null}
      </div>
    </div>
  );
}
