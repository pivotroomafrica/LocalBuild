import { ORG, PLAN_FACTS } from "@/lib/site/aeo";

/**
 * Structured data (schema.org JSON-LD) for search engines and AI assistants.
 * "<" is escaped so text inside can never close the script tag.
 */
export function JsonLd({ data }: { data: object | object[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

/**
 * Pivotroom's official profiles elsewhere (LinkedIn, Facebook, Telegram,
 * X, Wikidata, Crunchbase...), from SOCIAL_PROFILE_URLS (comma-separated
 * https links). "sameAs" tells search engines and AI assistants these are
 * all the same company.
 */
export function socialProfiles(): string[] {
  return (process.env.SOCIAL_PROFILE_URLS ?? "")
    .split(",")
    .map((url) => url.trim())
    .filter((url) => /^https:\/\/[^\s<>"]+$/.test(url));
}

/** Who Pivotroom is and what it sells (used on the home, waitlist and guide pages). */
export function orgJsonLd(base: string) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${base}/#org`,
      name: ORG.name,
      alternateName: ORG.legalName,
      url: base,
      logo: `${base}${ORG.logoPath}`,
      email: ORG.email,
      description: ORG.oneLine,
      areaServed: ORG.areaServed.map((name) => ({ "@type": "Place", name })),
      knowsLanguage: ORG.languages,
      ...(socialProfiles().length ? { sameAs: socialProfiles() } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${base}/#website`,
      name: ORG.name,
      url: base,
      publisher: { "@id": `${base}/#org` },
      inLanguage: ["en", "am"],
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: `${ORG.name} for companies`,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web, Android, iOS (installable web app)",
      url: base,
      description: ORG.oneLine,
      publisher: { "@id": `${base}/#org` },
      offers: [
        {
          "@type": "Offer",
          name: "Free",
          price: "0",
          priceCurrency: "ETB",
          description: "1 seat, a free trial interest, a company profile other companies can find.",
        },
        ...PLAN_FACTS.map((p) => ({
          "@type": "Offer",
          name: p.name,
          price: String(p.price12),
          priceCurrency: "ETB",
          description: `${p.forWho}. Per 12 months, 15% VAT included (6 months: ${p.price6} ETB). ${p.features.join("; ")}.`,
        })),
      ],
    },
  ];
}

export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
