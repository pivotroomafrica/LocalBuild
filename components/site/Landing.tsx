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
  const startHref = waitlistOn
    ? "/waitlist"
    : `/auth/signup?next=${encodeURIComponent("/app/onboarding")}`;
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
        <h1 className="ld-title">
          {copy.hero.title}
          {copy.hero.titleAccent ? (
            <>
              {" "}
              <span className="ld-accent">{copy.hero.titleAccent}</span>
            </>
          ) : null}
        </h1>
        <p className="ld-lead">{copy.hero.lead}</p>
        <div className="ld-ctas">
          <Link href={startHref} className="btn btn-ink lg">
            {startLabel}
          </Link>
          <Link href="/become-an-expert" className="btn btn-line lg">
            {copy.hero.ctaExperts}
          </Link>
        </div>
        <ul className="ld-trust">
          {copy.trust.map((item, index) => (
            <li key={item}>
              <span className="ms" aria-hidden="true">
                {TRUST_ICONS[index] ?? "check"}
              </span>
              {item}
            </li>
          ))}
        </ul>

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
        <h2 className="ld-h2">
          <Accent text={copy.how.title} />
        </h2>
        <ol className="ld-steps">
          {copy.how.steps.map((step, index) => (
            <li key={step.title}>
              <span className="ld-step-n num">{index + 1}</span>
              <span className="ms ld-step-icon" aria-hidden="true">
                {step.icon}
              </span>
              <h3>{step.title}</h3>
              {step.text ? <p>{step.text}</p> : null}
            </li>
          ))}
        </ol>
      </section>

      <section className="ld-section wrap" id="experts">
        <h2 className="ld-h2">
          <Accent text={copy.bookExperts.title} />
        </h2>
        <p className="ld-sub">{copy.bookExperts.lead}</p>
        <div className="ld-features ld-features-4">
          {copy.bookExperts.items.map((item) => (
            <div key={item.title} className="ld-feature">
              <span className="ms ld-feature-icon" aria-hidden="true">
                {item.icon}
              </span>
              <h3>{item.title}</h3>
              {item.text ? <p>{item.text}</p> : null}
            </div>
          ))}
        </div>
        <div className="ld-ctas ld-ctas-left">
          <Link href="/experts" className="btn btn-ink lg">
            {copy.bookExperts.cta}
          </Link>
        </div>
      </section>

      <section className="ld-section wrap" id="opportunities">
        <div className="ld-weekly">
          <div>
            <h2 className="ld-h2">
              <Accent text={copy.weekly.title} />
            </h2>
            {copy.weekly.lead ? (
              <p className="ld-sub">{copy.weekly.lead}</p>
            ) : null}
            <ul className="ld-points">
              {copy.weekly.points.map((point) => (
                <li key={point.title}>
                  <span className="ms" aria-hidden="true">
                    {point.icon}
                  </span>
                  <div>
                    <h3>{point.title}</h3>
                    {point.text ? <p>{point.text}</p> : null}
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

      <section className="ld-section wrap" id="pipeline">
        <h2 className="ld-h2">
          <Accent text={copy.pipeline.title} />
        </h2>
        {copy.pipeline.lead ? (
          <p className="ld-sub">{copy.pipeline.lead}</p>
        ) : null}
        <ol className="ld-stages">
          {copy.pipeline.stages.map((stage, index) => (
            <li
              key={stage}
              className={
                index === copy.pipeline.stages.length - 1 ? "won" : undefined
              }
            >
              {stage}
            </li>
          ))}
        </ol>
        <div className="ld-pipe ld-pipe-solo">
          {/* Illustration of one opportunity card: no real company. */}
          <div className="ld-opp" aria-hidden="true">
            <div className="ld-opp-head">
              <i className="ld-logo" />
              <div>
                <i className="ld-line w60" />
                <span>{copy.pipeline.card.interest}</span>
              </div>
              <span className="ms ld-ok">verified</span>
              <em>{copy.pipeline.card.tag}</em>
            </div>
            <p className="ld-opp-label">{copy.pipeline.card.whyLabel}</p>
            <p className="ld-opp-text">{copy.pipeline.card.why}</p>
            <p className="ld-opp-label">{copy.pipeline.card.nextLabel}</p>
            <p className="ld-opp-text">{copy.pipeline.card.next}</p>
            <div className="ld-opp-actions">
              {copy.pipeline.card.actions.map((action, index) => (
                <span key={action} className={index === 1 ? "main" : undefined}>
                  {action}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="ld-section wrap" id="teams">
        <h2 className="ld-h2">
          <Accent text={copy.teams.title} />
        </h2>
        {copy.teams.lead ? <p className="ld-sub">{copy.teams.lead}</p> : null}
        <div className="ld-teams">
          {copy.teams.items.map((item) => (
            <div key={item.title} className="ld-team">
              <span className="ms" aria-hidden="true">
                {item.icon}
              </span>
              <h3>{item.title}</h3>
              <p>{item.example}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="ld-section wrap" id="trust">
        <div className="ld-safety">
          <h2 className="ld-h2">
            <Accent text={copy.safety.title} />
          </h2>
          {copy.safety.lead ? (
            <p className="ld-sub">{copy.safety.lead}</p>
          ) : null}
          <div className="ld-safety-grid">
            {copy.safety.items.map((item) => (
              <div key={item.title}>
                <span className="ms" aria-hidden="true">
                  {item.icon}
                </span>
                <h3>{item.title}</h3>
                {item.text ? <p>{item.text}</p> : null}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="ld-section wrap" id="compare">
        <h2 className="ld-h2">
          <Accent text={copy.compare.title} />
        </h2>
        <p className="ld-sub">{copy.compare.lead}</p>
        <div className="ld-table-wrap">
          <table className="ld-table ld-compare">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">
                    {copy.compare.title.replace("|", "")}
                  </span>
                </th>
                {copy.compare.cols.map((col, index) => (
                  <th
                    key={col}
                    scope="col"
                    className={index === 0 ? "ours" : undefined}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {copy.compare.rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {row.marks.map((mark, index) => (
                    <td
                      key={index}
                      className={index === 0 ? "ours" : undefined}
                    >
                      <Mark mark={mark} legend={copy.compare.legend} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {stats.length ? (
        <section className="ld-section wrap">
          <h2 className="ld-h2">
            <Accent text={copy.teaser.title} />
          </h2>
          <div className="ld-stats">
            {stats.map((stat) => (
              <div key={stat.label} className="ld-stat">
                <strong className="num">
                  {stat.value.toLocaleString("en-US")}
                </strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
          <p className="ld-note">{copy.teaser.note}</p>
        </section>
      ) : null}

      <section className="ld-section wrap" id="pricing">
        <h2 className="ld-h2">
          <Accent text={copy.pricing.title} />
        </h2>
        <p className="ld-sub">{copy.pricing.lead}</p>
        <div className="ld-plans">
          <div className="ld-plan ld-plan-free">
            <h3>{copy.pricing.freePlan.name}</h3>
            <p className="ld-plan-for">{copy.pricing.freePlan.tagline}</p>
            <p className="ld-price">
              <strong className="num">{copy.pricing.freePlan.price}</strong>{" "}
              <span>{copy.pricing.freePlan.per}</span>
            </p>
            <ul>
              {copy.pricing.freePlan.features.map((feature) => (
                <li key={feature}>
                  <span className="ms" aria-hidden="true">
                    check
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
            <Link href={startHref} className="btn btn-line md">
              {waitlistOn ? copy.nav.waitlist : copy.pricing.freePlan.cta}
            </Link>
          </div>
          {copy.pricing.plans.map((plan, index) => (
            <div
              key={plan.name}
              className={`ld-plan${index === 1 ? " popular" : ""}`}
            >
              {index === 1 ? (
                <span className="ld-plan-tag">{copy.pricing.popular}</span>
              ) : null}
              <h3>{plan.name}</h3>
              <p className="ld-plan-for">{copy.pricing.taglines[index]}</p>
              <p className="ld-price">
                <strong className="num">{plan.price}</strong>{" "}
                <span>{copy.pricing.perYear}</span>
              </p>
              <p className="ld-plan-month">{copy.pricing.monthly[index]}</p>
              <p className="ld-plan-six">{copy.pricing.sixMonth[index]}</p>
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
              <Link
                href={startHref}
                className={`btn ${index === 1 ? "btn-ink" : "btn-line"} md`}
              >
                {waitlistOn ? copy.nav.waitlist : copy.pricing.choose}
              </Link>
            </div>
          ))}
        </div>
        <p className="ld-note">{copy.pricing.free}</p>

        <details className="ld-more">
          <summary>{copy.planTable.title}</summary>
          <div className="ld-table-wrap">
            <table className="ld-table ld-plan-table">
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr-only">{copy.planTable.title}</span>
                  </th>
                  <th scope="col">{copy.planTable.free}</th>
                  {copy.pricing.plans.map((plan, index) => (
                    <th
                      key={plan.name}
                      scope="col"
                      className={index === 1 ? "ours" : undefined}
                    >
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              {copy.planTable.groups.map((group) => (
                <tbody key={group.title}>
                  <tr className="ld-group">
                    <th scope="rowgroup" colSpan={5}>
                      {group.title}
                    </th>
                  </tr>
                  {group.rows.map((row) => (
                    <tr key={row.label}>
                      <th scope="row">
                        {row.label}
                        {row.soon ? (
                          <span className="ld-soon">{copy.planTable.soon}</span>
                        ) : null}
                      </th>
                      {row.values.map((value, index) => (
                        <td
                          key={index}
                          className={index === 2 ? "ours" : undefined}
                        >
                          {value === "y" || value === "n" ? (
                            <Mark mark={value} legend={copy.compare.legend} />
                          ) : (
                            value
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
          <p className="ld-note">{copy.planTable.note}</p>
        </details>
      </section>

      <section className="ld-section wrap">
        <div className="ld-experts">
          <div>
            <h2 className="ld-h2">
              <Accent text={copy.forExperts.title} />
            </h2>
            {copy.forExperts.text ? <p>{copy.forExperts.text}</p> : null}
          </div>
          <Link href="/become-an-expert" className="btn btn-ink md">
            {copy.forExperts.cta}
          </Link>
        </div>
      </section>

      <section className="ld-section wrap">
        <h2 className="ld-h2">
          <Accent text={copy.faq.title} />
        </h2>
        <div className="ld-faq">
          {copy.faq.items.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="ld-section wrap">
        <div className="ld-final">
          <h2 className="ld-h2">
            <Accent text={copy.finalCta.title} />
          </h2>
          {copy.finalCta.text ? <p>{copy.finalCta.text}</p> : null}
          <Link href={startHref} className="btn btn-ink lg">
            {startLabel}
          </Link>
        </div>
      </section>
    </div>
  );
}

/** Headline with an optional blue part: everything after "|" is blue. */
function Accent({ text }: { text: string }) {
  const at = text.indexOf("|");
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span className="ld-accent">{text.slice(at + 1)}</span>
    </>
  );
}

const TRUST_ICONS = ["verified", "handshake", "translate"];

/** Yes / partly / no mark for the comparison tables, with a text label for screen readers. */
function Mark({
  mark,
  legend,
}: {
  mark: "y" | "p" | "n";
  legend: { yes: string; part: string; no: string };
}) {
  const icon =
    mark === "y"
      ? "check_circle"
      : mark === "p"
        ? "radio_button_partial"
        : "remove";
  const label =
    mark === "y" ? legend.yes : mark === "p" ? legend.part : legend.no;
  return (
    <span className={`ld-mark ${mark}`} title={label}>
      <span className="ms" aria-hidden="true">
        {icon}
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
