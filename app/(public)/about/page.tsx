import { pageMeta } from "@/lib/site/meta";
import { getLandingTeaser } from "@/lib/public/teaser";
import Link from "next/link";
import { ThemedImg } from "@/components/ui/ThemedImg";
import { getDirectoryForRequest } from "@/lib/public/cached";
import { createAnonClient } from "@/lib/supabase/anon";
import { CountUp } from "@/components/site/CountUp";
import { initialsOf } from "@/components/site/format";
import { AboutRules } from "@/components/site/AboutRules";

export const metadata = pageMeta({
  title: "About — Pivotroom",
  description:
    "Who is behind Pivotroom.Africa, why we built a verified B2B network for companies in Ethiopia, how companies are verified and how experts are vetted.",
  path: "/about",
});

const COMPANY_CHECKS = [
  {
    n: "01",
    title: "They create a workspace",
    body: "With the company's name, what it offers, what it needs and where it works.",
  },
  {
    n: "02",
    title: "We check they are real",
    body: "Our team checks the business licence or TIN by hand before the company can appear in any results.",
  },
  {
    n: "03",
    title: "Profiles must be complete",
    body: "Only companies with a complete enough profile are matched, so every match has something to go on.",
  },
  {
    n: "04",
    title: "Contact is by consent",
    body: "Companies accept or decline each request. Contact details are shared only when both sides agree.",
  },
];

const VETTING = [
  {
    n: "01",
    title: "They apply",
    body: "With a written application about what they have built, who they help and what they charge.",
  },
  {
    n: "02",
    title: "We check who they are",
    body: "Our team reviews every application and the track record behind it before anything goes live.",
  },
  {
    n: "03",
    title: "We test the fit",
    body: "Can they give a plain answer to a real problem in one session? If not, they are not listed.",
  },
  {
    n: "04",
    title: "Clients keep them honest",
    body: "After every session the client can leave a review. Experts who stop delivering stop being shown.",
  },
];

/** The team. `expertSlug`: use the photo from that person's published
 * expert profile; `photo`: a file in public/team/. Initials otherwise. */
const TEAM: { name: string; role: string; expertSlug?: string; photo?: string }[] = [
  { name: "Hailemichael Adugna", role: "Co-founder and CEO", expertSlug: "hailemichael-adugna" },
  { name: "Lidiya Fitsum", role: "Co-founder and COO", expertSlug: "lidiya-fitsum" },
  { name: "Mahder Weldetensay", role: "Marketing manager" },
];

/** Live counts (057); zeros if the database can't be reached. */
async function getPlatformStats() {
  const { data, error } = await createAnonClient().rpc("get_platform_stats_public").maybeSingle();
  if (error || !data) return { liveExperts: 0, topics: 0, sessionsBooked: 0, clientsServed: 0 };
  return {
    liveExperts: Number(data.live_experts),
    topics: Number(data.topics),
    sessionsBooked: Number(data.sessions_booked),
    clientsServed: Number(data.clients_served),
  };
}

/** About (website design). "Pivotroom today" shows live counts read on
 * every visit, never fixed marketing numbers. */
