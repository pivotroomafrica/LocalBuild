import { breadcrumbJsonLd, pageMeta } from "@/lib/site/meta";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIDES, ORG, PLAN_FACTS, fmtEtb, getGuide } from "@/lib/site/aeo";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { waitlistModeOn } from "@/lib/waitlist/gate";
import { JsonLd, faqJsonLd, orgJsonLd } from "@/components/site/JsonLd";
import "../guides.css";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">) {
  const g = getGuide((await params).slug);
  return g
    ? pageMeta({ title: `${g.title} — Pivotroom`, description: g.description, path: `/guides/${g.slug}` })
    : {};
}

/** One guide: the direct answer first, then steps, how Pivotroom helps, questions. */
export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const g = getGuide((await params).slug);
  if (!g) notFound();
  const base = siteUrl() ?? `https://${ORG.domain}`;
  const waitlistOn = await waitlistModeOn(await createClient());
  const cta = waitlistOn
    ? { href: "/waitlist", label: "Join the waitlist" }
    : { href: "/auth/signup?next=/app", label: "Create your company workspace" };
  const others = GUIDES.filter((o) => o.slug !== g.slug);

  return (
    <article className="gd-page">
      <JsonLd
        data={[
          ...orgJsonLd(base),
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: g.title,
            description: g.description,
            url: `${base}/guides/${g.slug}`,
            inLanguage: "en",
            author: { "@id": `${base}/#org` },
            publisher: { "@id": `${base}/#org` },
            about: g.question,
          },
          faqJsonLd([{ q: g.question, a: g.answer }, ...g.faq]),
          breadcrumbJsonLd(base, [
            { name: "Home", path: "/" },
            { name: "Guides", path: "/guides" },
            { name: g.title, path: `/guides/${g.slug}` },
          ]),
        ]}
      />
      <header className="wrap section stack" style={{ gap: 16, paddingBottom: 0 }}>
        <Link href="/guides" className="gd-back">
          ← Guides
        </Link>
        <h1 className="gd-h1">{g.title}</h1>
        <div className="gd-answer">
          <p className="gd-answer-q">{g.question}</p>
          <p>{g.answer}</p>
        </div>
      </header>

      <div className="wrap section gd-body">
        {g.sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            <ul>
              {s.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}

        <section className="gd-pivot">
          <h2>How Pivotroom helps</h2>
          <ul>
            {g.pivotroom.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="muted" style={{ margin: 0 }}>
            Free to start. Company plans per year, 15% VAT included:{" "}
            {PLAN_FACTS.map((p) => `${p.name} ${fmtEtb(p.price12)}`).join(" · ")}.
          </p>
          <div>
            <Link href={cta.href} className="btn btn-ink lg">
              {cta.label}
            </Link>
          </div>
        </section>

        {g.faq.length ? (
          <section>
            <h2>Questions</h2>
            <dl className="gd-faq">
              {g.faq.map((f) => (
                <div key={f.q}>
                  <dt>{f.q}</dt>
                  <dd>{f.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        <section>
          <h2>More guides</h2>
          <ul className="gd-more">
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`/guides/${o.slug}`}>{o.question}</Link>
              </li>
            ))}
          </ul>
        </section>
        <p className="muted gd-note">
          General guidance, not legal or tax advice. Questions: <a href={`mailto:${ORG.email}`}>{ORG.email}</a>
        </p>
      </div>
    </article>
  );
}
