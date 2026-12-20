import Link from "next/link";
import { LanguageSwitch } from "@/components/site/LanguageSwitch";
import type { Lang, LandingCopy } from "@/lib/i18n/landing";
import type { LandingTeaser } from "@/lib/public/teaser";
import "./landing.css";

/**
 * Pivotroom v3 landing page (logged-out). Shows what the company app does,
 * real counts only (no expert names or photos), full prices, and the CTA:
 * "Join the waitlist" while the waitlist is on, "Create your company
 * workspace" after launch.
 */
export function Landing({
  copy,
  lang,
  teaser,
  waitlistOn,
}: {
  copy: LandingCopy;
  lang: Lang;
  teaser: LandingTeaser;
  waitlistOn: boolean;
}) {
  const startHref = waitlistOn ? "/waitlist" : `/auth/signup?next=${encodeURIComponent("/app/onboarding")}`;
  const startLabel = waitlistOn ? copy.hero.ctaWaitlist : copy.hero.ctaStart;
  const stats = [
    { value: teaser.experts, label: copy.teaser.experts },
    { value: teaser.fields, label: copy.teaser.fields },
    { value: teaser.companies, label: copy.teaser.companies },
  ].filter((stat) => stat.value > 0);

  return (
    <div className="ld" lang={lang}>
      <section className="ld-hero wrap">
        <div className="ld-hero-top">
          <p className="ld-kicker">{copy.hero.kicker}</p>
          <LanguageSwitch lang={lang} label={copy.langLabel} />
        </div>
        <h1 className="ld-title">{copy.hero.title}</h1>
        <p className="ld-lead">{copy.hero.lead}</p>
        <div className="ld-ctas">
          <Link href={startHref} className="btn btn-ink lg">
            {startLabel}
          </Link>
          <Link href="/become-an-expert" className="btn btn-line lg">
            {copy.hero.ctaExperts}
          </Link>
        </div>

        {/* Looping illustration of the app: no real data. */}
        <div className="ld-preview" aria-hidden="true">
          <div className="ld-pv-bar">
            <span />
            <span />
            <span />
          </div>
          <div className="ld-pv-body">
            <p className="ld-pv-msg ld-pv-1">{copy.preview.request}</p>
            <div className="ld-pv-q ld-pv-2">
              <span>{copy.preview.q1}</span>
              <b>{copy.preview.q1a}</b>
            </div>
            <div className="ld-pv-q ld-pv-3">
              <span>{copy.preview.q2}</span>
              <b>{copy.preview.q2a}</b>
            </div>
            <p className="ld-pv-label ld-pv-4">{copy.preview.experts}</p>
            <div className="ld-pv-cards ld-pv-4">
              <i />
              <i />
              <i />
            </div>
            <p className="ld-pv-label ld-pv-5">{copy.preview.companies}</p>
            <div className="ld-pv-cards ld-pv-5">
              <i />
              <i />
              <i />
            </div>
          </div>
        </div>
      </section>

      <section className="ld-section wrap" id="how">
        <h2 className="ld-h2">{copy.how.title}</h2>
        <ol className="ld-steps">
          {copy.how.steps.map((step, index) => (
            <li key={step.title}>
              <span className="ld-step-n num">{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="ld-section wrap" id="opportunities">
        <div className="ld-weekly">
          <div>
            <h2 className="ld-h2">{copy.weekly.title}</h2>
            <p className="ld-sub">{copy.weekly.lead}</p>
            <ul className="ld-points">
              {copy.weekly.points.map((point) => (
                <li key={point.title}>
                  <span className="ms" aria-hidden="true">
                    {point.icon}
                  </span>
                  <div>
                    <h3>{point.title}</h3>
                    <p>{point.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Illustration of a Monday delivery: no real companies. */}
          <div className="ld-monday" aria-hidden="true">
            <div className="ld-monday-head">
              <span className="ms">notifications</span>
              <div>
                <strong>{copy.weekly.demo.count}</strong>
                <span>
                  {copy.weekly.demo.when} · {copy.weekly.demo.interest}
                </span>
              </div>
              <em>{copy.weekly.demo.reason}</em>
            </div>
            {[0, 1, 2].map((row) => (
              <div key={row} className="ld-monday-row">
                <i className="ld-logo" />
                <div>
                  <i className="ld-line w60" />
                  <i className="ld-line w90" />
                </div>
                <span className="ms ld-ok">verified</span>
              </div>
            ))}
            <p className="ld-monday-foot">{copy.weekly.demo.noMatch}</p>
          </div>
        </div>
      </section>

      {stats.length ? (
        <section className="ld-section wrap">
          <h2 className="ld-h2">{copy.teaser.title}</h2>
          <div className="ld-stats">
            {stats.map((stat) => (
              <div key={stat.label} className="ld-stat">
                <strong className="num">{stat.value.toLocaleString("en-US")}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
          <p className="ld-note">{copy.teaser.note}</p>
        </section>
      ) : null}

      <section className="ld-section wrap" id="pricing">
        <h2 className="ld-h2">{copy.pricing.title}</h2>
        <p className="ld-sub">{copy.pricing.lead}</p>
        <div className="ld-plans">
          {copy.pricing.plans.map((plan, index) => (
            <div key={plan.name} className={`ld-plan${index === 1 ? " popular" : ""}`}>
              {index === 1 ? <span className="ld-plan-tag">{copy.pricing.popular}</span> : null}
              <h3>{plan.name}</h3>
              <p className="ld-price">
                <strong className="num">{plan.price}</strong> <span>{copy.pricing.perYear}</span>
              </p>
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <span className="ms" aria-hidden="true">
                      check
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Link href={startHref} className={`btn ${index === 1 ? "btn-ink" : "btn-line"} md`}>
                {waitlistOn ? copy.nav.waitlist : copy.pricing.choose}
              </Link>
            </div>
          ))}
        </div>
        <p className="ld-note">{copy.pricing.free}</p>
      </section>

      <section className="ld-section wrap">
        <div className="ld-experts">
          <div>
            <h2 className="ld-h2">{copy.forExperts.title}</h2>
            <p>{copy.forExperts.text}</p>
          </div>
          <Link href="/become-an-expert" className="btn btn-ink md">
            {copy.forExperts.cta}
          </Link>
        </div>
      </section>

      <section className="ld-section wrap">
        <h2 className="ld-h2">{copy.faq.title}</h2>
        <div className="ld-faq">
          {copy.faq.items.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
