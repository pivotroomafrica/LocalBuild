import type { Json } from "@/types/database";
import { emptyPlan, type AvailabilityPlan } from "@/lib/availability/plan";
import {
  EXPERT_EXPERIENCE_RANGES,
  EXPERT_EXPERIENCE_RANGE_LABELS,
  SESSION_DURATIONS,
  type ExpertExperienceRange,
  type ExpertProfile,
  type SessionDuration,
} from "@/types/expert";

/**
 * The guided onboarding's working answers (expert_profiles.onboarding_answers,
 * 059). Shared by the client flow and the server actions; nothing here is
 * server-only.
 */

export const DRAFT_FIELDS = [
  "headline",
  "short_bio",
  "expertise_summary",
  "problems_help_with",
  "who_i_help",
  "career_highlights",
] as const;
export type DraftField = (typeof DRAFT_FIELDS)[number];
export type Drafts = Record<DraftField, string>;

export const DRAFT_LABELS: Record<DraftField, string> = {
  headline: "Headline",
  short_bio: "About you",
  expertise_summary: "Your expertise",
  problems_help_with: "Problems you help with",
  who_i_help: "Who you help",
  career_highlights: "Career highlights",
};

/** Same limits as lib/validation/expert.ts. */
export const DRAFT_LIMITS: Record<DraftField, number> = {
  headline: 160,
  short_bio: 1500,
  expertise_summary: 1500,
  problems_help_with: 1500,
  who_i_help: 1000,
  career_highlights: 1500,
};

export type ExperienceRow = { title: string; organization: string; start_year: string; end_year: string };

/** "Which best describes you?" -- asked before the role, so role ideas and
 * the company question fit (a founder names their business, an employee
 * their employer). Up to two: plenty of experts run a business and hold a
 * job. */
export const WORK_TYPES = [
  { key: "owner", label: "I own or run a business", icon: "storefront" },
  { key: "employed", label: "I'm employed at a company", icon: "badge" },
  { key: "independent", label: "I work for myself: consulting or freelance", icon: "work" },
  { key: "public", label: "I work in government or an NGO", icon: "account_balance" },
  { key: "academic", label: "I teach or do research", icon: "school" },
  { key: "retired", label: "I'm retired or between roles", icon: "self_improvement" },
] as const;
export type WorkType = (typeof WORK_TYPES)[number]["key"];
const WORK_TYPE_KEYS = WORK_TYPES.map((w) => w.key) as readonly string[];

/** The company question, worded for how they work (first match wins). */
export function companyLabel(workTypes: WorkType[]): { label: string; placeholder: string } {
  if (workTypes.includes("owner")) return { label: "What's your business called?", placeholder: "e.g. Awash Logistics" };
  if (workTypes.includes("employed")) return { label: "Where do you work?", placeholder: "e.g. Ethio Telecom" };
  if (workTypes.includes("independent")) return { label: "What's your business or brand called?", placeholder: "e.g. Hana Advisory, or your own name" };
  if (workTypes.includes("public")) return { label: "Which organisation?", placeholder: "e.g. Ministry of Health, or Save the Children" };
  if (workTypes.includes("academic")) return { label: "Which university or institute?", placeholder: "e.g. Addis Ababa University" };
  if (workTypes.includes("retired")) return { label: "Where did you work last?", placeholder: "e.g. Commercial Bank of Ethiopia" };
  return { label: "Where do you work?", placeholder: "e.g. Ethio Telecom, or your own business" };
}

const ROLE_IDEAS: Record<WorkType, string[]> = {
  owner: ["Founder", "Co-founder", "CEO", "Managing Director", "Owner", "General Manager"],
  employed: ["Senior Manager", "Director", "Head of Department", "Team Lead", "Manager", "Specialist"],
  independent: ["Consultant", "Advisor", "Freelancer", "Coach", "Trainer"],
  public: ["Program Manager", "Director", "Advisor", "Officer", "Country Director"],
  academic: ["Lecturer", "Professor", "Researcher", "Dean", "Department Head"],
  retired: ["Former CEO", "Former Director", "Retired Executive", "Board Member"],
};

