"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { describeSupabaseError } from "@/lib/supabase/errors";
import { openAIJson } from "@/lib/ai/openai";
import { requireOrg } from "@/lib/org/context";
import { getDirectoryForRequest } from "@/lib/public/cached";
import type { Json } from "@/types/database";
import { buildResult, deepRerank, findExperts, plainTerms, understand, type AiUse } from "./engine";
import { getAllowance } from "./data";
import type { SearchCompany } from "./types";

/** AI search and reaching out from it (087). The database checks again. */

export type SearchFormState = { error?: string };
export type DirectState = { error?: string };
export type DirectDraft = { ok: true; text: string; byAi: boolean } | { ok: false; error: string };

const GENERIC = "That didn't work. Please try again.";
const AI_DRAFTS_PER_DAY = 20; // per company, shared with outreach from opportunities

function friendly(error: { message?: string; code?: string } | null): string {
  if (error?.code === "22023" && error.message) return error.message;
  if (error?.code === "42501") return "You can't do this here.";
  return GENERIC;
}

async function logUse(userId: string, orgId: string, use: AiUse | null) {
  if (!use) return;
  try {
    const service = createServiceRoleClient();
    const r = use.result;
    await service.from("interest_ai_requests").insert({
      user_id: userId,
      org_id: orgId,
      outcome: use.outcome,
      model: r.model,
      input_tokens: r.ok ? r.inputTokens : null,
      output_tokens: r.ok ? r.outputTokens : null,
      estimated_cost_usd: r.ok ? r.costUsd : null,
    });
  } catch (error) {
    console.error("search: could not log AI use", error);
  }
}

/** Runs a search, saves it and opens it. Free companies (no trial) get the
 * plain expert search instead. */
export async function runSearchAction(_prev: SearchFormState, formData: FormData): Promise<SearchFormState> {
  const query = String(formData.get("q") ?? "").trim().slice(0, 500);
  if (query.length < 2) return { error: "Write a few words about what you need." };
  const { current, userId } = await requireOrg();
  const allowance = await getAllowance(current.id);
  if (!allowance.ai) redirect(`/app?q=${encodeURIComponent(query.slice(0, 200))}`);

  const wantDeep = formData.get("mode") === "deep" && allowance.deep;
  const canUseAi = allowance.left;
  const supabase = await createClient();

  const [directory, understood] = await Promise.all([
    getDirectoryForRequest(),
    canUseAi ? understand(query) : Promise.resolve({ value: null, use: null }),
  ]);
  await logUse(userId, current.id, understood.use);
  const u = understood.value;
  const plain = plainTerms(query);
  const terms = u ? [...new Set([...u.terms, ...plain])].slice(0, 16) : plain;
  const regions = u?.regions ?? [];
  const lookFor = u?.lookFor ?? "both";

  const experts = lookFor === "companies" ? [] : findExperts(directory, [...(u?.expertTerms ?? []), ...terms]);
  let companies: Omit<SearchCompany, "why">[] = [];
  if (lookFor !== "experts" && terms.length) {
    const { data, error } = await supabase.rpc("search_companies", {
      p_org: current.id,
      p_terms: terms,
      p_regions: regions,
      p_limit: 20,
    });
    if (error) console.error(`runSearchAction: ${describeSupabaseError(error)}`);
    companies = (data ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      industry: c.industry,
      companyType: c.company_type,
      city: c.city,
      regionsServed: c.regions_served ?? [],
      offers: [...(c.offers ?? []), ...(c.products_services ?? [])].slice(0, 10),
      description: c.description,
    }));
  }

  let deep = null;
  if (wantDeep && canUseAi && (experts.length || companies.length)) {
    const reranked = await deepRerank(query, u?.summary ?? query, experts, companies);
    await logUse(userId, current.id, reranked.use);
    deep = reranked.value;
  }

  const mode = deep ? "deep" : u ? "standard" : "keyword";
  const result = buildResult({ mode, lookFor, summary: u?.summary ?? null, terms, regions, experts, companies, deep });
  const { data: id, error } = await supabase.rpc("save_app_search", {
    p_org: current.id,
    p_query: query,
    p_mode: mode,
    p_used_ai: Boolean(u || deep),
    p_summary: u?.summary ?? null,
    p_result: result as unknown as Json,
  });
  if (error || !id) {
    console.error(`runSearchAction save: ${describeSupabaseError(error)}`);
    return { error: friendly(error) };
  }
  revalidatePath("/app", "layout");
  redirect(`/app/search/${id}${wantDeep && !deep ? "?deep=off" : ""}`);
}

/** "Nothing fits — please look for us." */
export async function requestFollowupAction(formData: FormData) {
  const id = String(formData.get("search") ?? "").slice(0, 64);
  const supabase = await createClient();
  const { error } = await supabase.rpc("request_search_followup", { p_search: id });
  if (error) {
    console.error(`requestFollowupAction: ${describeSupabaseError(error)}`);
    redirect(`/app/search/${id}?followup=${encodeURIComponent(friendly(error))}`);
  }
  revalidatePath(`/app/search/${id}`);
}

