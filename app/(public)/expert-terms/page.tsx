import { pageMeta } from "@/lib/site/meta";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata = pageMeta({
  title: "Expert terms — Pivotroom",
  description:
    "The terms for experts on Pivotroom.Africa: commission, payouts, sessions and conduct.",
  path: "/expert-terms",
});

export default function Page() {
  return <LegalPage docKey="expert" />;
}
