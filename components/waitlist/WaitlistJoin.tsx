"use client";

import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CheckEmailHelp } from "@/components/auth/CheckEmailHelp";
import { AuthMethods, BackToMethods, type AuthMethod } from "@/components/auth/AuthMethods";
import { PhoneAuth } from "@/components/auth/PhoneAuth";
import { suggestEmail } from "@/lib/auth/emailTypos";
import { signUpForWaitlistAction, type WaitlistAccountState } from "@/lib/auth/actions";
import { NameFields } from "@/components/auth/NameFields";
import { TermsField } from "@/components/auth/TermsField";
import { CountryCityFields } from "@/components/ui/CountryCityFields";
import { PhoneField } from "@/components/ui/PhoneField";
import { TextField } from "@/components/ui/TextField";

type Who = "client" | "expert";

const WHO_KEY = "pr-wl-who";
function remember(who: Who | null) {
  try {
    if (who) window.localStorage.setItem(WHO_KEY, who);
    else window.localStorage.removeItem(WHO_KEY);
  } catch {
    /* storage blocked */
  }
}

/**
 * Two buttons, "Join as a client" and "Join as an expert"; each opens its
 * sign-up form right here (no page change). Both create a real account
 * (signUpForWaitlistAction), so on launch day people just log in. The page
 * opens the expert form from elsewhere with a #join-expert link.
 */
/** Which "Continue with ..." options are switched on in Supabase. */
export type JoinMethods = { linkedin: boolean; phone: boolean };

