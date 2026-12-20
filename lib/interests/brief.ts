import {
  COMPANY_TYPES,
  ETHIOPIA_REGIONS,
  ETHIOPIA_TOWNS,
  INTEREST_CATEGORIES,
  type InterestCategory,
} from "@/lib/interests/constants";

/** The structured form of an interest (what the brief card edits). */
export type InterestBrief = {
  title: string;
  objective: string;
  category: InterestCategory;
  industries: string[];
  company_types: string[];
  needs: string[];
  regions: string[];
  commercial_terms: string;
  qualifications: string;
  timeframe: string;
  constraints_text: string;
};

/** A follow-up question with tap-to-answer chips. `field` says which list
 * a chip adds to (chips never call the AI). */
export type BriefQuestion = {
  field: "regions" | "company_types" | "needs" | "timeframe";
  question: string;
  options: string[];
};

export const EMPTY_BRIEF: InterestBrief = {
  title: "",
  objective: "",
  category: "other",
  industries: [],
  company_types: [],
  needs: [],
  regions: [],
  commercial_terms: "",
  qualifications: "",
  timeframe: "",
  constraints_text: "",
};

const CATEGORY_WORDS: [InterestCategory, RegExp][] = [
  ["distributors", /\b(distribut\w*|resell\w*|dealers?|sales agents?|wholesal\w*)\b/i],
  ["suppliers", /\b(suppl(y|ier|iers)|manufactur\w*|producers?|vendors?|raw materials?|sourc\w*)\b/i],
  ["financing", /\b(loans?|financ\w*|banks?|investors?|investment|capital|credit|funding|microfinance)\b/i],
  ["sponsors", /\b(sponsor\w*)\b/i],
  ["trade", /\b(export\w*|import\w*)\b/i],
  ["clients", /\b(clients?|buyers?|customers?|off-?takers?)\b/i],
  ["partners", /\b(partners?|partnership|joint venture|collaborat\w*)\b/i],
  ["service_providers", /\b(service providers?|consult\w*|agency|agencies|contractors?|logistics|transport)\b/i],
];

const DEFAULT_TYPES: Partial<Record<InterestCategory, string[]>> = {
  distributors: ["Distributor", "Wholesaler"],
  suppliers: ["Manufacturer"],
  financing: ["Bank", "Microfinance institution", "Investor"],
  trade: ["Importer", "Exporter"],
  service_providers: ["Service provider"],
};

const STOP = new Set(
  (
    "a an the and or for of to in on at by with our we us you your my me i is are be been looking look need needs " +
    "want wants find finding new who that which can could would should will from across all any some more most " +
    "company companies business businesses partner partners region regions city cities ethiopia ethiopian"
  ).split(" "),
);

