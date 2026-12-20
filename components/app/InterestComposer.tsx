"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveInterestAction, structureInterestAction } from "@/lib/interests/actions";
import { EMPTY_BRIEF, type BriefQuestion, type InterestBrief } from "@/lib/interests/brief";
import { INTEREST_CATEGORIES, VISIBILITY_OPTIONS } from "@/lib/interests/constants";

type ListField = "needs" | "regions" | "company_types" | "industries";
const LIST_FIELDS: ListField[] = ["needs", "regions", "company_types", "industries"];

export type ComposerInitial = {
  id: string;
  rawText: string;
  brief: InterestBrief;
  visibility: string;
  status: string;
};

const EXAMPLES = [
  "We are looking for distributors in Oromia for our new bottled juice.",
  "We need a supplier of food-grade packaging and labels in Addis Ababa.",
  "Looking for a bank or microfinance that lends to SMEs for equipment.",
];

function splitList(text: string): string[] {
  return text
    .split(/,|\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function toTexts(brief: InterestBrief): Record<ListField, string> {
  return {
    needs: brief.needs.join(", "),
    regions: brief.regions.join(", "),
    company_types: brief.company_types.join(", "),
    industries: brief.industries.join(", "),
  };
}

/**
 * New / edit interest: the employee writes freely, Pivotroom structures it
 * into a brief (AI, or rules when AI is off), asks at most 3 tap-to-answer
 * questions, and the employee edits and approves the brief.
 */
export function InterestComposer({
  orgId,
  initial,
  allowanceLeft,
  monthlyLimit,
  trial,
}: {
  orgId: string;
  initial?: ComposerInitial;
  allowanceLeft: number;
  monthlyLimit: number;
  /** Free trial: starting it, or its one rewrite (rewritesLeft 0 = no more changes). */
  trial?: { kind: "start" } | { kind: "rewrite"; rewritesLeft: number };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [step, setStep] = useState<"write" | "brief">(initial ? "brief" : "write");
  const [rawText, setRawText] = useState(initial?.rawText ?? "");
  const [brief, setBrief] = useState<InterestBrief>(initial?.brief ?? EMPTY_BRIEF);
  const [lists, setLists] = useState<Record<ListField, string>>(toTexts(initial?.brief ?? EMPTY_BRIEF));
  const [questions, setQuestions] = useState<BriefQuestion[]>([]);
  const [visibility, setVisibility] = useState(initial?.visibility ?? "admins");
  const [error, setError] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);

  const isActive = initial?.status === "active";
  const isPaused = initial?.status === "paused";
  const needsAllowance = !initial || initial.status === "draft";
  const rewriteBlocked = trial?.kind === "rewrite" && trial.rewritesLeft <= 0;

  function understand() {
    setError(null);
    startTransition(async () => {
      const result = await structureInterestAction(orgId, rawText);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBrief(result.brief);
      setLists(toTexts(result.brief));
      setQuestions(result.questions);
      setAiNote(
        result.source === "ai" ? null : "Filled in automatically from your words — please check each field.",
      );
      setStep("brief");
    });
  }

  function answer(question: BriefQuestion, option: string) {
    if (question.field === "timeframe") {
      setBrief((b) => ({ ...b, timeframe: option === "No deadline" ? "" : option }));
    } else if (question.field === "regions" && option === "All of Ethiopia") {
      setLists((l) => ({ ...l, regions: "" }));
    } else {
      setLists((l) => {
        const current = splitList(l[question.field as ListField]);
        if (current.some((item) => item.toLowerCase() === option.toLowerCase())) return l;
        return { ...l, [question.field]: [...current, option].join(", ") };
      });
    }
    setQuestions((qs) => qs.filter((q) => q !== question));
  }

  function save(activate: boolean) {
    setError(null);
    const full: InterestBrief = { ...brief };
    for (const field of LIST_FIELDS) full[field] = splitList(lists[field]);
    startTransition(async () => {
      const result = await saveInterestAction({
        orgId,
        id: initial?.id ?? null,
        rawText,
        brief: full,
        visibility,
        activate,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(
        trial && result.activated
          ? `/app/opportunities?trial=${trial.kind === "start" ? "started" : "rewritten"}`
          : `/app/interests?saved=${result.activated ? "active" : "draft"}`,
      );
      router.refresh();
    });
  }

  if (step === "write") {
    return (
      <div className="app-form">
        {error ? (
          <p className="notice err" role="alert">
            {error}
          </p>
        ) : null}
        <div className="field">
          <label htmlFor="int-text">What is your company looking for?</label>
          <textarea
            id="int-text"
            className="input"
            rows={4}
            maxLength={2000}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Write it like you'd tell a colleague: who you need, for what, and where."
          />
        </div>
        <div className="app-chips" style={{ justifyContent: "flex-start", marginTop: 0 }}>
          {EXAMPLES.map((example) => (
            <button key={example} type="button" className="app-chip" onClick={() => setRawText(example)}>
              {example}
            </button>
          ))}
        </div>
        <div>
          <button type="button" className="btn btn-ink md" disabled={pending || rawText.trim().length < 10} onClick={understand}>
            {pending ? "Reading…" : "Continue"}
          </button>
        </div>
      </div>
    );
  }

  const set = (key: keyof InterestBrief) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setBrief((b) => ({ ...b, [key]: e.target.value }));
  const setList = (key: ListField) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setLists((l) => ({ ...l, [key]: e.target.value }));

  return (
    <div className="app-form">
      {error ? (
        <p className="notice err" role="alert">
          {error}
        </p>
      ) : null}

      {questions.length ? (
        <div className="int-questions">
          {questions.map((question) => (
            <div key={question.field} className="int-question">
              <p>{question.question}</p>
              {question.options.length ? (
                <div className="app-chips" style={{ justifyContent: "flex-start", marginTop: 8 }}>
                  {question.options.map((option) => (
                    <button key={option} type="button" className="app-chip" onClick={() => answer(question, option)}>
                      {option}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      <div className="int-brief">
        <div className="int-brief-head">
          <strong>Your brief</strong>
          {aiNote ? <span className="muted">{aiNote}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="b-title">Title</label>
          <input id="b-title" className="input" maxLength={120} value={brief.title} onChange={set("title")} />
        </div>
        <div className="app-form-row">
          <div className="field">
            <label htmlFor="b-category">Looking for</label>
            <select id="b-category" className="input" value={brief.category} onChange={set("category")}>
              {INTEREST_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="b-types">Company type</label>
            <input id="b-types" className="input" value={lists.company_types} onChange={setList("company_types")} placeholder="Distributor, Wholesaler" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="b-needs">Products, services or capabilities they should have</label>
          <input id="b-needs" className="input" value={lists.needs} onChange={setList("needs")} placeholder="beverage distribution, cold storage" />
        </div>
        <div className="app-form-row">
          <div className="field">
            <label htmlFor="b-regions">Regions / towns</label>
            <input id="b-regions" className="input" value={lists.regions} onChange={setList("regions")} placeholder="Empty = anywhere" />
          </div>
          <div className="field">
            <label htmlFor="b-industries">Industry</label>
            <input id="b-industries" className="input" value={lists.industries} onChange={setList("industries")} placeholder="FMCG" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="b-objective">Goal</label>
          <input id="b-objective" className="input" maxLength={400} value={brief.objective} onChange={set("objective")} />
        </div>
        <details className="int-more">
          <summary>More details (optional)</summary>
          <div className="app-form" style={{ marginTop: 12 }}>
            <div className="app-form-row">
              <div className="field">
                <label htmlFor="b-time">Timeframe</label>
                <input id="b-time" className="input" maxLength={100} value={brief.timeframe} onChange={set("timeframe")} />
              </div>
              <div className="field">
                <label htmlFor="b-terms">Commercial terms</label>
                <input id="b-terms" className="input" maxLength={400} value={brief.commercial_terms} onChange={set("commercial_terms")} placeholder="e.g. exclusive per region" />
              </div>
            </div>
            <div className="field">
              <label htmlFor="b-qual">Qualifications</label>
              <input id="b-qual" className="input" maxLength={400} value={brief.qualifications} onChange={set("qualifications")} placeholder="e.g. own trucks, licence" />
            </div>
            <div className="field">
              <label htmlFor="b-cons">Anything to avoid</label>
              <input id="b-cons" className="input" maxLength={400} value={brief.constraints_text} onChange={set("constraints_text")} />
            </div>
            <div className="field">
              <label htmlFor="b-raw">Your original words</label>
              <textarea id="b-raw" className="input" rows={2} maxLength={2000} value={rawText} onChange={(e) => setRawText(e.target.value)} />
            </div>
          </div>
        </details>
        <div className="field">
          <label htmlFor="b-vis">Who can see this</label>
          <select id="b-vis" className="input" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
            {VISIBILITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label} — {option.hint}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="int-actions">
        {isPaused ? (
          <button type="button" className="btn btn-ink md" disabled={pending} onClick={() => save(false)}>
            {pending ? "Saving…" : "Save changes"}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-ink md"
            disabled={pending || (needsAllowance && allowanceLeft <= 0) || rewriteBlocked}
            onClick={() => save(true)}
          >
            {pending
              ? "Saving…"
              : isActive
                ? trial?.kind === "rewrite"
                  ? "Save and show new matches"
                  : "Save changes"
                : trial?.kind === "start"
                  ? "Approve and start my free trial"
                  : "Approve and start matching"}
          </button>
        )}
        {!isActive && !isPaused ? (
          <button type="button" className="btn btn-line md" disabled={pending} onClick={() => save(false)}>
            Save as draft
          </button>
        ) : null}
        {!initial ? (
          <button type="button" className="app-link-btn" onClick={() => setStep("write")}>
            Start over
          </button>
        ) : null}
      </div>
      {trial?.kind === "start" && needsAllowance ? (
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>
          Free trial: we show up to 3 matching companies straight away and up to 3 more next Monday at 8:00. Your 14
          days start with the first match.
        </p>
      ) : trial?.kind === "rewrite" ? (
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>
          {rewriteBlocked
            ? "You've used your one rewrite in the free trial. Choose a plan to change interests or add more."
            : "In the free trial you can rewrite this interest once. Saving looks for new matches straight away (up to 6 in the whole trial)."}
        </p>
      ) : needsAllowance ? (
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>
          {allowanceLeft > 0
            ? `Approving uses 1 of your company's ${monthlyLimit} new interests this month (${allowanceLeft} left). Matching runs every week; results arrive Monday 8:00.`
            : `Your company has used this month's ${monthlyLimit} new interests. Save it as a draft and approve it on the 1st.`}
        </p>
      ) : null}
    </div>
  );
}
