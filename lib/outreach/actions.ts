"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { describeSupabaseError } from "@/lib/supabase/errors";
import { openAIJson } from "@/lib/ai/openai";
import { requireOrg } from "@/lib/org/context";

/** Outreach between companies (086). The database checks every step again. */

export type OutreachState = { error?: string; ok?: string };
export type DraftResult = { ok: true; text: string; byAi: boolean } | { ok: false; error: string };

const GENERIC = "That didn't work. Please try again.";
const AI_DRAFTS_PER_DAY = 20; // per company

function friendly(error: { message?: string; code?: string } | null): string {
  if (error?.code === "22023" && error.message) return error.message;
  if (error?.code === "42501") return "You can't do this here.";
  return GENERIC;
}

function field(formData: FormData, key: string, max: number): string {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

type DraftContext = {
  myName: string;
  myOrg: string;
  company: string;
  interestTitle: string;
  objective: string | null;
  needs: string[];
  reason: string | null;
};

/** Plain draft used without AI (no key, cap reached or AI error). */
function templateDraft(c: DraftContext): string {
  const want = c.objective?.trim() || c.interestTitle;
  return [
    `Hello ${c.company} team,`,
    "",
    `${c.myName ? `I'm ${c.myName} from ${c.myOrg}` : `We're ${c.myOrg}`}. We're currently looking to ${want.charAt(0).toLowerCase()}${want.slice(1).replace(/\.$/, "")}, and your company looks like a good fit.`,
    "",
    "Would you be open to a short call to see if we can work together?",
    "",
    "Best regards,",
    c.myName || c.myOrg,
  ].join("\n");
}

async function loadDraftContext(opportunityId: string): Promise<DraftContext | null> {
  const { current, fullName } = await requireOrg();
  const supabase = await createClient();
  const { data: opps } = await supabase.rpc("my_opportunities", { p_org: current.id });
  const opp = (opps ?? []).find((o) => o.id === opportunityId);
  if (!opp) return null;
  const { data: interest } = await supabase
    .from("interests")
    .select("title, objective, needs")
    .eq("id", opp.interest_id)
    .maybeSingle();
  return {
    myName: fullName && !fullName.includes("@") ? fullName : "",
    myOrg: current.name,
    company: opp.company_name,
    interestTitle: interest?.title ?? opp.interest_title,
    objective: interest?.objective ?? null,
    needs: interest?.needs ?? [],
    reason: opp.reason,
  };
}

/** The editable first message: AI when available, otherwise a template. */
export async function draftOutreachAction(opportunityId: string): Promise<DraftResult> {
  const { current, userId } = await requireOrg();
  const context = await loadDraftContext(opportunityId);
  if (!context) return { ok: false, error: "This opportunity isn't available." };

  let service;
  try {
    service = createServiceRoleClient();
  } catch {
    return { ok: true, text: templateDraft(context), byAi: false };
  }
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await service
    .from("interest_ai_requests")
    .select("id", { count: "exact", head: true })
    .eq("org_id", current.id)
    .eq("outcome", "outreach_ai")
    .gte("created_at", since);
  if ((count ?? 0) >= AI_DRAFTS_PER_DAY) return { ok: true, text: templateDraft(context), byAi: false };

  const result = await openAIJson<{ message: string }>({
    system:
      "You write the first message from one Ethiopian company to another on a B2B network. Plain, polite, specific, 70-130 words, in English. " +
      "Say who is writing and what they are looking for, why the other company seems a fit (only from the facts given), and ask for a short call. " +
      "Never invent facts, numbers, prices or contact details. No subject line, no placeholders in brackets.",
    user: JSON.stringify({
      from_person: context.myName || null,
      from_company: context.myOrg,
      to_company: context.company,
      looking_for: context.objective || context.interestTitle,
      needs: context.needs,
      why_matched: context.reason,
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
  if (result.ok || result.reason !== "no_key") {
    await service.from("interest_ai_requests").insert({
      user_id: userId,
      org_id: current.id,
      outcome: result.ok ? "outreach_ai" : "outreach_fallback",
      model: result.model,
      input_tokens: result.ok ? result.inputTokens : null,
      output_tokens: result.ok ? result.outputTokens : null,
      estimated_cost_usd: result.ok ? result.costUsd : null,
    });
  }
  if (result.ok && result.value.message.trim().length >= 20) {
    return { ok: true, text: result.value.message.trim().slice(0, 2000), byAi: true };
  }
  return { ok: true, text: templateDraft(context), byAi: false };
}

export async function templateDraftFor(opportunityId: string): Promise<string | null> {
  const context = await loadDraftContext(opportunityId);
  return context ? templateDraft(context) : null;
}

export async function startOutreachAction(_prev: OutreachState, formData: FormData): Promise<OutreachState> {
  const opportunity = field(formData, "opportunity", 64);
  const body = field(formData, "body", 2000);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_outreach", { p_opportunity: opportunity, p_body: body });
  if (error || !data) {
    console.error(`startOutreachAction: ${describeSupabaseError(error)}`);
    return { error: friendly(error) };
  }
  revalidatePath("/app/opportunities");
  revalidatePath("/app/messages");
  redirect(`/app/messages/${data}?sent=1`);
}

export async function respondOutreachAction(formData: FormData) {
  const thread = field(formData, "thread", 64);
  const supabase = await createClient();
  const { error } = await supabase.rpc("respond_outreach", { p_thread: thread, p_accept: formData.get("accept") === "1" });
  if (error) console.error(`respondOutreachAction: ${describeSupabaseError(error)}`);
  revalidatePath(`/app/messages/${thread}`);
  revalidatePath("/app/messages");
}

export async function sendOutreachMessageAction(_prev: OutreachState, formData: FormData): Promise<OutreachState> {
  const thread = field(formData, "thread", 64);
  const supabase = await createClient();
  const { error } = await supabase.rpc("send_outreach_message", { p_thread: thread, p_body: field(formData, "body", 4000) });
  if (error) return { error: friendly(error) };
  revalidatePath(`/app/messages/${thread}`);
  return { ok: "Sent." };
}

export async function shareContactAction(formData: FormData) {
  const thread = field(formData, "thread", 64);
  const supabase = await createClient();
  const { error } = await supabase.rpc("share_outreach_contact", { p_thread: thread });
  if (error) console.error(`shareContactAction: ${describeSupabaseError(error)}`);
  revalidatePath(`/app/messages/${thread}`);
}

export async function proposeMeetingAction(_prev: OutreachState, formData: FormData): Promise<OutreachState> {
  const thread = field(formData, "thread", 64);
  const date = field(formData, "date", 10);
  const time = field(formData, "time", 5);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { error: "Pick a date and a time." };
  // The form asks for Addis Ababa time (UTC+3, no daylight saving).
  const at = new Date(`${date}T${time}:00+03:00`).toISOString();
  const supabase = await createClient();
  const { error } = await supabase.rpc("propose_outreach_meeting", { p_thread: thread, p_at: at, p_place: field(formData, "place", 200) });
  if (error) return { error: friendly(error) };
  revalidatePath(`/app/messages/${thread}`);
  return { ok: "Meeting proposed." };
}

export async function blockOutreachAction(formData: FormData) {
  const thread = field(formData, "thread", 64);
  const supabase = await createClient();
  const { error } = await supabase.rpc("block_outreach", { p_thread: thread });
  if (error) console.error(`blockOutreachAction: ${describeSupabaseError(error)}`);
  revalidatePath(`/app/messages/${thread}`);
  revalidatePath("/app/messages");
}

export async function reportOutreachAction(_prev: OutreachState, formData: FormData): Promise<OutreachState> {
  const thread = field(formData, "thread", 64);
  const supabase = await createClient();
  const { error } = await supabase.rpc("report_outreach", { p_thread: thread, p_reason: field(formData, "reason", 1000) });
  if (error) return { error: friendly(error) };
  return { ok: "Thanks. The Pivotroom team will look at it." };
}
