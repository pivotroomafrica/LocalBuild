import { pageMeta } from "@/lib/site/meta";
import Link from "next/link";
import { RevealOnScroll } from "@/components/site/RevealOnScroll";
import { HOW_PAGES } from "@/lib/site/howWeHelp";
import "../guides/guides.css";

export const metadata = pageMeta({
  title: "How we help — Pivotroom",
  description:
    "How Pivotroom helps companies in Ethiopia grow: AI search for verified companies and experts, weekly opportunities, consent-based outreach, and expert sessions online or in person.",
  path: "/how-we-help",
});

const COMPANY_SLUGS = ["ai-search", "weekly-opportunities", "reaching-out", "verified-companies"];

const STEPS = [
  { title: "Describe what your business needs", body: "A goal, a problem or the partner you're looking for, in English or Amharic." },
  { title: "See who fits", body: "Verified companies to reach out to and senior experts to book, each with the reason it fits." },
  { title: "Keep it going", body: "Save the need as an interest and get new matches every Monday at 8:00." },
  { title: "Turn matches into results", body: "Reach out, meet, and track each match from Contacted to Won." },
];

/** "How we help": what Pivotroom does for companies, and expert sessions. */
export default function HowWeHelpPage() {
  const groups = [
    { title: "For companies", pages: HOW_PAGES.filter((page) => COMPANY_SLUGS.includes(page.slug)) },
    { title: "Expert sessions", pages: HOW_PAGES.filter((page) => !COMPANY_SLUGS.includes(page.slug)) },
  ];

  return (
    <div className="hw-page">
      <RevealOnScroll />
      <section className="hw-hero">
        <div className="wrap stack hw-hero-in" style={{ gap: 18 }}>
          <span className="hw-kicker">How we help</span>
          <h1 className="hw-h1">Tell us what your business needs. We find the companies and experts.</h1>
          <p className="hw-lead">
            Pivotroom helps companies in Ethiopia and across Africa find verified partners, distributors, suppliers and
            buyers, and book senior experts for advice — then keeps bringing new matches every week.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <Link href="/auth/signup?next=/app/onboarding" className="btn btn-ink lg">
              Create your company workspace{" "}
              <span className="ms af" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
            <Link href="/#pricing" className="btn btn-line lg">
              See plans
            </Link>
          </div>
        </div>
      </section>

      {groups.map((group) => (
        <section key={group.title} className="wrap gd-group pr-howgroup" data-reveal="">
          <h2 className="h2">{group.title}</h2>
          <div className="gd-list">
            {group.pages.map((page) => (
              <Link key={page.slug} href={`/how-we-help/${page.slug}`} className="gd-card">
                <span className="gd-q">{page.title}</span>
                <span className="muted">{page.lead}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}

      <section style={{ background: "var(--pr-mist)", marginTop: 48 }}>
        <div className="wrap section split">
          <div className="stack" style={{ gap: 12 }} data-reveal="">
            <h2 className="h2">How it works</h2>
            <p className="muted" style={{ margin: 0, maxWidth: "44ch" }}>
              The same four steps whether you need a distributor, a supplier, a financing partner or advice.
            </p>
          </div>
          <ol className="steplist">
            {STEPS.map((step, index) => (
              <li key={step.title} data-reveal="" style={{ "--d": index } as React.CSSProperties}>
                <span className="muted num" style={{ fontSize: 14, fontWeight: 500 }}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="stack" style={{ gap: 2 }}>
                  <span className="d" style={{ fontSize: 19 }}>
                    {step.title}
                  </span>
                  <span className="muted" style={{ fontSize: 15 }}>
                    {step.body}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
