import { HOME_LANGUAGES, pageMeta } from "@/lib/site/meta";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { Landing } from "@/components/site/Landing";
import { JsonLd, faqJsonLd, orgJsonLd } from "@/components/site/JsonLd";
import { ORG } from "@/lib/site/aeo";
import { siteUrl } from "@/lib/site";
import { LANDING, LANG_COOKIE } from "@/lib/i18n/landing";
import { getLandingTeaser } from "@/lib/public/teaser";
import { createClient } from "@/lib/supabase/server";
import { waitlistModeOn } from "@/lib/waitlist/gate";

export const metadata = pageMeta({
  title: "Pivotroom — Find verified B2B partners and experts in Ethiopia",
  description:
    "Tell Pivotroom what your business needs. It finds verified distributors, suppliers, buyers and partners in Ethiopia, brings new matches every Monday, and lets you book senior experts.",
  path: "/",
  languages: HOME_LANGUAGES,
});

/**
 * Home (Pivotroom v3): the company landing page. While the waitlist is on,
 * visitors still get /waitlist (the request proxy rewrites them there);
 * admins see this page as a preview.
 */
export default async function Home() {
  const stored = (await cookies()).get(LANG_COOKIE)?.value;
  // Visitors who chose Amharic go to /am; search engines (no cookie) always
  // get the English page here.
  if (stored === "am") redirect("/am");
  const lang = "en";
  const supabase = await createClient();
  const [teaser, waitlistOn] = await Promise.all([getLandingTeaser(), waitlistModeOn(supabase)]);
  const base = siteUrl() ?? `https://${ORG.domain}`;
  return (
    <>
      <JsonLd data={[...orgJsonLd(base), faqJsonLd(LANDING.en.faq.items)]} />
      <Landing copy={LANDING.en} lang={lang} teaser={teaser} waitlistOn={waitlistOn} />
    </>
  );
}
