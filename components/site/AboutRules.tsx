"use client";

import { useState } from "react";

const RULES = [
  {
    icon: "verified",
    title: "Verified only",
    body: "Only checked companies and vetted experts appear. No scraped lists, no fake profiles.",
    practice: "Companies are checked with their licence or TIN; every expert's application is reviewed.",
  },
  {
    icon: "handshake",
    title: "Consent first",
    body: "Nobody gets your contact details or sees what you're looking for unless you choose.",
    practice: "Companies accept or decline a request; contact details are shared only when both agree.",
  },
  {
    icon: "target",
    title: "Honest matches",
    body: "A strong match or none. We never pad results to look busy.",
    practice: "No good match this week? We say so, and keep looking.",
  },
  {
    icon: "receipt_long",
    title: "Plain dealing",
    body: "Prices and terms are on the page before you pay. No surprises afterwards.",
    practice: "Prices include 15% VAT, and plans don't renew automatically.",
  },
];

/** About: "Four rules we don't bend" -- one card highlighted at a time. */
export function AboutRules() {
  const [active, setActive] = useState(1);

  return (
    <section className="rsec" aria-labelledby="rules-title">
      <div className="wrap rhead">
        <h2 id="rules-title" className="h2">
          Four rules
          <br />
          <span style={{ color: "var(--pr-blue)" }}>we don&apos;t bend</span>
        </h2>
        <p className="muted" style={{ margin: 0, maxWidth: "52ch" }}>
          Every decision on Pivotroom, from the way a profile looks to the way money moves, is tested against these.
        </p>
      </div>
      <div className="rgridwrap">
        <div className="wrap rgrid">
          {RULES.map((rule, index) => (
            <div key={rule.title} className="rcell">
              <button
                type="button"
                className={active === index ? "rcard on" : "rcard"}
                aria-pressed={active === index}
                onClick={() => setActive(index)}
              >
                <span className="rtag">Rule 0{index + 1}</span>
                <span className="d rt">{rule.title}</span>
                <span className="rb">{rule.body}</span>
                <span className="rfoot">
                  <span className="ms" aria-hidden="true" style={{ fontSize: 20 }}>
                    {rule.icon}
                  </span>
                  <span>{rule.practice}</span>
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
