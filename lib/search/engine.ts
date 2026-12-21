import "server-only";

import { openAIJson, type OpenAIJsonResult } from "@/lib/ai/openai";
import type { PublicDirectoryCard } from "@/lib/public/data";
import { rankExpertsByTerms } from "@/lib/app/search";
import type { SearchCompany } from "./types";
import type { DeepPick, LookFor } from "./rank";

/**
 * AI search (migration 087). Standard: one AI call understands the request,
 * then experts and verified companies are found by keywords in the database.
 * Deep (Growth and Scale): a second AI call re-ranks the best candidates and
 * says in one sentence why each fits. Without AI (no key, allowance used up,
 * AI error) the same search runs on the request's own words.
 */

export type Understanding = {
  summary: string;
  lookFor: LookFor;
  terms: string[];
  expertTerms: string[];
  regions: string[];
};

export type AiUse = {
  outcome: "search" | "search_deep" | "search_fallback" | "outreach_ai" | "outreach_fallback";
  result: OpenAIJsonResult<unknown>;
};

function cleanList(list: unknown, max: number, maxLen = 60): string[] {
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  for (const item of list) {
    if (typeof item !== "string") continue;
    const t = item.trim().slice(0, maxLen);
    if (t.length >= 2 && !out.some((o) => o.toLowerCase() === t.toLowerCase())) out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

export async function understand(query: string): Promise<{ value: Understanding | null; use: AiUse | null }> {
  const result = await openAIJson<{
    summary: string;
    look_for: string;
    terms: string[];
    expert_terms: string[];
    regions: string[];
  }>({
    system:
      "You help Ethiopian companies find business partners and senior experts on Pivotroom, a B2B network. " +
      "Read the request (English or Amharic) and return: a one-sentence summary in English of what they need; " +
      "look_for: 'companies' if they want partner companies (suppliers, distributors, buyers, service providers, sponsors, banks), " +
      "'experts' if they want a person's advice or skills, 'both' if either helps; " +
      "terms: 3-10 short English search words or 2-3 word phrases a matching company would use in its profile (industry, products, services, company type), including close synonyms; " +
      "expert_terms: 2-6 short English words for the expert's field or role (empty if not about experts); " +
      "regions: Ethiopian regions or cities mentioned (empty if none). Never invent company names.",
    user: query,
    schemaName: "search_request",
    schema: {
      type: "object",
      properties: {
        summary: { type: "string" },
        look_for: { type: "string", enum: ["experts", "companies", "both"] },
        terms: { type: "array", items: { type: "string" } },
        expert_terms: { type: "array", items: { type: "string" } },
        regions: { type: "array", items: { type: "string" } },
      },
      required: ["summary", "look_for", "terms", "expert_terms", "regions"],
      additionalProperties: false,
    },
    maxOutputTokens: 700,
  });
  const use: AiUse | null = result.ok || result.reason !== "no_key" ? { outcome: result.ok ? "search" : "search_fallback", result } : null;
  if (!result.ok) return { value: null, use };
  const v = result.value;
  const terms = cleanList(v.terms, 10);
  if (!terms.length && !cleanList(v.expert_terms, 6).length) return { value: null, use };
  return {
    value: {
      summary: (v.summary ?? "").trim().slice(0, 300),
      lookFor: v.look_for === "experts" || v.look_for === "companies" ? v.look_for : "both",
      terms,
      expertTerms: cleanList(v.expert_terms, 6),
      regions: cleanList(v.regions, 6, 40),
    },
    use,
  };
}


/** Deep mode: re-rank and explain the best candidates (one AI call). */
export async function deepRerank(
  query: string,
  summary: string,
  experts: PublicDirectoryCard[],
  companies: Omit<SearchCompany, "why">[],
): Promise<{ value: DeepPick | null; use: AiUse | null }> {
  if (!experts.length && !companies.length) return { value: null, use: null };
  const result = await openAIJson<DeepPick>({
    system:
      "You pick the best matches for a company's request on Pivotroom, a B2B network in Ethiopia. " +
      "From the candidates only, choose up to 6 experts and up to 6 companies that truly fit, best first, and skip weak ones. " +
      "For each, write one short sentence (max 25 words) saying why it fits, using only facts given. Use the exact slug or id given.",
    user: JSON.stringify({
      request: query,
      summary,
      experts: experts.slice(0, 15).map((e) => ({
        slug: e.slug,
        fields: e.categoryNames,
        headline: e.headline,
        role: [e.currentPosition, e.currentCompany].filter(Boolean).join(", "),
      })),
      companies: companies.slice(0, 15).map((c) => ({
        id: c.id,
        name: c.name,
        industry: c.industry,
        type: c.companyType,
        offers: c.offers.slice(0, 8),
        regions: c.regionsServed.slice(0, 6),
        city: c.city,
        about: c.description?.slice(0, 240) ?? null,
      })),
    }),
    schemaName: "search_rerank",
    schema: {
      type: "object",
      properties: {
        experts: {
          type: "array",
          items: {
            type: "object",
            properties: { slug: { type: "string" }, why: { type: "string" } },
            required: ["slug", "why"],
            additionalProperties: false,
          },
        },
        companies: {
          type: "array",
          items: {
            type: "object",
            properties: { id: { type: "string" }, why: { type: "string" } },
            required: ["id", "why"],
            additionalProperties: false,
          },
        },
      },
      required: ["experts", "companies"],
      additionalProperties: false,
    },
    maxOutputTokens: 1400,
    timeoutMs: 15000,
  });
  const use: AiUse | null = result.ok || result.reason !== "no_key" ? { outcome: result.ok ? "search_deep" : "search_fallback", result } : null;
  if (!result.ok) return { value: null, use };
  // Only ids we sent, no duplicates.
  const slugs = new Set(experts.slice(0, 15).map((e) => e.slug));
  const ids = new Set(companies.slice(0, 15).map((c) => c.id));
  const seen = new Set<string>();
  const keep = <T extends { why: string }>(list: T[], key: (x: T) => string, allowed: Set<string>) =>
    (Array.isArray(list) ? list : [])
      .filter((x) => allowed.has(key(x)) && !seen.has(key(x)) && seen.add(key(x)))
      .slice(0, 6)
      .map((x) => ({ ...x, why: String(x.why ?? "").trim().slice(0, 220) }));
  return {
    value: {
      experts: keep(result.value.experts, (x) => x.slug, slugs),
      companies: keep(result.value.companies, (x) => x.id, ids),
    },
    use,
  };
}

export function findExperts(directory: PublicDirectoryCard[], terms: string[]): PublicDirectoryCard[] {
  return rankExpertsByTerms(directory, terms).slice(0, 20);
}
