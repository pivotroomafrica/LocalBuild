/** Saved AI search (app_searches.result, migration 087). */
export type SearchMode = "keyword" | "standard" | "deep";

export type SearchExpert = { slug: string; why: string };

export type SearchCompany = {
  id: string;
  name: string;
  industry: string | null;
  companyType: string | null;
  city: string | null;
  regionsServed: string[];
  offers: string[];
  description: string | null;
  why: string;
};

export type SearchResult = {
  mode: SearchMode;
  lookFor: "experts" | "companies" | "both";
  summary: string | null;
  terms: string[];
  regions: string[];
  experts: SearchExpert[];
  companies: SearchCompany[];
};

export type AiAllowance = {
  plan: string;
  trial: boolean;
  ai: boolean;
  deep: boolean;
  budgetEtb: number;
  usedEtb: number;
  left: boolean;
  searches: number;
};

/** Reads a saved result defensively (it is jsonb). */
export function parseResult(value: unknown): SearchResult {
  const v = (value && typeof value === "object" ? value : {}) as Partial<SearchResult>;
  const arr = <T,>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : []);
  return {
    mode: v.mode === "deep" || v.mode === "keyword" ? v.mode : "standard",
    lookFor: v.lookFor === "experts" || v.lookFor === "companies" ? v.lookFor : "both",
    summary: typeof v.summary === "string" ? v.summary : null,
    terms: arr<string>(v.terms),
    regions: arr<string>(v.regions),
    experts: arr<SearchExpert>(v.experts).filter((e) => e && typeof e.slug === "string"),
    companies: arr<SearchCompany>(v.companies)
      .filter((c) => c && typeof c.id === "string" && typeof c.name === "string")
      .map((c) => ({ ...c, offers: arr<string>(c.offers), regionsServed: arr<string>(c.regionsServed) })),
  };
}