export default async function AboutPage() {
  const [stats, experts, teaser] = await Promise.all([getPlatformStats(), getDirectoryForRequest(), getLandingTeaser()]);
  const photoBySlug = new Map(experts.map((expert) => [expert.slug, expert.photoUrl]));

  const figures = [
    {
      value: teaser.companies,
      label: teaser.companies === 1 ? "Verified company in the network" : "Verified companies in the network",
    },
    {
      value: stats.liveExperts,
      label: stats.liveExperts === 1 ? "Vetted expert you can book today" : "Vetted experts you can book today",
    },
    { value: stats.topics, label: "Topics, from raising money to exporting" },
  ].filter((figure) => figure.value > 0);

  return (
    <>
      <section className="ahero" aria-labelledby="about-title">
        <div className="wrap ah-grid">
          <div className="ah-copy">
            <span className="muted" style={{ fontSize: 14 }}>
              About Pivotroom
            </span>
            <h1 id="about-title" className="d ah-h">
              East Africa&apos;s best business connections were never written down.{" "}
              <span style={{ color: "var(--pr-blue)" }}>Now you can find them.</span>
            </h1>
            <p className="ah-p">
              They live with people who already know the right distributor, supplier, buyer or adviser. Pivotroom
              brings them into one verified network: tell it what your business needs, and it finds the companies and
              senior experts that fit, and keeps bringing new matches every Monday.
            </p>
          </div>
          <div className="ah-map">
            { }
            <ThemedImg
              src="/images/about-map.svg"
              alt="Dotted map of East Africa with Ethiopia highlighted and Addis Ababa marked as headquarters"
              width={560}
              height={590}
            />
            <span className="ah-tag" style={{ left: "53.97%", top: "31.07%" }}>
              <span className="ah-hq">HQ</span>
              <b>Addis Ababa</b>
            </span>
          </div>
        </div>
        <a className="ah-explore" href="#story">
          Explore{" "}
          <span className="ms" aria-hidden="true">
            south
          </span>
        </a>
      </section>

      <section id="story" style={{ background: "var(--pr-surface)" }}>
        <div className="wrap section split">
          <h2 className="h2">Why we built Pivotroom</h2>
          <div className="stack" style={{ gap: 16, fontSize: 18, lineHeight: 1.65 }}>
            <p style={{ margin: 0 }}>
              In East Africa, the most useful business knowledge and the best business relationships have never been
              written down. They live in the heads and phone books of people who opened the second branch, found the
              distributor who delivers, signed the first export contract, won the bank loan or lost it and learned why.
            </p>
            <p style={{ margin: 0 }}>
              If you knew them, you could ask. Most people and most companies don&apos;t. They aren&apos;t connected to
              the right people, so they search for months, make cold calls that go nowhere, or guess. Guessing is
              expensive.
            </p>
            <p style={{ margin: 0 }}>
              Pivotroom changes who gets connected. Describe what your company needs, in English or Amharic. We match
              it against verified companies and vetted experts, show you why each one fits, and let you reach out with
              their consent.
            </p>
            <p style={{ margin: 0 }}>
              Save the need as an interest and Pivotroom keeps looking for you, every week. You leave with the
              connection you were missing, not a list of names.
            </p>
          </div>
        </div>
      </section>

      {figures.length > 0 ? (
        <section style={{ background: "var(--pr-surface)" }}>
          <div className="wrap stack" style={{ paddingBlockEnd: "clamp(80px, 9vw, 128px)", gap: 40 }}>
            <h2 className="h2">Pivotroom today</h2>
            <div className="nums">
              {figures.map((figure) => (
                <div key={figure.label}>
                  <CountUp value={figure.value} className="d num" />
                  <span className="muted">{figure.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <AboutRules />

      <section style={{ background: "var(--pr-mist)" }}>
        <div className="wrap section split">
          <div className="stack" style={{ gap: 16 }}>
            <h2 className="h2">How a company joins the network</h2>
            <p className="muted" style={{ margin: 0, maxWidth: "44ch" }}>
              Every company passes the same checks before anyone can find it, on the free plan or a paid one.
            </p>
          </div>
          <ol className="steplist">
            {COMPANY_CHECKS.map((step) => (
              <li key={step.n}>
                <span className="muted num" style={{ fontSize: 14, fontWeight: 500 }}>
                  {step.n}
                </span>
                <span className="stack" style={{ gap: 2 }}>
                  <span className="d" style={{ fontSize: 19 }}>
                    {step.title}
                  </span>
                  <span className="muted" style={{ fontSize: 15 }}>
                    {step.body}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ink" style={{ background: "var(--pr-ink)", color: "var(--pr-on-ink)" }}>
        <div className="wrap section split">
          <div className="stack" style={{ gap: 16 }}>
            <h2 className="h2">How someone becomes a Pivotroom expert</h2>
            <p style={{ margin: 0, color: "var(--pr-slate-light)", maxWidth: "44ch" }}>
              Not everyone who applies is listed. Every expert passes the same checks, however well known they are.
            </p>
          </div>
          <ol className="steplist">
            {VETTING.map((step) => (
              <li key={step.n} style={{ borderColor: "#262a31" }}>
                <span className="num" style={{ fontSize: 14, fontWeight: 500, color: "var(--pr-slate-light)" }}>
                  {step.n}
                </span>
                <span className="stack" style={{ gap: 2 }}>
                  <span className="d" style={{ fontSize: 19 }}>
                    {step.title}
                  </span>
                  <span style={{ fontSize: 15, color: "var(--pr-slate-light)" }}>{step.body}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section style={{ background: "var(--pr-surface)" }}>
        <div className="wrap section stack" style={{ gap: 40 }}>
          <div className="stack" style={{ gap: 12 }}>
            <h2 className="h2">The people behind it</h2>
            <p className="muted" style={{ margin: 0, maxWidth: "60ch" }}>
              A small team in Addis Ababa that has spent years getting the right people into the same room. We built
              Pivotroom so the right connection can happen for any company, not only the well connected.
            </p>
          </div>
          <div className="team">
            {TEAM.map((person) => {
              const photo = person.photo ?? (person.expertSlug ? photoBySlug.get(person.expertSlug) : null);
              return (
                <div key={person.name} className="stack" style={{ gap: 14 }}>
                  <div className="ph">
                    {photo ? (
                      // eslint-disable-next-line @next/next/no-img-element -- signed storage URL or static file
                      <img src={photo} alt={person.name} />
                    ) : (
                      <span className="initials" aria-hidden="true">
                        {initialsOf(person.name)}
                      </span>
                    )}
                  </div>
                  <div className="stack" style={{ gap: 2 }}>
                    <span className="d" style={{ fontSize: 20 }}>
                      {person.name}
                    </span>
                    <span className="muted" style={{ fontSize: 15 }}>
                      {person.role}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section style={{ background: "var(--pr-surface)" }}>
        <div className="wrap stack" style={{ paddingBlockEnd: "clamp(80px, 9vw, 128px)", gap: 32 }}>
          <h2 className="h2">Where to go from here</h2>
          <div className="ctas2">
            <Link href="/experts">
              <span className="muted" style={{ fontSize: 14, fontWeight: 500 }}>
                For clients
              </span>
              <span className="d" style={{ fontSize: 26, lineHeight: 1.2 }}>
                Find the person who has already solved what you&apos;re facing.
              </span>
              <span className="link-arrow" style={{ color: "var(--pr-blue)" }}>
                Find an expert{" "}
                <span className="ms af" aria-hidden="true">
                  arrow_forward
                </span>
              </span>
            </Link>
            <Link href="/become-an-expert" className="dark">
              <span style={{ fontSize: 14, fontWeight: 500, color: "var(--pr-slate-light)" }}>For experts</span>
              <span className="d" style={{ fontSize: 26, lineHeight: 1.2 }}>
                Somebody needs exactly what you know. Give them an hour, at your price.
              </span>
              <span className="link-arrow" style={{ color: "var(--pr-blue-on-ink)" }}>
                Become an expert{" "}
                <span className="ms af" aria-hidden="true">
                  arrow_forward
                </span>
              </span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
