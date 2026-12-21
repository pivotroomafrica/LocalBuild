import Link from "next/link";
import { JsonLd, orgJsonLd } from "@/components/site/JsonLd";
import { ORG } from "@/lib/site/aeo";
import { AM_GUIDES, AM_GUIDES_INTRO } from "@/lib/site/aeoAm";
import { GUIDES_LANGUAGES, pageMeta } from "@/lib/site/meta";
import { siteUrl } from "@/lib/site";
import "../../guides/guides.css";

export const metadata = pageMeta({
  title: `${AM_GUIDES_INTRO.title} — Pivotroom`,
  description: AM_GUIDES_INTRO.description,
  path: "/am/guides",
  languages: GUIDES_LANGUAGES,
  locale: "am_ET",
});

/** Amharic guides index. */
export default function AmharicGuidesPage() {
  const base = siteUrl() ?? `https://${ORG.domain}`;
  return (
    <div className="gd-page" lang="am">
      <JsonLd
        data={[
          ...orgJsonLd(base),
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: AM_GUIDES_INTRO.title,
            url: `${base}/am/guides`,
            inLanguage: "am",
            hasPart: AM_GUIDES.map((g) => ({ "@type": "Article", headline: g.title, url: `${base}/am/guides/${g.slug}` })),
          },
        ]}
      />
      <section className="wrap section stack" style={{ gap: 16 }}>
        <div className="gd-topline">
          <p className="gd-kicker">መመሪያዎች</p>
          <Link href="/guides" lang="en" className="gd-back">
            Read in English
          </Link>
        </div>
        <h1 className="gd-h1">{AM_GUIDES_INTRO.title}</h1>
        <p className="gd-lead">{AM_GUIDES_INTRO.lead}</p>
      </section>
      <section className="wrap gd-list">
        {AM_GUIDES.map((g) => (
          <Link key={g.slug} href={`/am/guides/${g.slug}`} className="gd-card">
            <span className="gd-q">{g.question}</span>
            <span className="muted">{g.description}</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
