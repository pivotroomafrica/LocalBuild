import { JsonLd, faqJsonLd } from "@/components/site/JsonLd";
import { HELP_FAQS } from "@/lib/site/helpFaqs";
import { pageMeta } from "@/lib/site/meta";
import { HelpClient } from "@/components/site/HelpClient";

export const metadata = pageMeta({
  title: "Help and FAQ — Pivotroom",
  description:
    "Answers about booking experts, paying with Chapa, sessions, refunds, your account and becoming an expert on Pivotroom.",
  path: "/help",
});

export default function HelpPage() {
  return (
    <>
      <JsonLd data={faqJsonLd(HELP_FAQS)} />
      <HelpClient />
    </>
  );
}