export type OnboardingAnswers = {
  /** 5: one question per card (role, business, years, problems, who,
   * location, languages, in person, reply time each on their own). 4 had
   * "online" on its own card; 3 had both formats on one card. Older
   * answers are mapped. */
  version: 5;
  /** Furthest card reached, to resume there. */
  card: number;
  workTypes: WorkType[];
  categoryIds: string[];
  role: string;
  company: string;
  years: ExpertExperienceRange | "";
  problems: string[];
  who: string[];
  highlights: string[];
  experience: ExperienceRow[];
  country: string;
  city: string;
  languages: string[];
  drafts: Drafts;
  approved: DraftField[];
  price: string;
  durations: SessionDuration[];
  online: boolean;
  inPerson: boolean;
  /** Whether they actually answered the online / in-person questions, so
   * neither Yes nor No shows as picked before they choose. */
  onlineChosen: boolean;
  inPersonChosen: boolean;
  responseTime: string;
  ngoId: string;
  percent: number;
  /** Monthly availability plan (060), saved through set_expert_availability_plan(). */
  plan: AvailabilityPlan;
};

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Clamp a stored or posted plan to valid values. */
export function cleanPlan(value: unknown, fallback: AvailabilityPlan = emptyPlan()): AvailabilityPlan {
  if (!value || typeof value !== "object") return fallback;
  const raw = value as Record<string, unknown>;
  const mode = raw.mode === "monthly" ? "monthly" : "weekly";
  const hours = typeof raw.hours === "number" && raw.hours >= 2 && raw.hours <= 20 ? Math.round(raw.hours) : null;
  const days = (Array.isArray(raw.days) ? raw.days : [])
    .map(Number)
    .filter((d) => Number.isInteger(d) && (mode === "weekly" ? d >= 0 && d <= 6 : d >= 1 && d <= 28));
  const windows = (Array.isArray(raw.windows) ? raw.windows : [])
    .map((w) => (w ?? {}) as Record<string, unknown>)
    .filter((w) => typeof w.start === "string" && typeof w.end === "string" && TIME_RE.test(w.start) && TIME_RE.test(w.end))
    .map((w) => ({ start: String(w.start), end: String(w.end) }))
    .slice(0, 4);
  return { hours, mode, days: [...new Set(days)], windows };
}

export const emptyDrafts = (): Drafts =>
  Object.fromEntries(DRAFT_FIELDS.map((field) => [field, ""])) as Drafts;

const strings = (value: unknown, max = 12): string[] =>
  Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.slice(0, 200))
        .slice(0, max)
    : [];
const text = (value: unknown, max = 200) => (typeof value === "string" ? value.slice(0, max) : "");

/**
 * Rebuild answers from the saved jsonb, falling back to whatever is already
 * on the profile (an expert who started on the classic form keeps their
 * work).
 */
/** Card positions in the first (longer) onboarding, mapped onto the
 * current one: welcome, work, field, role, company, years, problems, who,
 * highlights, experience, location, drafts, photo, price, availability,
 * giving, submit. */
const V1_CARD_TO_V2 = [0, 1, 2, 3, 3, 3, 4, 4, 5, 6, 6, 7, 8, 9, 10, 11, 12];

/** v3 added the "meeting" card after the price (index 9). */
const v2ToV3 = (card: number) => (card >= 10 ? card + 1 : card);
/** v4 added the "online" card before "meeting" (index 10). */
const v3ToV4 = (card: number) => (card >= 10 ? card + 1 : card);

/** v5 split cards so each asks one thing. v4 positions: welcome, work,
 * field, role, problems, highlights, location, drafts, photo, price,
 * online, meeting, availability, giving, submit. In v5 role is followed by
 * company and years, problems by who, location by languages, and meeting
 * by reply. */
const V4_CARD_TO_V5 = [0, 1, 2, 3, 6, 8, 9, 11, 12, 13, 14, 15, 17, 18, 19];
const v4ToV5 = (card: number) => V4_CARD_TO_V5[Math.min(card, V4_CARD_TO_V5.length - 1)];

