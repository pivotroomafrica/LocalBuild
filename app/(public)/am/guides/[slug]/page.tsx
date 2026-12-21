import { notFound } from "next/navigation";
import { GuideView, relatedGuides } from "@/components/site/GuideView";
import { ORG, PLAN_FACTS } from "@/lib/site/aeo";
import { AM_GUIDES, getAmGuide } from "@/lib/site/aeoAm";
import { guideLanguages, pageMeta } from "@/lib/site/meta";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { waitlistModeOn } from "@/lib/waitlist/gate";
import "../../../guides/guides.css";

export function generateStaticParams() {
  return AM_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/am/guides/[slug]">) {
  const g = getAmGuide((await params).slug);
  return g
    ? pageMeta({
        title: `${g.title} — Pivotroom`,
        description: g.description,
        path: `/am/guides/${g.slug}`,
        languages: guideLanguages(g.slug, true),
        locale: "am_ET",
      })
    : {};
}

const birr = (n: number) => `${n.toLocaleString("en-US")} ብር`;

/** One guide in Amharic. */
export default async function AmharicGuidePage({ params }: PageProps<"/am/guides/[slug]">) {
  const g = getAmGuide((await params).slug);
  if (!g) notFound();
  const waitlistOn = await waitlistModeOn(await createClient());
  return (
    <GuideView
      guide={g}
      lang="am"
      base={siteUrl() ?? `https://${ORG.domain}`}
      basePath="/am/guides"
      cta={
        waitlistOn
          ? { href: "/waitlist", label: "የጥበቃ ዝርዝሩን ይቀላቀሉ" }
          : { href: "/auth/signup?next=/app", label: "የኩባንያዎን የሥራ ቦታ ይፍጠሩ" }
      }
      others={relatedGuides(AM_GUIDES, g)}
      labels={{
        home: "መነሻ",
        guides: "መመሪያዎች",
        howPivotroomHelps: "Pivotroom እንዴት ያግዛል",
        plansLine: `ለመጀመር ነፃ። የኩባንያ ዕቅዶች በዓመት፣ 15% ቫትን ጨምሮ፦ ${PLAN_FACTS.map((p) => `${p.name} ${birr(p.price12)}`).join(" · ")}።`,
        questions: "ጥያቄዎች",
        moreGuides: "ሌሎች መመሪያዎች",
        note: "አጠቃላይ መመሪያ ነው፤ የሕግ ወይም የግብር ምክር አይደለም። ጥያቄዎች፦",
        otherLanguage: { href: `/guides/${g.slug}`, label: "Read in English", lang: "en" },
      }}
    />
  );
}
