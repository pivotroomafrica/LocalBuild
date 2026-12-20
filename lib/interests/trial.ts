/**
 * Free trial for companies on the free plan (owner decision 2026-12-20).
 * The rules live in the database (migration 080, section 2b); these are the
 * numbers and words the app shows. Keep them in step with the SQL.
 */
export const TRIAL = {
  firstLook: 3, // matches straight after approving
  perMonday: 3, // on the first Monday
  maxVisible: 6, // shown in the whole trial
  days: 14, // from the first match
  rewrites: 1,
  bonusDays: 7, // choose a plan within this many days after the end: 13 months for 12
  aiCalls: 5, // AI structuring calls per trial company (then the rule-based brief)
} as const;

export type TrialState = "available" | "waiting" | "active" | "ended" | "converted" | "none";

export type TrialInfo = {
  state: TrialState;
  startedAt: string | null;
  firstMatchAt: string | null;
  endsAt: string | null;
  visibleCount: number;
  lockedCount: number;
  rewritesLeft: number;
  bonusUntil: string | null;
  bonusMonth: boolean;
  usedElsewhere: boolean;
};

/** Trial state from organization columns (same rules as org_trial_state in SQL). */
export function trialStateOf(
  org: { plan: string; trial_started_at: string | null; trial_first_match_at: string | null; trial_ends_at: string | null },
  now: number,
): TrialState {
  if (org.plan !== "free") return org.trial_started_at ? "converted" : "none";
  if (!org.trial_started_at) return "available";
  if (!org.trial_first_match_at) return "waiting";
  return org.trial_ends_at && now < new Date(org.trial_ends_at).getTime() ? "active" : "ended";
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Addis_Ababa" });
export function trialDate(iso: string | null): string {
  return iso ? dateFmt.format(new Date(iso)) : "";
}

/** Whole days left (rounded up), never negative. */
export function daysLeft(iso: string | null, now: number): number {
  if (!iso) return 0;
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 86_400_000));
}

/** Request-time clock for server components (kept out of render bodies). */
export function nowMs(): number {
  return Date.now();
}