function unique(list: string[]): string[] {
  const seen = new Set<string>();
  return list.filter((item) => {
    const key = item.toLowerCase();
    if (!item || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function capitalise(text: string): string {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

/** Rule-based structuring, used when the AI isn't configured or fails. */
export function heuristicBrief(raw: string): InterestBrief {
  const text = raw.replace(/\s+/g, " ").trim();
  const lower = text.toLowerCase();

  const category = CATEGORY_WORDS.find(([, re]) => re.test(text))?.[0] ?? "other";

  const regions: string[] = [];
  for (const region of ETHIOPIA_REGIONS) if (lower.includes(region.toLowerCase())) regions.push(region);
  for (const [town, region] of Object.entries(ETHIOPIA_TOWNS)) {
    if (regions.some((r) => r.toLowerCase().includes(town))) continue;
    if (new RegExp(`\\b${town}\\b`).test(lower)) {
      regions.push(capitalise(town).replace(/ (\w)/g, (_m, c: string) => ` ${c.toUpperCase()}`), region);
    }
  }

  const typed = COMPANY_TYPES.filter((type) => new RegExp(`\\b${type.toLowerCase()}s?\\b`).test(lower));
  const company_types = unique([...typed, ...(DEFAULT_TYPES[category] ?? [])]).slice(0, 4);

  // What they need: the words after "for"/"of"/"selling"/"supplying" etc.
  const needs: string[] = [];
  const re = /\b(?:for|of|selling|supplying|that sell|that supply|who sell|who supply|who can supply)\s+([^.,;]+)/gi;
  for (const match of text.matchAll(re)) {
    // "packaging and labels for our bottles" -> "packaging", "labels", "bottles"
    const segments = match[1].split(/\s+(?:for|in|to|with|from|across|around|near|within|by)\s+/i);
    for (const part of segments.flatMap((seg) => seg.split(/\s*(?:\band\b|&|\/|\bor\b)\s*/i))) {
      const words = part
        .split(/\s+/)
        .map((w) => w.replace(/[^\p{L}\p{N}-]/gu, ""))
        .filter((w) => w && !STOP.has(w.toLowerCase()) && !regions.some((r) => r.toLowerCase() === w.toLowerCase()));
      const phrase = words.slice(0, 3).join(" ").toLowerCase();
      const isPlace = regions.some((r) => r.toLowerCase() === phrase);
      const isTime = /\b\d+\s*(?:days?|weeks?|months?|years?)\b/.test(phrase);
      if (phrase.length >= 3 && !isPlace && !isTime && !CATEGORY_WORDS.some(([, cw]) => cw.test(phrase))) {
        needs.push(phrase);
      }
    }
  }

  const timeframe =
    lower.match(/\bwithin (?:the next )?\d+ (?:days?|weeks?|months?)\b/)?.[0] ??
    lower.match(/\b(?:urgent(?:ly)?|asap|this (?:month|quarter|year)|next (?:month|quarter|year))\b/)?.[0] ??
    "";

  const label = INTEREST_CATEGORIES.find((c) => c.value === category)?.label.split(" / ")[0] ?? "Partners";
  const where = regions.find((r) => ETHIOPIA_REGIONS.includes(r)) ?? regions[0];
  const title =
    category === "other"
      ? capitalise(text.slice(0, 60)).replace(/\s+\S*$/, text.length > 60 ? "…" : "")
      : `${label}${needs[0] ? ` for ${needs[0]}` : ""}${where ? ` in ${where}` : ""}`;

  return {
    ...EMPTY_BRIEF,
    title: title.slice(0, 120),
    objective: text.slice(0, 400),
    category,
    company_types,
    needs: unique(needs).slice(0, 6),
    regions: unique(regions).slice(0, 8),
    timeframe: capitalise(timeframe),
  };
}

/** Up to 3 questions for what's missing and would change the matching. */
export function missingQuestions(brief: InterestBrief): BriefQuestion[] {
  const questions: BriefQuestion[] = [];
  if (!brief.regions.length) {
    questions.push({
      field: "regions",
      question: "Where should these companies work?",
      options: ["Addis Ababa", "Oromia", "Amhara", "Sidama", "Dire Dawa", "All of Ethiopia"],
    });
  }
  if (!brief.company_types.length) {
    questions.push({
      field: "company_types",
      question: "What kind of company are you looking for?",
      options: ["Manufacturer", "Distributor", "Wholesaler", "Importer", "Service provider", "Bank"],
    });
  }
  if (!brief.needs.length) {
    questions.push({
      field: "needs",
      question: "Which products or services should they have? Type them in the brief below.",
      options: [],
    });
  }
  if (questions.length < 3 && !brief.timeframe) {
    questions.push({
      field: "timeframe",
      question: "When do you need this?",
      options: ["Urgent", "Within 3 months", "This year", "No deadline"],
    });
  }
  return questions.slice(0, 3);
}

const MAX_LIST = 12;
const MAX_ITEM = 80;

function cleanList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return unique(
    value
      .filter((v): v is string => typeof v === "string")
      .map((v) => v.replace(/\s+/g, " ").trim().slice(0, MAX_ITEM)),
  ).slice(0, MAX_LIST);
}

function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

/** Normalises a brief from the browser or the AI (never trusted as-is). */
export function cleanBrief(input: Partial<Record<keyof InterestBrief, unknown>>): InterestBrief {
  const category = INTEREST_CATEGORIES.some((c) => c.value === input.category)
    ? (input.category as InterestCategory)
    : "other";
  return {
    title: cleanText(input.title, 120),
    objective: cleanText(input.objective, 400),
    category,
    industries: cleanList(input.industries),
    company_types: cleanList(input.company_types),
    needs: cleanList(input.needs),
    regions: cleanList(input.regions),
    commercial_terms: cleanText(input.commercial_terms, 400),
    qualifications: cleanText(input.qualifications, 400),
    timeframe: cleanText(input.timeframe, 100),
    constraints_text: cleanText(input.constraints_text, 400),
  };
}
