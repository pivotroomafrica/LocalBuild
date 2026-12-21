import type { PublicDirectoryCard } from "@/lib/public/data";
import type { SearchCompany, SearchExpert, SearchMode, SearchResult } from "./types";

/**
 * The pure parts of AI search (087): no database, no AI, no server-only
 * imports, so they run in unit tests (tests/unit/search.test.ts).
 */

export type LookFor = "experts" | "companies" | "both";

export type DeepPick = { experts: { slug: string; why: string }[]; companies: { id: string; why: string }[] };

const STOP = new Set(
  "a an and are as at be but by can do for from has have i in is it looking look need needs of on or our some that the their them they this to us want we who with you your find help company companies please".split(
    " ",
  ),
);

/** The request's own words, for search without AI. */
export function plainTerms(query: string): string[] {
  const words = query
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP.has(w));
  return [...new Set(words)].slice(0, 10);
}

/** Words of `terms` found in a piece of text (for the plain "why"). */
function hits(terms: string[], text: string): string[] {
  const lower = text.toLowerCase();
  return terms.filter((t) => lower.includes(t.toLowerCase())).slice(0, 3);
}

export function companyWhy(c: Omit<SearchCompany, "why">, terms: string[], regions: string[]): string {
  const text = [c.industry, c.companyType, ...c.offers, c.description].filter(Boolean).join(" ");
  const matched = hits(terms, text);
  const place = regions.find((r) => [...c.regionsServed, c.city ?? ""].some((x) => x.toLowerCase() === r.toLowerCase()));
  const parts: string[] = [];
  if (matched.length) parts.push(`Matches ${matched.map((m) => `“${m}”`).join(", ")}`);
  if (place) parts.push(`serves ${place}`);
  return parts.length ? `${parts.join(" · ")}.` : "Related to your request.";
}

export function expertWhy(e: PublicDirectoryCard): string {
  const role = [e.currentPosition, e.currentCompany].filter(Boolean).join(", ");
  const fields = e.categoryNames.slice(0, 2).join(" and ");
  return [fields ? `Works in ${fields}` : "", role].filter(Boolean).join(" · ") || "Related to your request.";
}

/** Puts the pieces together into what is saved and shown. */
export function buildResult({
  mode,
  lookFor,
  summary,
  terms,
  regions,
  experts,
  companies,
  deep,
}: {
  mode: SearchMode;
  lookFor: LookFor;
  summary: string | null;
  terms: string[];
  regions: string[];
  experts: PublicDirectoryCard[];
  companies: Omit<SearchCompany, "why">[];
  deep: DeepPick | null;
}): SearchResult {
  let ex: SearchExpert[];
  let co: SearchCompany[];
  if (deep) {
    const bySlug = new Map(experts.map((e) => [e.slug, e]));
    const byId = new Map(companies.map((c) => [c.id, c]));
    ex = deep.experts.map((p) => ({ slug: p.slug, why: p.why || expertWhy(bySlug.get(p.slug)!) }));
    co = deep.companies.map((p) => ({ ...byId.get(p.id)!, why: p.why || companyWhy(byId.get(p.id)!, terms, regions) }));
  } else {
    ex = experts.slice(0, 9).map((e) => ({ slug: e.slug, why: expertWhy(e) }));
    co = companies.slice(0, 9).map((c) => ({ ...c, why: companyWhy(c, terms, regions) }));
  }
  return { mode, lookFor, summary, terms, regions, experts: ex, companies: co };
}

