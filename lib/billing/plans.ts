/**
 * Company plans and prices (ETB). Must match plan_price() in migration 081.
 * Decided 2026-12-20: 6 months = half the yearly price + 10%.
 */
export type PaidPlan = "starter" | "growth" | "scale";
export type PlanPeriod = "6m" | "12m";

export const PAID_PLANS: PaidPlan[] = ["starter", "growth", "scale"];
export const PERIODS: PlanPeriod[] = ["12m", "6m"];

export const PLAN_PRICES: Record<PaidPlan, Record<PlanPeriod, number>> = {
  starter: { "12m": 15000, "6m": 8250 },
  growth: { "12m": 60000, "6m": 33000 },
  scale: { "12m": 120000, "6m": 66000 },
};

export const PLAN_INFO: Record<PaidPlan, { name: string; seats: number; interests: number; points: string[] }> = {
  starter: {
    name: "Starter",
    seats: 3,
    interests: 2,
    points: ["3 team seats", "2 new interests a month", "Monday opportunities", "AI chat for experts and companies"],
  },
  growth: {
    name: "Growth",
    seats: 15,
    interests: 8,
    points: ["15 team seats", "8 new interests a month", "Monday opportunities", "Company opportunities overview"],
  },
  scale: {
    name: "Scale",
    seats: 40,
    interests: 16,
    points: ["40 team seats", "16 new interests a month", "Monday opportunities", "Full overview with history"],
  },
};

export const PERIOD_LABEL: Record<PlanPeriod, string> = { "12m": "12 months", "6m": "6 months" };

/** Extra time when a company chooses a plan during its free trial or within 7 days after. */
export const TRIAL_BONUS_LABEL: Record<PlanPeriod, string> = { "12m": "1 extra month", "6m": "2 extra weeks" };

export function isPaidPlan(v: unknown): v is PaidPlan {
  return v === "starter" || v === "growth" || v === "scale";
}
export function isPeriod(v: unknown): v is PlanPeriod {
  return v === "6m" || v === "12m";
}

/** Ethiopian VAT. Plan prices INCLUDE it (owner decision 2026-12-21). */
export const VAT_RATE = 0.15;

/** The VAT part of a VAT-inclusive price, rounded to cents. */
export function vatOf(inclusive: number): number {
  return Math.round((inclusive - inclusive / (1 + VAT_RATE)) * 100) / 100;
}

export function formatEtbCents(n: number): string {
  return `${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
}

export function formatEtb(n: number): string {
  return `${Math.round(n).toLocaleString("en-US")} ETB`;
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  initiated: "Not paid yet",
  pending_review: "Waiting for our check",
  paid: "Paid",
  failed: "Not completed",
  cancelled: "Replaced",
  requires_review: "Being checked",
};
