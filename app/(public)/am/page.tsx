import { Landing } from "@/components/site/Landing";
import { JsonLd, faqJsonLd, orgJsonLd } from "@/components/site/JsonLd";
import { LANDING } from "@/lib/i18n/landing";
import { getLandingTeaser } from "@/lib/public/teaser";
import { ORG } from "@/lib/site/aeo";
import { AM_GUIDES_INTRO } from "@/lib/site/aeoAm";
import { HOME_LANGUAGES, pageMeta } from "@/lib/site/meta";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { waitlistModeOn } from "@/lib/waitlist/gate";

export const metadata = pageMeta({
  title: "Pivotroom — በኢትዮጵያ የተረጋገጡ የንግድ አጋሮችንና ባለሙያዎችን ያግኙ",
  description: AM_GUIDES_INTRO.lead,
  path: "/am",
  languages: HOME_LANGUAGES,
  locale: "am_ET",
});

/** The landing page in Amharic at its own address, so search engines and
 * AI assistants can find the Amharic version (the home page is English). */
export default async function AmharicHome() {
  const supabase = await createClient();
  const [teaser, waitlistOn] = await Promise.all([getLandingTeaser(), waitlistModeOn(supabase)]);
  const base = siteUrl() ?? `https://${ORG.domain}`;
  return (
    <>
      <JsonLd data={[...orgJsonLd(base), faqJsonLd(LANDING.am.faq.items)]} />
      <Landing copy={LANDING.am} lang="am" teaser={teaser} waitlistOn={waitlistOn} />
    </>
  );
}
