import Link from "next/link";
import { widenInterestAction } from "@/lib/interests/actions";
import { ranOutText } from "@/lib/interests/constants";

export type WidenOption = { kind: string; value: string; label: string; gain: number };

/**
 * An interest that has run out of companies that fit: say so honestly and
 * offer one-tap ways to find more (each with a real count). Widening is an
 * edit, so it doesn't use the monthly allowance.
 */
export function RanOutCard({
  interestId,
  shown,
  options,
  canWiden,
}: {
  interestId: string;
  shown: number;
  options: WidenOption[];
  canWiden: boolean;
}) {
  return (
    <section className="app-card ranout" role="status">
      <p className="trial-kicker">You&apos;ve seen everyone who fits</p>
      <p style={{ marginTop: 0 }}>{ranOutText(shown)}</p>
      {options.length ? (
        <>
          <h2>More companies fit if you:</h2>
          <ul className="ranout-options">
            {options.map((o) => (
              <li key={`${o.kind}:${o.value}`}>
                <span>
                  {o.label}
                  <span className="ranout-gain">
                    +{o.gain} {o.gain === 1 ? "company" : "companies"}
                  </span>
                </span>
                {canWiden ? (
                  <form action={widenInterestAction}>
                    <input type="hidden" name="id" value={interestId} />
                    <input type="hidden" name="kind" value={o.kind} />
                    <input type="hidden" name="value" value={o.value} />
                    <button type="submit" className="btn btn-line md">
                      Apply
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
          <p className="muted" style={{ margin: "10px 0 0", fontSize: 14 }}>
            {canWiden
              ? "Widening doesn't use your monthly interests. New companies arrive next Monday at 8:00."
              : "Only the person who wrote this interest can change it."}
          </p>
        </>
      ) : canWiden ? (
        <p className="muted" style={{ margin: 0 }}>
          No quick change would find more companies right now. You can still edit the interest below.
        </p>
      ) : null}
    </section>
  );
}

/** Short line for lists: links to the interest page with the options. */
export function RanOutLine({ interestId, shown, own }: { interestId: string; shown: number; own: boolean }) {
  return (
    <p className="int-noted">
      You&apos;ve seen all {shown} {shown === 1 ? "company" : "companies"} that fit so far.{" "}
      {own ? <Link href={`/app/interests/${interestId}`}>Find more →</Link> : "We'll show you new ones as they join."}
    </p>
  );
}
