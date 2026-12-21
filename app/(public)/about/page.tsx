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
    title: "They tell us who they are",
    body: "Name, what they sell, what they need and where they work.",
  },
  {
    n: "02",
    title: "We check the paperwork",
    body: "Our team checks the business licence or TIN by hand.",
  },
  {
    n: "03",
    title: "The profile must be complete",
    body: "No real profile, no matches. Every match needs something solid to go on.",
  },
  {
    n: "04",
    title: "Contact only by consent",
    body: "Companies accept or decline each request. Phone numbers stay private until both sides agree.",
  },
]

const VETTING = [
  {
    n: "01",
    title: "They apply",
    body: "With what they have built, who they help and what they charge.",
  },
  {
    n: "02",
    title: "We check the record",
    body: "Our team reviews every application and the track record behind it.",
  },
  {
    n: "03",
    title: "We test the fit",
    body: "Can they give a plain answer to a real problem in one session? If not, they are not listed.",
  },
  {
    n: "04",
    title: "Clients keep them honest",
    body: "Every client can leave a review. Experts who stop delivering stop being shown.",
  },
]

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
              In East Africa, business runs on who you know.{" "}
              <span style={{ color: "var(--pr-blue)" }}>We&apos;ll introduce you.</span>
            </h1>
            <p className="ah-p">
              Most companies aren&apos;t connected to the right distributor, supplier, buyer or adviser. Tell Pivotroom
              what you need. It finds them in a verified network, tells you why each one fits, and brings new matches
              every Monday.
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
              Every business owner here knows the feeling. The distributor who could double your sales is two towns
              away. The supplier who delivers on time is a friend of a friend. The banker who understands your sector
              doesn&apos;t answer cold calls.
            </p>
            <p style={{ margin: 0 }}>
              If you know them, you grow. If you don&apos;t, you search for months, or you guess. Guessing is
              expensive.
            </p>
            <p style={{ margin: 0 }}>
              Pivotroom puts those people within reach. Tell us what your company needs, in English or Amharic. We find
              the verified companies and vetted experts who fit, and tell you why.
            </p>
            <p style={{ margin: 0 }}>Then we keep looking, every Monday.</p>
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
            <h2 className="h2">Every company is checked. No exceptions.</h2>
            <p className="muted" style={{ margin: 0, maxWidth: "44ch" }}>
              Free plan or paid, the same four steps before anyone can find you.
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
            <h2 className="h2">Not every expert who applies is listed.</h2>
            <p style={{ margin: 0, color: "var(--pr-slate-light)", maxWidth: "44ch" }}>
              Every expert passes the same four checks, however well known they are.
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
            <h2 className="h2">The people who make the introductions</h2>
            <p className="muted" style={{ margin: 0, maxWidth: "60ch" }}>
              A small team in Addis Ababa. We have spent years putting the right people in the same room. Pivotroom
              lets us do it for every company, not only the well connected.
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
          <h2 className="h2">Who should you meet next?</h2>
          <div className="ctas2">
            <Link href={`/auth/signup?next=${encodeURIComponent("/app/onboarding")}`}>
              <span className="muted" style={{ fontSize: 14, fontWeight: 500 }}>
                For companies
              </span>
              <span className="d" style={{ fontSize: 26, lineHeight: 1.2 }}>
                Tell us what your business needs. We&apos;ll find who you should meet.
              </span>
              <span className="link-arrow" style={{ color: "var(--pr-blue)" }}>
                Create your company workspace{" "}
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
