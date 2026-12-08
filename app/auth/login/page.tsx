import { Suspense } from "react";
import { AuthShell } from "@/components/layout/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { getOAuthProviders } from "@/lib/auth/providers";
import { SignedInChoice } from "@/components/auth/SignedInChoice";

type Props = { searchParams: Promise<{ next?: string | string[]; error?: string | string[] }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next, error } = await searchParams;
  const safeNextPath = typeof next === "string" && next.startsWith("/") ? next : null;
  const query = safeNextPath ? `?next=${encodeURIComponent(safeNextPath)}` : "";
  const providers = await getOAuthProviders();
  // Already signed in: say as whom, and let them continue or switch.
  const signedIn = await SignedInChoice({ next: safeNextPath, page: "login" });

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to see your sessions and book again." tab="login" query={query}>
      {error === "oauth" ? (
        <p className="notice err" role="alert" style={{ marginBlockEnd: 16 }}>
          Signing in with Google or LinkedIn didn&apos;t finish. Please try again, or use another option.
        </p>
      ) : null}
      {signedIn ?? (
        <Suspense fallback={null}>
          <LoginForm linkedin={providers.linkedin} phone={providers.phone} />
        </Suspense>
      )}
    </AuthShell>
  );
}
