"use client";

import { useState } from "react";

const RULES = [
  {
    icon: "verified",
    title: "Verified only",
    body: "Every company is checked. Every expert is vetted. Nobody buys their way in.",
    practice: [
      "Our team checks every company's licence or TIN by hand.",
      "Only complete profiles get matched.",
      "Every expert's record is reviewed before listing.",
    ],
  },
  {
    icon: "handshake",
    title: "Consent first",
    body: "Nobody gets your number, or sees what you are looking for, unless you say so.",
    practice: [
      "Companies accept or decline each request.",
      "Phone numbers stay private until both sides agree.",
      "Matched companies never see what you wrote.",
    ],
  },
  {
    icon: "target",
    title: "Honest matches",
    body: "One good match beats ten weak ones. We never pad a list to look busy.",
    practice: [
      "Every match comes with the reason it fits.",
      "No good match this week? We say so, and keep looking.",
    ],
  },
  {
    icon: "receipt_long",
    title: "Plain dealing",
    body: "The price you see is the price you pay. No surprises afterwards.",
    practice: [
      "Every price includes 15% VAT.",
      "Plans don't renew automatically.",
    ],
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
          Free plan or paid, company or expert: everyone on Pivotroom is held to
          the same four rules. Here is what each one means in practice.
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
                  <span className="rpractice">
                    <span className="ms" aria-hidden="true">
                      {rule.icon}
                    </span>
                    In practice
                  </span>
                  {rule.practice.map((line) => (
                    <span key={line} className="rline">
                      <span className="ms" aria-hidden="true">
                        check
                      </span>
                      {line}
                    </span>
                  ))}
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
