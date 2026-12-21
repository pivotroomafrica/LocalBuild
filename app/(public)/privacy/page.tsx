import { pageMeta } from "@/lib/site/meta";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata = pageMeta({
  title: "Privacy policy — Pivotroom",
  description:
    "How Pivotroom.Africa collects, uses and protects personal and company data.",
  path: "/privacy",
});

export default function Page() {
  return <LegalPage docKey="privacy" />;
}