export function WaitlistJoin({ methods }: { methods?: JoinMethods }) {
  const [who, setWho] = useState<Who | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  function open(next: Who) {
    remember(next);
    setWho(next);
    requestAnimationFrame(() =>
      panel.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
    );
  }

  // Links elsewhere on the page (#join-expert, #join-client) open the
  // matching form here, every time they're clicked.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href="#join-expert"], a[href="#join-client"]');
      if (!link) return;
      event.preventDefault();
      const next = link.getAttribute("href") === "#join-expert" ? "expert" : "client";
      remember(next);
      setWho(next);
      requestAnimationFrame(() =>
        document.getElementById("join-forms")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    };
    // Reopen the form they were filling in last time (progress is saved).
    let last: string | null = null;
    try {
      last = window.localStorage.getItem(WHO_KEY);
    } catch {
      /* storage blocked */
    }
    const initial: Who | null =
      window.location.hash === "#join-expert" ? "expert" : last === "client" || last === "expert" ? last : null;
    if (initial) queueMicrotask(() => setWho(initial));
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <div className="wl-join" id="join-forms" data-join-forms>
      <div className="wl-choice" role="group" aria-label="Join Pivotroom">
        <button
          type="button"
          className={who === "client" ? "wl-choice-btn on" : "wl-choice-btn"}
          aria-expanded={who === "client"}
          aria-controls="wl-panel"
          onClick={() => open("client")}
        >
          <span className="ms" aria-hidden="true">
            person_search
          </span>
          <span className="wl-choice-text">
            <strong>Join as a client</strong>
            <small>I want expert advice</small>
          </span>
        </button>
        <button
          type="button"
          className={who === "expert" ? "wl-choice-btn on" : "wl-choice-btn"}
          aria-expanded={who === "expert"}
          aria-controls="wl-panel"
          onClick={() => open("expert")}
        >
          <span className="ms" aria-hidden="true">
            workspace_premium
          </span>
          <span className="wl-choice-text">
            <strong>Join as an expert</strong>
            <small>I want to share my experience</small>
          </span>
        </button>
      </div>

      <div ref={panel} id="wl-panel">
        {/* A fresh form per choice, so switching never mixes the two. */}
        {who ? (
          <JoinForm
            key={who}
            who={who}
            methods={methods}
            onClose={() => {
              remember(null);
              setWho(null);
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

type Draft = {
  step: number;
  values: Record<string, string>;
  at: number;
};
type Done = {
  status: "check-email" | "signed-in";
  as: Who;
  name?: string;
  email?: string;
  at: number;
};

const DRAFT_KEY = (who: Who) => `pr-wl-draft-${who}`;
const DONE_KEY = (who: Who) => `pr-wl-done-${who}`;
/** Saved progress is kept for 30 days on this device. */
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;
/** Fields saved as a draft. The password is never saved. */
const SAVED = ["first_name", "last_name", "email", "phone", "country", "city", "interest"] as const;

function readStored<T extends { at: number }>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const value = JSON.parse(raw) as T;
    return Date.now() - value.at < KEEP_MS ? value : null;
  } catch {
    return null;
  }
}
function writeStored(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Private mode or storage blocked: the form still works, just unsaved. */
  }
}

const noSubscribe = () => () => {};

type Step = { key: string; label: string; title: string; sub?: string };

function stepsFor(who: Who): Step[] {
  const steps: Step[] = [
    { key: "name", label: "Name", title: "What's your name?" },
    {
      key: "account",
      label: "Account",
      title: "Your email and a password",
    },
    {
      key: "contact",
      label: "Contact",
      title: "How can we reach you?",
    },
  ];
  if (who === "client")
    steps.push({
      key: "help",
      label: "Your goal",
      title: "What would you like help with?",
    });
  steps.push({
    key: "review",
    label: "Review",
    title: "Check your details",
  });
  return steps;
}

/**
 * The waitlist sign-up, one question at a time. Progress is saved on this
 * device (never the password), so leaving the page, refreshing or pressing
 * the phone's back button never loses it: back goes to the previous step,
 * and coming back later picks up where they left off. Without onClose it
 * is shown on its own (expert page).
 */
export function JoinForm({
  who,
  onClose,
  methods = { linkedin: false, phone: false },
}: {
  who: Who;
  onClose?: () => void;
  methods?: JoinMethods;
}) {
  // Read after hydration only (the server can't see this device's storage).
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [done, setDone] = useState<Done | null | undefined>(undefined);
  const [restart, setRestart] = useState<{ step: number; n: number } | null>(null);
  /** How they join: Google/LinkedIn leave the page; phone and email stay. */
  const [method, setMethod] = useState<AuthMethod | null | undefined>(undefined);

  if (!ready) return <div className="wl-more wl-steps-skeleton" aria-hidden="true" />;

  const shownDone = done === undefined ? readStored<Done>(DONE_KEY(who)) : done;
  if (shownDone) {
    const expert = shownDone.as === "expert";
    return (
      <div className="wl-done" role="status">
        <span className="wl-done-icon ms" aria-hidden="true">
          {shownDone.status === "check-email" ? "mark_email_unread" : "celebration"}
        </span>
        <h3 className="wl-done-title">
          {shownDone.status === "check-email"
            ? "Check your email"
            : `You're on the list${shownDone.name ? `, ${shownDone.name}` : ""}!`}
        </h3>
        <p className="wl-done-text">
          {shownDone.status === "check-email" ? (
            <>
              Tap the link we sent to confirm.
            </>
          ) : (
            "We'll email you when Pivotroom opens."
          )}
        </p>
        {shownDone.status === "check-email" ? (
          <CheckEmailHelp
            email={shownDone.email}
            next={expert ? "/expert/onboarding" : "/dashboard"}
            onChangeEmail={() => {
              writeStored(DONE_KEY(who), null);
              setDone(null);
              setRestart((r) => ({ step: 1, n: (r?.n ?? 0) + 1 }));
            }}
          />
        ) : null}
      </div>
    );
  }

  // Clients come back to the waitlist page (it shows "You're on the list");
  // experts go straight into the interview.
  const next = who === "expert" ? "/expert/onboarding" : "/waitlist";
  // Someone already filling in the email form carries on there.
  const chosen = method === undefined ? (restart || readStored<Draft>(DRAFT_KEY(who)) ? "email" : null) : method;

  if (chosen === null) {
    return (
      <div className="wl-more wl-steps">
        <div className="wl-choose-head">
          <h3 className="wl-step-title">{who === "expert" ? "Join as an expert" : "Join the waitlist"}</h3>
          {onClose ? (
            <button type="button" className="wl-icon-btn" onClick={onClose} aria-label="Close">
              <span className="ms" aria-hidden="true">
                close
              </span>
            </button>
          ) : null}
        </div>
        <AuthMethods next={next} linkedin={methods.linkedin} phone={methods.phone} verb="Continue" onPick={setMethod} />
        <p className="wl-steps-foot">
          Have an account? <a href={who === "expert" ? "/auth/login?next=/expert/onboarding" : "/auth/login"}>Log in</a>
        </p>
      </div>
    );
  }

  if (chosen === "phone") {
    return (
      <div className="wl-more wl-steps">
        <BackToMethods onBack={() => setMethod(null)} />
        <h3 className="wl-step-title">{who === "expert" ? "Join as an expert" : "Join the waitlist"}</h3>
        <PhoneAuth mode="signup" next={next} />
      </div>
    );
  }

  return (
    <StepForm
      key={restart?.n ?? 0}
      who={who}
      onClose={onClose}
      onBackToMethods={() => setMethod(null)}
      startAt={restart?.step}
      onDone={(value) => {
        writeStored(DONE_KEY(who), value);
        setDone(value);
      }}
    />
  );
}

function StepForm({
  who,
  onClose,
  onBackToMethods,
  startAt,
  onDone,
}: {
  who: Who;
  onClose?: () => void;
  /** Back from the first step to "Continue with Google / phone / email". */
  onBackToMethods?: () => void;
  startAt?: number;
  onDone: (done: Done) => void;
}) {
  const [state, action, pending] = useActionState<WaitlistAccountState, FormData>(signUpForWaitlistAction, {});
  const steps = stepsFor(who);
  const last = steps.length - 1;
  const [draft] = useState(() => readStored<Draft>(DRAFT_KEY(who)));
  const saved = draft?.values ?? {};
  // The password is never saved, so a returning visitor past that step
  // starts there; everything else is filled in for them.
  const resumed = startAt === undefined && (draft?.step ?? 0) > 1;
  const [step, setStep] = useState(() => Math.min(startAt ?? (resumed ? 1 : (draft?.step ?? 0)), last));
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  /** Furthest step reached, so the forward arrow can return to it. */
  const [furthest, setFurthest] = useState(() => Math.min(Math.max(step, draft?.step ?? 0), last));
  const [summary, setSummary] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const stepRef = useRef(step);
  /** How many of our own step entries sit behind this one in the browser history. */
  const depthRef = useRef(0);
  const expert = who === "expert";

  function collect(): Record<string, string> {
    const form = formRef.current;
    if (!form) return {};
    const data = new FormData(form);
    return Object.fromEntries(SAVED.map((key) => [key, String(data.get(key) ?? "")]));
  }

  function save(atStep = stepRef.current) {
    if (!formRef.current) return;
    writeStored(DRAFT_KEY(who), { step: atStep, values: collect(), at: Date.now() } satisfies Draft);
  }

  function show(next: number, push: boolean) {
    setDir(next < stepRef.current ? "back" : "fwd");
    stepRef.current = next;
    setStep(next);
    setFurthest((reached) => Math.max(reached, next));
    if (next === last) setSummary(collect());
    save(next);
    if (push) {
      window.history.pushState({ ...window.history.state, wlStep: next, wlWho: who }, "");
      depthRef.current += 1;
    }
    requestAnimationFrame(() => {
      const box = formRef.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      if (rect.top < 0 || rect.top > window.innerHeight * 0.6) box.scrollIntoView({ behavior: "smooth", block: "start" });
      box.querySelector<HTMLElement>(`fieldset[data-step="${next}"] input:not([type="hidden"]), fieldset[data-step="${next}"] textarea`)?.focus({ preventScroll: true });
    });
  }

  // Back/forward buttons (and the phone's back gesture) move between steps
  // instead of leaving the page.
  useEffect(() => {
    window.history.replaceState({ ...window.history.state, wlStep: stepRef.current, wlWho: who }, "");
    const onPop = (event: PopStateEvent) => {
      const target = event.state?.wlWho === who && typeof event.state.wlStep === "number" ? event.state.wlStep : 0;
      depthRef.current = Math.max(0, depthRef.current + (target > stepRef.current ? 1 : -1));
      if (target !== stepRef.current) show(Math.min(target, last), false);
    };
    window.addEventListener("popstate", onPop);
    // Keep the draft fresh even for fields that update without a typing event.
    const timer = window.setInterval(() => save(), 3000);
    const onHide = () => save();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("pagehide", onHide);
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Success: remember it on this device, so coming back shows the result.
  useEffect(() => {
    if (state.status) {
      onDone({ status: state.status, as: state.as ?? who, name: state.name, email: state.email, at: Date.now() });
    } else if (state.error && /email|password/i.test(state.error) && stepRef.current !== 1) {
      // A server error about the email or password belongs on that step.
      show(1, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  /** The step's first field that isn't filled in properly (on the last
   * step, every step is checked again). */
  function firstInvalid(upTo: number): { index: number; field: HTMLElement } | null {
    const form = formRef.current;
    if (!form) return null;
    for (let index = 0; index <= upTo; index++) {
      const fields = Array.from(
        form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
          `fieldset[data-step="${index}"] input, fieldset[data-step="${index}"] select, fieldset[data-step="${index}"] textarea`,
        ),
      );
      const bad = fields.find((field) => field.type !== "hidden" && !field.checkValidity());
      if (bad) return { index, field: bad };
    }
    return null;
  }

  /** Back one step: through the browser history when we added the entry, so
   * the phone's back button and this button always agree. */
  function goBack() {
    if (depthRef.current > 0) {
      window.history.back();
    } else {
      show(Math.max(0, step - 1), false);
      window.history.replaceState({ ...window.history.state, wlStep: stepRef.current, wlWho: who }, "");
    }
  }

  /** Forward one step, back towards the furthest step reached. The step
   * being left must still be filled in properly. */
  function goForward() {
    const bad = firstInvalid(step);
    if (bad) {
      if (bad.index !== step) show(bad.index, true);
      requestAnimationFrame(() => (bad.field as HTMLInputElement).reportValidity());
      return;
    }
    show(Math.min(step + 1, last), true);
  }
  const canGoForward = step < Math.min(furthest, last);

  const current = steps[step];
  const typo = summary.email ? suggestEmail(summary.email) : null;
  const place = [summary.city, summary.country].filter(Boolean).join(", ");

  return (
    <form
      ref={formRef}
      action={action}
      className="wl-more wl-steps"
      data-dir={dir}
      noValidate
      onInput={() => save()}
      onChange={() => save()}
      onSubmit={(event) => {
        const bad = firstInvalid(step);
        if (bad) {
          event.preventDefault();
          if (bad.index !== step) show(bad.index, true);
          requestAnimationFrame(() => (bad.field as HTMLInputElement).reportValidity());
          return;
        }
        if (step < last) {
          event.preventDefault();
          show(step + 1, true);
        }
      }}
    >
      <input type="hidden" name="as" value={who} />

      <div className="wl-steps-top">
        <button
          type="button"
          className="wl-icon-btn"
          onClick={step > 0 ? goBack : onBackToMethods}
          aria-label={step > 0 ? "Back" : "Other ways to join"}
          style={{ visibility: step > 0 || onBackToMethods ? "visible" : "hidden" }}
          tabIndex={step > 0 || onBackToMethods ? 0 : -1}
        >
          <span className="ms" aria-hidden="true">
            arrow_back
          </span>
        </button>
        {furthest > 0 ? (
          <button
            type="button"
            className="wl-icon-btn wl-fwd"
            onClick={goForward}
            disabled={!canGoForward}
            aria-label="Forward"
          >
            <span className="ms" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        ) : null}
      <ol className="wl-track" aria-label={`Step ${step + 1} of ${steps.length}: ${current.label}`}>
        {steps.map((item, index) => (
          <li key={item.key} className={index < step ? "done" : index === step ? "on" : undefined}>
            <button
              type="button"
              disabled={index >= step}
              onClick={() => show(index, true)}
              aria-label={index < step ? `Go back to ${item.label}` : item.label}
            >
              <span className="wl-seg" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
        {onClose ? (
          <button type="button" className="wl-icon-btn" onClick={onClose} aria-label="Close (your answers are kept)">
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        ) : null}
      </div>

      <div className="wl-step-head" key={`head-${step}`}>
        <h3 className="wl-step-title">{current.title}</h3>
        {current.sub ? <p className="wl-step-sub">{current.sub}</p> : null}
      </div>

      {state.error ? (
        <p className="notice err" role="alert" style={{ margin: 0 }}>
          {state.error}
        </p>
      ) : null}

      <fieldset data-step={0} className="wl-step" hidden={step !== 0}>
        <legend className="sr-only">{steps[0].title}</legend>
        <NameFields defaults={{ first: saved.first_name, last: saved.last_name }} />
      </fieldset>

      <fieldset data-step={1} className="wl-step" hidden={step !== 1}>
        <legend className="sr-only">{steps[1].title}</legend>
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          defaultValue={saved.email}
          required
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          hint="At least 8 characters"
          required
        />
      </fieldset>

      <fieldset data-step={2} className="wl-step" hidden={step !== 2}>
        <legend className="sr-only">{steps[2].title}</legend>
        <PhoneField label="Phone number" defaultValue={saved.phone || undefined} required />
        <CountryCityFields defaultCountry={saved.country || undefined} defaultCity={saved.city || undefined} required />
      </fieldset>

      {!expert ? (
        <fieldset data-step={3} className="wl-step" hidden={step !== 3}>
          <legend className="sr-only">{steps[3].title}</legend>
          <div className="field">
            <label className="label" htmlFor="wl-interest">
              In a sentence <span className="wl-optional">(optional)</span>
            </label>
            <textarea
              id="wl-interest"
              name="interest"
              className="input"
              rows={4}
              maxLength={1000}
              defaultValue={saved.interest}
              placeholder="e.g. Investing in agro-processing, getting a bank loan, entering the export market…"
            />
          </div>
        </fieldset>
      ) : null}

      <fieldset data-step={last} className="wl-step" hidden={step !== last}>
        <legend className="sr-only">{steps[last].title}</legend>
        <dl className="wl-review">
          <div className="wl-review-row">
            <dt>Name</dt>
            <dd>{[summary.first_name, summary.last_name].filter(Boolean).join(" ") || "—"}</dd>
            <button type="button" onClick={() => show(0, true)}>
              Edit
            </button>
          </div>
          <div className={typo ? "wl-review-row email warn" : "wl-review-row email"}>
            <dt>Email</dt>
            <dd>
              <strong className="wl-review-email">{summary.email || "—"}</strong>
              {typo ? (
                <span className="wl-review-typo">
                  <span className="ms" aria-hidden="true">
                    warning
                  </span>
                  <span>
                    Did you mean <strong>{typo}</strong>?
                  </span>
                </span>
              ) : null}
            </dd>
            <button type="button" onClick={() => show(1, true)}>
              Edit
            </button>
          </div>
          <div className="wl-review-row">
            <dt>Phone</dt>
            <dd>{summary.phone || "—"}</dd>
            <button type="button" onClick={() => show(2, true)}>
              Edit
            </button>
          </div>
          <div className="wl-review-row">
            <dt>Based in</dt>
            <dd>{place || "—"}</dd>
            <button type="button" onClick={() => show(2, true)}>
              Edit
            </button>
          </div>
          {!expert ? (
            <div className="wl-review-row">
              <dt>Help with</dt>
              <dd>{summary.interest || <span className="wl-optional">Not added</span>}</dd>
              <button type="button" onClick={() => show(3, true)}>
                Edit
              </button>
            </div>
          ) : null}
        </dl>
        <TermsField />
      </fieldset>

      {/* Hidden from people; bots fill it in. */}
      <div className="wl-hp" aria-hidden="true">
        <label htmlFor={`wl-website-${who}`}>Website</label>
        <input id={`wl-website-${who}`} name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="wl-step-actions">
        {step < last ? (
          <button type="submit" className="btn btn-ink lg wl-step-next">
            Continue
          </button>
        ) : (
          <button type="submit" className="btn btn-ink lg wl-step-next" disabled={pending}>
            {pending ? "Creating…" : expert ? "Create account" : "Join the waitlist"}
          </button>
        )}
      </div>

      <p className="wl-steps-foot">
        Have an account? <a href={expert ? "/auth/login?next=/expert/onboarding" : "/auth/login"}>Log in</a>
      </p>
    </form>
  );
}

/**
 * Phones: once the join buttons have scrolled away, a bar at the bottom
 * keeps both choices one tap away (they open the forms at the top).
 */
export function WaitlistStickyBar({ expertOnly = false }: { expertOnly?: boolean }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const target = document.querySelector("[data-join-forms]");
    if (!target || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShow(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={show ? "wl-sticky on" : "wl-sticky"} aria-hidden={!show}>
      {expertOnly ? (
        <a href="#apply" className="btn btn-ink md wl-sticky-one" tabIndex={show ? 0 : -1}>
          Apply as an expert
        </a>
      ) : (
        <>
          <a href="#join-client" className="btn btn-ink md" tabIndex={show ? 0 : -1}>
            Join as a client
          </a>
          <a href="#join-expert" className="btn btn-line md" tabIndex={show ? 0 : -1}>
            I&apos;m an expert
          </a>
        </>
      )}
    </div>
  );
}
