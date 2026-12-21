import { pageMeta } from "@/lib/site/meta";
import Link from "next/link";
import { GUIDES, ORG } from "@/lib/site/aeo";
import { siteUrl } from "@/lib/site";
import { JsonLd, orgJsonLd } from "@/components/site/JsonLd";
import "./guides.css";

export const metadata = pageMeta({
  title: "B2B growth guides for Ethiopian companies — Pivotroom",
  description:
    "Practical answers for companies in Ethiopia and Africa: finding distributors, suppliers, export buyers, partners and financing, building a B2B growth plan, and getting senior expert advice.",
  path: "/guides",
});

/** Guides index: the questions companies ask, answered plainly. */
export default function GuidesPage() {
  const base = siteUrl() ?? `https://${ORG.domain}`;
  return (
    <div className="gd-page">
      <JsonLd
        data={[
          ...orgJsonLd(base),
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "B2B growth guides",
            url: `${base}/guides`,
            hasPart: GUIDES.map((g) => ({ "@type": "Article", headline: g.title, url: `${base}/guides/${g.slug}` })),
          },
        ]}
      />
      <section className="wrap section stack" style={{ gap: 16 }}>
        <p className="gd-kicker">Guides</p>
        <h1 className="gd-h1">Grow your business in Ethiopia: practical answers</h1>
        <p className="gd-lead">{ORG.oneLine}</p>
      </section>
      <section className="wrap gd-list">
        {GUIDES.map((g) => (
          <Link key={g.slug} href={`/guides/${g.slug}`} className="gd-card">
            <span className="gd-q">{g.question}</span>
            <span className="muted">{g.description}</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
