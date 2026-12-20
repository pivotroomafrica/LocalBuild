import Link from "next/link";
import { TRIAL, daysLeft, nowMs, trialDate, type TrialInfo } from "@/lib/interests/trial";

const PLANS_HREF = "/app/billing";

/**
 * Free-trial status for a free company: what's happening now and what a
 * plan adds. Renders nothing for paying companies or before the trial.
 */
export function TrialBanner({ trial, interestTitle }: { trial: TrialInfo; interestTitle?: string }) {
  const now = nowMs();
  if (trial.state === "waiting") {
    return (
      <section className="app-card trial-banner" role="status">
        <p className="trial-kicker">Free trial</p>
        <h2>We&apos;re looking for your first matches</h2>
        <p className="muted">
          No company fits {interestTitle ? <>&ldquo;{interestTitle}&rdquo;</> : "your interest"} well enough yet. We
          check again every week and new results arrive Monday at 8:00. Your {TRIAL.days} days start with the first
          match.
          {trial.rewritesLeft > 0 ? " You can also rewrite the interest once — clearer products and regions help." : ""}
        </p>
      </section>
    );
  }
  if (trial.state === "active") {
    const left = daysLeft(trial.endsAt, now);
    return (
      <section className="app-card trial-banner" role="status">
        <p className="trial-kicker">
          Free trial · {left} {left === 1 ? "day" : "days"} left
        </p>
        <h2>
          {trial.visibleCount} of up to {TRIAL.maxVisible} matches shown
        </h2>
        <p className="muted">
          Choose a plan before your trial ends on {trialDate(trial.endsAt)} or within {TRIAL.bonusDays} days after,
          and get <strong>13 months for the price of 12</strong>. Plans keep matching every Monday, with up to 5 new
          companies per interest each week.
        </p>
        <Link href={PLANS_HREF} className="btn btn-ink md">
          See plans
        </Link>
      </section>
    );
  }
  if (trial.state === "ended") {
    const bonusOpen = trial.bonusUntil !== null && daysLeft(trial.bonusUntil, now) > 0;
    return (
      <section className="app-card trial-banner ended" role="status">
        <p className="trial-kicker">Free trial ended {trialDate(trial.endsAt)}</p>
        <h2>Keep the matches coming every Monday</h2>
        <p className="muted">
          Your interest, matches and notes are saved.{" "}
          {trial.lockedCount
            ? `${trial.lockedCount} more ${trial.lockedCount === 1 ? "company is" : "companies are"} waiting for you. `
            : ""}
          {bonusOpen ? (
            <>
              Choose a plan by {trialDate(trial.bonusUntil)} to get <strong>13 months for the price of 12</strong>.
            </>
          ) : (
            "Choose a plan to unlock them and keep matching."
          )}
        </p>
        <Link href={PLANS_HREF} className="btn btn-ink md">
          Choose a plan
        </Link>
      </section>
    );
  }
  return null;
}

/** "N more companies fit — choose a plan to see them" (the trial's locked Monday). */
export function LockedMatches({ count, interestTitle }: { count: number; interestTitle?: string }) {
  if (count <= 0) return null;
  return (
    <section className="app-card trial-locked">
      <span className="ms" aria-hidden="true">
        lock
      </span>
      <div>
        <h2>
          {count} more {count === 1 ? "company fits" : "companies fit"}{" "}
          {interestTitle ? <>&ldquo;{interestTitle}&rdquo;</> : "your interest"}
        </h2>
        <p className="muted">
          We found them this week. Choose a plan to see who they are and why they fit — and keep getting new matches
          every Monday.
        </p>
      </div>
      <Link href={PLANS_HREF} className="btn btn-ink md">
        Unlock with a plan
      </Link>
    </section>
  );
}
