"use client";

import { useState } from "react";

const RULES = [
  {
    icon: "verified",
    title: "Verified only",
    body: "Every company is checked. Every expert is vetted. Nobody buys their way in.",
    practice: "Companies are checked with their licence or TIN; every expert's application is reviewed.",
  },
  {
    icon: "handshake",
    title: "Consent first",
    body: "Nobody gets your number, or sees what you are looking for, unless you say so.",
    practice: "Companies accept or decline a request; contact details are shared only when both agree.",
  },
  {
    icon: "target",
    title: "Honest matches",
    body: "One good match beats ten weak ones. We never pad a list to look busy.",
    practice: "No good match this week? We say so, and keep looking.",
  },
  {
    icon: "receipt_long",
    title: "Plain dealing",
    body: "The price you see is the price you pay. No surprises afterwards.",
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
          Every decision we make, from who gets listed to how money moves, is tested against these four.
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
