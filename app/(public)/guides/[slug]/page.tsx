import { notFound } from "next/navigation";
import { GuideView, relatedGuides } from "@/components/site/GuideView";
import { GUIDES, ORG, PLAN_FACTS, fmtEtb, getGuide } from "@/lib/site/aeo";
import { getAmGuide } from "@/lib/site/aeoAm";
import { guideLanguages, pageMeta } from "@/lib/site/meta";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { waitlistModeOn } from "@/lib/waitlist/gate";
import "../guides.css";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">) {
  const g = getGuide((await params).slug);
  return g
    ? pageMeta({
        title: `${g.title} — Pivotroom`,
        description: g.description,
        path: `/guides/${g.slug}`,
        languages: guideLanguages(g.slug, Boolean(getAmGuide(g.slug))),
      })
    : {};
}

/** One guide in English. */
export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const g = getGuide((await params).slug);
  if (!g) notFound();
  const waitlistOn = await waitlistModeOn(await createClient());
  return (
    <GuideView
      guide={g}
      lang="en"
      base={siteUrl() ?? `https://${ORG.domain}`}
      basePath="/guides"
      cta={
        waitlistOn
          ? { href: "/waitlist", label: "Join the waitlist" }
          : { href: "/auth/signup?next=/app", label: "Create your company workspace" }
      }
      others={relatedGuides(GUIDES, g)}
      labels={{
        home: "Home",
        guides: "Guides",
        howPivotroomHelps: "How Pivotroom helps",
        plansLine: `Free to start. Company plans per year, 15% VAT included: ${PLAN_FACTS.map((p) => `${p.name} ${fmtEtb(p.price12)}`).join(" · ")}.`,
        questions: "Questions",
        moreGuides: "More guides",
        note: "General guidance, not legal or tax advice. Questions:",
        otherLanguage: getAmGuide(g.slug) ? { href: `/am/guides/${g.slug}`, label: "በአማርኛ ያንብቡ", lang: "am" } : undefined,
      }}
    />
  );
}
