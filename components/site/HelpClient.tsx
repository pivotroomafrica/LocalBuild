"use client";

import { useMemo, useState } from "react";
import { CONTACT_EMAIL } from "@/lib/legal/content";
import { HELP_FAQS as FAQS } from "@/lib/site/helpFaqs";

const CATEGORIES = ["All", "Companies", "Plans", "Booking", "Payments", "Sessions", "Account", "Experts"];

/** /help (website design): a light card on a dark stage, search, topic
 * filter and numbered questions that open one at a time. */
export function HelpClient() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [open, setOpen] = useState(0);

  const byText = useMemo(() => {
    const term = query.trim().toLowerCase();
    return term ? FAQS.filter((faq) => `${faq.q} ${faq.a}`.toLowerCase().includes(term)) : FAQS;
  }, [query]);
  const items = category === "All" ? byText : byText.filter((faq) => faq.cat === category);

  return (
    <section className="hstage" aria-labelledby="help-title">
      <div className="hglow" aria-hidden="true" />
      <div className="hcard">
        <div className="hhead">
          <span className="hpill">
            <span className="num" style={{ color: "var(--pr-slate-light)" }}>
              {FAQS.length}
            </span>
            <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 999, background: "var(--pr-ink)" }} />
            Help and FAQ
          </span>
          <h1 id="help-title" className="d" style={{ margin: 0, fontSize: "clamp(34px, 5vw, 60px)", lineHeight: 1.04, letterSpacing: "-0.03em", textWrap: "balance" }}>
            Answers before you have to ask.
          </h1>
          <p className="muted" style={{ margin: 0, maxWidth: "46ch", fontSize: "clamp(15px, 1.3vw, 17px)" }}>
            Company workspaces, plans, matches and outreach, booking experts and managing your account, in plain words.
          </p>
          <label className="hsearch">
            <span className="ms" aria-hidden="true" style={{ fontSize: 22, color: "var(--pr-slate)" }}>
              search
            </span>
            <span className="sr">Search the help pages</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setOpen(0);
              }}
              placeholder="Search, for example refund or Google Meet"
            />
          </label>
          <div className="hcats" role="group" aria-label="Topics">
            {CATEGORIES.map((label) => {
              const count = label === "All" ? byText.length : byText.filter((faq) => faq.cat === label).length;
              return (
                <button
                  key={label}
                  type="button"
                  className="hcat"
                  aria-pressed={category === label}
                  onClick={() => {
                    setCategory(label);
                    setOpen(0);
                  }}
                >
                  {label} <span className="ct num">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {items.length > 0 ? (
          <div className="qlist">
            {items.map((faq, index) => {
              const isOpen = open === index;
              return (
                <div key={faq.q} className={isOpen ? "qi open" : "qi"}>
                  <button
                    type="button"
                    className="qrow"
                    aria-expanded={isOpen}
                    aria-controls={`qa-${index}`}
                    onClick={() => setOpen(isOpen ? -1 : index)}
                  >
                    <span className="qn num" aria-hidden="true">
                      {index + 1}
                    </span>
                    <span className="qt">
                      <span className="qc">{faq.cat}</span>
                      <span className="qq">{faq.q}</span>
                    </span>
                    <span className="qb" aria-hidden="true">
                      <span className="ms" style={{ fontSize: 20 }}>
                        {isOpen ? "close" : "add"}
                      </span>
                    </span>
                  </button>
                  {isOpen ? (
                    <div id={`qa-${index}`} className="qa" role="region">
                      <p>{faq.a}</p>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <div
            className="stack"
            style={{ padding: 28, background: "rgba(255,255,255,.7)", borderRadius: 24, gap: 8, alignItems: "center", textAlign: "center" }}
          >
            <span className="d" style={{ fontSize: 20 }}>
              No answers match &ldquo;{query}&rdquo;
            </span>
            <span className="muted">Try a shorter word, or write to us and a person will reply.</span>
            <button
              type="button"
              className="textbtn"
              style={{ minHeight: 44, fontWeight: 500 }}
              onClick={() => {
                setQuery("");
                setCategory("All");
                setOpen(0);
              }}
            >
              Clear the search
            </button>
          </div>
        )}

        <div className="stack" style={{ gap: 6, alignItems: "center", textAlign: "center" }}>
          <span className="muted" style={{ fontSize: 15 }}>
            Have any other questions?
          </span>
          <a className="mailto" href={`mailto:${CONTACT_EMAIL}`}>
            Write to {CONTACT_EMAIL}{" "}
            <span className="mi" aria-hidden="true">
              <span className="ms af" style={{ fontSize: 14 }}>
                arrow_forward
              </span>
            </span>
          </a>
          <span style={{ color: "var(--pr-slate-light)", fontSize: 13 }}>Include your booking reference if you have one. A person replies.</span>
        </div>
      </div>
    </section>
  );
}
