import { pageMeta } from "@/lib/site/meta";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata = pageMeta({
  title: "Terms of service — Pivotroom",
  description:
    "The terms for using Pivotroom.Africa as a company or client.",
  path: "/terms",
});

export default function Page() {
  return <LegalPage docKey="terms" />;
}