function resumeCard(raw: Record<string, unknown>): number {
  const card = typeof raw.card === "number" && raw.card >= 0 ? Math.floor(raw.card) : 0;
  if (raw.version === 5) return card;
  if (raw.version === 4) return v4ToV5(card);
  if (raw.version === 3) return v4ToV5(v3ToV4(card));
  if (raw.version === 2) return v4ToV5(v3ToV4(v2ToV3(card)));
  return v4ToV5(v3ToV4(v2ToV3(V1_CARD_TO_V2[Math.min(card, V1_CARD_TO_V2.length - 1)])));
}

/** A highlight still holding a template's [placeholder]. */
export const hasPlaceholder = (line: string) => /\[[^\]]*\]/.test(line);

/** Career highlights text without lines that still hold a [placeholder]. */
export function withoutPlaceholderLines(text: string): string {
  return text
    .split("\n")
    .filter((line) => !hasPlaceholder(line))
    .join("\n")
    .trim();
}

export function answersFrom(
  saved: Json | null,
  profile: ExpertProfile,
  categoryIds: string[],
): OnboardingAnswers {
  const raw = (saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {}) as Record<string, unknown>;
  const rawDrafts = (raw.drafts && typeof raw.drafts === "object" ? raw.drafts : {}) as Record<string, unknown>;

  const drafts = emptyDrafts();
  for (const field of DRAFT_FIELDS) {
    drafts[field] = text(rawDrafts[field], DRAFT_LIMITS[field]) || (profile[field] ?? "");
  }

  const savedExperience = Array.isArray(raw.experience) ? raw.experience : Array.isArray(profile.experience) ? profile.experience : [];
  const experience = savedExperience.slice(0, 3).map((row) => {
    const r = (row ?? {}) as Record<string, unknown>;
    return {
      title: text(r.title, 100),
      organization: text(r.organization, 120),
      start_year: r.start_year == null ? "" : String(r.start_year),
      end_year: r.end_year == null ? "" : String(r.end_year),
    };
  });

  const years = text(raw.years) || profile.years_experience_range || "";

  return {
    version: 5,
    card: resumeCard(raw),
    workTypes: strings(raw.workTypes, 2).filter((w): w is WorkType => WORK_TYPE_KEYS.includes(w)),
    categoryIds: strings(raw.categoryIds).length ? strings(raw.categoryIds, 3) : categoryIds,
    role: text(raw.role, 120) || (profile.current_position ?? ""),
    company: text(raw.company, 150) || (profile.current_company ?? ""),
    years: (EXPERT_EXPERIENCE_RANGES as readonly string[]).includes(years) ? (years as ExpertExperienceRange) : "",
    problems: strings(raw.problems),
    who: strings(raw.who),
    highlights: strings(raw.highlights, 3),
    experience,
    country: text(raw.country, 100) || (profile.country ?? ""),
    city: text(raw.city, 100) || (profile.city ?? ""),
    languages: strings(raw.languages, 8).length ? strings(raw.languages, 8) : (profile.languages ?? []),
    drafts,
    approved: strings(raw.approved).filter((f): f is DraftField => (DRAFT_FIELDS as readonly string[]).includes(f)),
    price: text(raw.price, 12) || (profile.base_hourly_price != null ? String(profile.base_hourly_price) : ""),
    // Onboarding never asks: every length is offered, priced from the
    // 60-minute price (older drafts that saved a subset get all of them).
    durations: [...SESSION_DURATIONS],
    online: typeof raw.online === "boolean" ? raw.online : profile.online_enabled || !profile.in_person_enabled,
    inPerson: typeof raw.inPerson === "boolean" ? raw.inPerson : profile.in_person_enabled,
    // Formats already saved on the profile count as answered.
    onlineChosen: raw.onlineChosen === true || Boolean(profile.online_enabled || profile.in_person_enabled),
    inPersonChosen: raw.inPersonChosen === true || Boolean(profile.online_enabled || profile.in_person_enabled),
    responseTime: text(raw.responseTime, 20) || (profile.response_time ?? ""),
    ngoId: text(raw.ngoId, 60) || (profile.supported_ngo_id ?? ""),
    percent: typeof raw.percent === "number" ? raw.percent : (profile.donation_percent ?? 10),
    plan: cleanPlan(raw.plan, { ...emptyPlan(), hours: profile.monthly_hours ?? null }),
  };
}