/** Pivotroom admins close a "look for us" request with a note. */
export async function closeFollowupAction(formData: FormData) {
  const id = String(formData.get("search") ?? "").slice(0, 64);
  const note = String(formData.get("note") ?? "").slice(0, 1000);
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_close_search_followup", { p_search: id, p_note: note });
  if (error) console.error(`closeFollowupAction: ${describeSupabaseError(error)}`);
  revalidatePath("/admin/searches");
}

// ---------------------------------------------------------------------
// Reaching out from a search
// ---------------------------------------------------------------------

type DirectContext = { myName: string; myOrg: string; company: string; lookingFor: string | null; offers: string[] };

function directTemplate(c: DirectContext): string {
  const want = c.lookingFor?.trim();
  return [
    `Hello ${c.company} team,`,
    "",
    `${c.myName ? `I'm ${c.myName} from ${c.myOrg}` : `We're ${c.myOrg}`}.${
      want ? ` We're looking for ${want.charAt(0).toLowerCase()}${want.slice(1).replace(/\.$/, "")}, and your company looks like a good fit.` : " We came across your company on Pivotroom and think we could work together."
    }`,
    "",
    "Would you be open to a short call to see if we can work together?",
    "",
    "Best regards,",
    c.myName || c.myOrg,
  ].join("\n");
}

async function loadDirectContext(companyId: string, searchId: string | null): Promise<DirectContext | null> {
  const { current, fullName } = await requireOrg();
  const supabase = await createClient();
  const { data: cards } = await supabase.rpc("company_card", { p_org: current.id, p_company: companyId });
  const card = cards?.[0];
  if (!card) return null;
  let lookingFor: string | null = null;
  if (searchId) {
    const { data: s } = await supabase.from("app_searches").select("query, summary").eq("id", searchId).maybeSingle();
    // Only the AI's one-line summary reads well inside a sentence; the
    // person's own words are not quoted to the other company.
    lookingFor = s?.summary || null;
  }
  return {
    myName: fullName && !fullName.includes("@") ? fullName : "",
    myOrg: current.name,
    company: card.name,
    lookingFor,
    offers: card.offers ?? [],
  };
}

export async function directTemplateFor(companyId: string, searchId: string | null): Promise<string | null> {
  const c = await loadDirectContext(companyId, searchId);
  return c ? directTemplate(c) : null;
}

export async function draftDirectOutreachAction(companyId: string, searchId: string | null): Promise<DirectDraft> {
  const { current, userId } = await requireOrg();
  const c = await loadDirectContext(companyId, searchId);
  if (!c) return { ok: false, error: "This company isn't available." };
  const allowance = await getAllowance(current.id);
  if (!allowance.ai || !allowance.left) return { ok: true, text: directTemplate(c), byAi: false };

  let service;
  try {
    service = createServiceRoleClient();
  } catch {
    return { ok: true, text: directTemplate(c), byAi: false };
  }
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await service
    .from("interest_ai_requests")
    .select("id", { count: "exact", head: true })
    .eq("org_id", current.id)
    .eq("outcome", "outreach_ai")
    .gte("created_at", since);
  if ((count ?? 0) >= AI_DRAFTS_PER_DAY) return { ok: true, text: directTemplate(c), byAi: false };

  const result = await openAIJson<{ message: string }>({
    system:
      "You write the first message from one Ethiopian company to another on a B2B network. Plain, polite, specific, 70-130 words, in English. " +
      "Say who is writing and what they are looking for, why the other company seems a fit (only from the facts given), and ask for a short call. " +
      "Never invent facts, numbers, prices or contact details. No subject line, no placeholders in brackets.",
    user: JSON.stringify({
      from_person: c.myName || null,
      from_company: c.myOrg,
      to_company: c.company,
      looking_for: c.lookingFor,
      they_offer: c.offers.slice(0, 8),
    }),
    schemaName: "outreach_message",
    schema: {
      type: "object",
      properties: { message: { type: "string" } },
      required: ["message"],
      additionalProperties: false,
    },
    maxOutputTokens: 600,
  });
  await logUse(
    userId,
    current.id,
    result.ok || result.reason !== "no_key" ? { outcome: result.ok ? "outreach_ai" : "outreach_fallback", result } : null,
  );
  if (result.ok && result.value.message.trim().length >= 20) {
    return { ok: true, text: result.value.message.trim().slice(0, 2000), byAi: true };
  }
  return { ok: true, text: directTemplate(c), byAi: false };
}

export async function startDirectOutreachAction(_prev: DirectState, formData: FormData): Promise<DirectState> {
  const company = String(formData.get("company") ?? "").slice(0, 64);
  const body = String(formData.get("body") ?? "").trim().slice(0, 2000);
  const { current } = await requireOrg();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_direct_outreach", { p_org: current.id, p_company: company, p_body: body });
  if (error || !data) {
    console.error(`startDirectOutreachAction: ${describeSupabaseError(error)}`);
    return { error: friendly(error) };
  }
  revalidatePath("/app/messages");
  redirect(`/app/messages/${data}?sent=1`);
}
