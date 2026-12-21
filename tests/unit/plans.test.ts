import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PAID_PLANS, PLAN_INFO, PLAN_PRICES, vatOf } from "../../lib/billing/plans.ts";

const sql = (file: string) => readFileSync(new URL(`../../supabase/migrations/${file}`, import.meta.url), "utf8");

test("plan prices in the app match plan_price() in migration 081", () => {
  const m = sql("081_plan_billing.sql");
  for (const period of ["12m", "6m"] as const) {
    const line = m.split("\n").find((l) => l.includes(`when '${period}' then case p_plan`));
    assert.ok(line, `no SQL price line for ${period}`);
    for (const plan of PAID_PLANS) {
      const found: RegExpMatchArray | null = line.match(new RegExp(`when '${plan}' then (\\d+)`));
      assert.equal(Number(found?.[1]), PLAN_PRICES[plan][period], `${plan} ${period}`);
    }
  }
});

test("6 months costs half the yearly price plus 10%", () => {
  for (const plan of PAID_PLANS) assert.equal(PLAN_PRICES[plan]["6m"], Math.round(PLAN_PRICES[plan]["12m"] * 0.55));
});

test("seat limits in the app match plan_seat_limit() in migration 083", () => {
  const m = sql("083_seat_limits.sql");
  for (const plan of PAID_PLANS) {
    const found = m.match(new RegExp(`when '${plan}' then (\\d+)`));
    assert.equal(Number(found?.[1]), PLAN_INFO[plan].seats, plan);
  }
});

test("VAT is the 15% included in a VAT-inclusive price", () => {
  assert.equal(vatOf(60000), 7826.09);
  assert.equal(vatOf(15000), 1956.52);
  assert.equal(vatOf(0), 0);
});
