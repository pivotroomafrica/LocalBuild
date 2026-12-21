import Link from "next/link";
import type { Guide } from "@/lib/site/aeo";
import { ORG } from "@/lib/site/aeo";
import { JsonLd, faqJsonLd, orgJsonLd } from "@/components/site/JsonLd";
import { breadcrumbJsonLd } from "@/lib/site/meta";

export type GuideLabels = {
  home: string;
  guides: string;
  howPivotroomHelps: string;
  plansLine: string;
  questions: string;
  moreGuides: string;
  note: string;
  otherLanguage?: { href: string; label: string; lang: string };
};

/**
 * One guide page (English /guides/<slug> and Amharic /am/guides/<slug>):
 * the direct answer first, then steps, how Pivotroom helps, questions.
 */
export function GuideView({
  guide: g,
  lang,
  base,
  basePath,
  cta,
  others,
  labels,
}: {
  guide: Guide;
  lang: "en" | "am";
  base: string;
  /** "/guides" or "/am/guides". */
  basePath: string;
  cta: { href: string; label: string };
  others: Guide[];
  labels: GuideLabels;
}) {
  const path = `${basePath}/${g.slug}`;
  return (
    <article className="gd-page" lang={lang}>
      <JsonLd
        data={[
          ...orgJsonLd(base),
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: g.title,
            description: g.description,
            url: `${base}${path}`,
            inLanguage: lang,
            author: { "@id": `${base}/#org` },
            publisher: { "@id": `${base}/#org` },
            about: g.question,
          },
          faqJsonLd([{ q: g.question, a: g.answer }, ...g.faq]),
          breadcrumbJsonLd(base, [
            { name: labels.home, path: lang === "am" ? "/am" : "/" },
            { name: labels.guides, path: basePath },
            { name: g.title, path },
          ]),
        ]}
      />
      <header className="wrap section stack" style={{ gap: 16, paddingBottom: 0 }}>
        <div className="gd-topline">
          <Link href={basePath} className="gd-back">
            ← {labels.guides}
          </Link>
          {labels.otherLanguage ? (
            <Link href={labels.otherLanguage.href} lang={labels.otherLanguage.lang} className="gd-back">
              {labels.otherLanguage.label}
            </Link>
          ) : null}
        </div>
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
          <h2>{labels.howPivotroomHelps}</h2>
          <ul>
            {g.pivotroom.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="muted" style={{ margin: 0 }}>
            {labels.plansLine}
          </p>
          <div>
            <Link href={cta.href} className="btn btn-ink lg">
              {cta.label}
            </Link>
          </div>
        </section>

        {g.faq.length ? (
          <section>
            <h2>{labels.questions}</h2>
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

        {others.length ? (
          <section>
            <h2>{labels.moreGuides}</h2>
            <ul className="gd-more">
              {others.map((o) => (
                <li key={o.slug}>
                  <Link href={`${basePath}/${o.slug}`}>{o.question}</Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <p className="muted gd-note">
          {labels.note} <a href={`mailto:${ORG.email}`}>{ORG.email}</a>
        </p>
      </div>
    </article>
  );
}

/** Up to six related guides: same group first, then the others. */
export function relatedGuides(all: Guide[], current: Guide): Guide[] {
  const group = current.group ?? "topic";
  const rest = all.filter((g) => g.slug !== current.slug);
  return [
    ...rest.filter((g) => (g.group ?? "topic") === group),
    ...rest.filter((g) => (g.group ?? "topic") !== group),
  ].slice(0, 6);
}
