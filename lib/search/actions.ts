"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logAiUsage } from "@/lib/ai/usage";
import { describeSupabaseError, messageForPeople } from "@/lib/supabase/errors";
import { writeOutreachDraft } from "@/lib/outreach/draft";
import { directTemplate, loadDirectContext } from "./direct";
import { requireOrg } from "@/lib/org/context";
import { getDirectoryForRequest } from "@/lib/public/cached";
import type { Json } from "@/types/database";
import { deepRerank, findExperts, understand, type AiUse } from "./engine";
import { buildResult, plainTerms } from "./rank";
import { getAllowance } from "./data";
import type { SearchCompany } from "./types";
import { isUuid } from "@/lib/validation/files";

/** AI search and reaching out from it (087). The database checks again. */

const SEARCHES_PER_DAY = 60; // per person; same as save_app_search()

export type SearchFormState = { error?: string };
export type DirectState = { error?: string };
export type DirectDraft = { ok: true; text: string; byAi: boolean } | { ok: false; error: string };


async function logUse(userId: string, orgId: string, use: AiUse | null) {
  if (use) await logAiUsage(userId, orgId, use.outcome, use.result);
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
  // The daily limit is checked again when saving; checking first means a
  // person over it can't keep spending AI on searches that won't be saved.
  const { data: today } = await supabase.rpc("my_searches_today");
  if ((today ?? 0) >= SEARCHES_PER_DAY) return { error: "You've run 60 searches today. Please try again tomorrow." };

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
    return { error: messageForPeople(error) };
  }
  revalidatePath("/app", "layout");
  redirect(`/app/search/${id}${wantDeep && !deep ? "?deep=off" : ""}`);
}

/** "Nothing fits — please look for us." */
export async function requestFollowupAction(formData: FormData) {
  const id = formData.get("search");
  if (!isUuid(id)) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("request_search_followup", { p_search: id });
  if (error) {
    console.error(`requestFollowupAction: ${describeSupabaseError(error)}`);
    // A code, not the text: the page shows only its own fixed messages, so a
    // crafted link can't make Pivotroom display someone else's words.
    const code = error.message?.includes("paid plan") ? "plan" : error.message?.includes("10 requests") ? "limit" : "error";
    redirect(`/app/search/${id}?followup=${code}`);
  }
  revalidatePath(`/app/search/${id}`);
}

/** Pivotroom admins close a "look for us" request with a note. */
export async function closeFollowupAction(formData: FormData) {
  const id = formData.get("search");
  if (!isUuid(id)) return;
  const note = String(formData.get("note") ?? "").slice(0, 1000);
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_close_search_followup", { p_search: id, p_note: note });
  if (error) console.error(`closeFollowupAction: ${describeSupabaseError(error)}`);
  revalidatePath("/admin/searches");
}

// ---------------------------------------------------------------------
// Reaching out from a search
// ---------------------------------------------------------------------

export async function draftDirectOutreachAction(companyId: string, searchId: string | null): Promise<DirectDraft> {
  if (!isUuid(companyId) || (searchId !== null && !isUuid(searchId))) return { ok: false, error: "This company isn't available." };
  const { current, userId } = await requireOrg();
  const c = await loadDirectContext(companyId, searchId);
  if (!c) return { ok: false, error: "This company isn't available." };
  const allowance = await getAllowance(current.id);
  const text =
    allowance.ai && allowance.left
      ? await writeOutreachDraft(userId, current.id, {
          fromPerson: c.myName || null,
          fromCompany: c.myOrg,
          toCompany: c.company,
          lookingFor: c.lookingFor,
          extra: { they_offer: c.offers.slice(0, 8) },
        })
      : null;
  return text ? { ok: true, text, byAi: true } : { ok: true, text: directTemplate(c), byAi: false };
}

export async function startDirectOutreachAction(_prev: DirectState, formData: FormData): Promise<DirectState> {
  const company = formData.get("company");
  if (!isUuid(company)) return { error: "This company isn't available." };
  const body = String(formData.get("body") ?? "").trim().slice(0, 2000);
  const { current } = await requireOrg();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_direct_outreach", { p_org: current.id, p_company: company, p_body: body });
  if (error || !data) {
    console.error(`startDirectOutreachAction: ${describeSupabaseError(error)}`);
    return { error: messageForPeople(error) };
  }
  revalidatePath("/app/messages");
  redirect(`/app/messages/${data}?sent=1`);
}