export const yearsLabel = (years: OnboardingAnswers["years"]) => (years ? EXPERT_EXPERIENCE_RANGE_LABELS[years] : "");

// ---------------------------------------------------------------------------
// Chip suggestions: which cards ask the AI, and the lists used when it can't.
// ---------------------------------------------------------------------------

export const CHIP_STEPS = ["role", "problems", "who", "highlights", "titles"] as const;
export type ChipStep = (typeof CHIP_STEPS)[number];

export const FALLBACK_CHIPS: Record<ChipStep, string[]> = {
  role: ["Founder / CEO", "Senior Manager", "Director", "Consultant", "Team Lead", "Head of Department", "Freelancer", "Lecturer"],
  problems: [
    "Planning a career change",
    "Starting a new business",
    "Growing sales",
    "Building and leading a team",
    "Fixing day-to-day operations",
    "Preparing for investors",
    "Getting a first job in the field",
    "Making a big decision with confidence",
  ],
  who: [
    "First-time founders",
    "Small business owners",
    "Recent graduates",
    "Mid-career professionals",
    "New managers",
    "People switching careers",
    "NGO and public-sector teams",
  ],
  // Tapped as they are, so no [brackets] to fill in.
  highlights: [
    "Led and grew a team",
    "Built a business from scratch",
    "Grew sales year after year",
    "Opened a new branch or market",
    "Turned around a struggling project",
    "Trained and mentored junior staff",
    "Won a major client or contract",
  ],
  titles: ["Manager", "Senior Manager", "Director", "Founder", "Consultant", "Officer", "Team Lead", "Analyst"],
};

/** Built-in chips for a card when the AI isn't available. Role ideas follow
 * how they work; the rest are generic. */
export function fallbackChips(step: ChipStep, answers: Pick<OnboardingAnswers, "workTypes">): string[] {
  if (step !== "role" || answers.workTypes.length === 0) return FALLBACK_CHIPS[step];
  return Array.from(new Set(answers.workTypes.flatMap((w) => ROLE_IDEAS[w]))).slice(0, 8);
}

/** A role picked as one or two titles ("Founder & CEO"). */
export const ROLE_JOIN = " & ";
export const splitRole = (role: string) => (role ? role.split(ROLE_JOIN).filter(Boolean) : []);

/** Common languages offered as chips (lib/expert/profileFields.ts). */
export const LANGUAGE_CHIPS = ["Amharic", "English", "Afaan Oromoo", "Tigrinya", "Somali", "Arabic", "French"];

const joinList = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/**
 * Plain template drafts from the answers, for when the AI is unavailable.
 * Deliberately simple; the expert edits them on the same card.
 */
export function fallbackDrafts(answers: OnboardingAnswers, categoryNames: string[]): Drafts {
  const role = answers.role || "Professional";
  const field = joinList(categoryNames.map((n) => n.toLowerCase()));
  const years = yearsLabel(answers.years).toLowerCase();
  const problems = answers.problems.map((p) => p.replace(/\.$/, ""));
  const who = answers.who;
  const at = answers.company ? ` at ${answers.company}` : "";

  return {
    headline: `${role}${field ? ` helping with ${field}` : ""}`.slice(0, 160),
    short_bio: [
      // Keep the role's own capitals ("Founder & CEO", not "founder & ceo").
      `I'm ${/^[aeiou]/i.test(role) ? "an" : "a"} ${role}${at}${years ? ` with ${years} of experience` : ""}.`,
      problems.length ? `I help with ${joinList(problems.map((p) => p.toLowerCase()))}.` : "",
      who.length ? `I mostly work with ${joinList(who.map((w) => w.toLowerCase()))}.` : "",
    ]
      .filter(Boolean)
      .join(" "),
    expertise_summary: field
      ? `Practical advice on ${field}, based on hands-on experience${at}.`
      : `Practical advice based on hands-on experience${at}.`,
    problems_help_with: problems.map((p) => `• ${p}`).join("\n"),
    who_i_help: who.map((w) => `• ${w}`).join("\n"),
    career_highlights: answers.highlights
      .filter((h) => h.trim() && !hasPlaceholder(h))
      .map((h) => `• ${h.trim()}`)
      .join("\n"),
  };
}
