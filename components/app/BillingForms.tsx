"use client";

import { useActionState, useState } from "react";
import { startPlanPaymentAction, type BillingFormState } from "@/lib/billing/actions";
import {
  PAID_PLANS,
  PERIODS,
  PERIOD_LABEL,
  PLAN_INFO,
  PLAN_PRICES,
  TRIAL_BONUS_LABEL,
  formatEtb,
  formatEtbCents,
  vatOf,
  type PaidPlan,
  type PlanPeriod,
} from "@/lib/billing/plans";

function Notice({ state }: { state: BillingFormState }) {
  if (state.error) {
    return (
      <p className="notice err" role="alert">
        {state.error}
      </p>
    );
  }
  if (state.ok) {
    return (
      <p className="notice ok" role="status">
        {state.ok}
      </p>
    );
  }
  return null;
}

/** Choose plan and 6 or 12 months; payment is always through Chapa. */
export function PlanPicker({
  currentPlan,
  bonusEligible,
  chapaAvailable,
}: {
  currentPlan: string;
  bonusEligible: boolean;
  chapaAvailable: boolean;
}) {
  const [period, setPeriod] = useState<PlanPeriod>("12m");
  const [plan, setPlan] = useState<PaidPlan>(currentPlan === "starter" || currentPlan === "scale" ? currentPlan : "growth");
  const [state, action, pending] = useActionState<BillingFormState, FormData>(async (prev, formData) => {
    const result = await startPlanPaymentAction(prev, formData);
    if (result.goTo) window.location.assign(result.goTo);
    return result;
  }, {});

  const price = PLAN_PRICES[plan][period];
  const monthly = Math.round(price / (period === "12m" ? 12 : 6));

  return (
    <form action={action} className="bill-form">
      <Notice state={state} />
      <input type="hidden" name="period" value={period} />
      <div className="bill-period" role="radiogroup" aria-label="How long">
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={period === p}
            className={period === p ? "on" : undefined}
            onClick={() => setPeriod(p)}
          >
            {PERIOD_LABEL[p]}
            {p === "12m" ? <span className="bill-save">Save 9%</span> : null}
          </button>
        ))}
      </div>

      <fieldset className="bill-plans">
        <legend className="sr-only">Plan</legend>
        {PAID_PLANS.map((p) => {
          const info = PLAN_INFO[p];
          return (
            <label key={p} className={`bill-plan${plan === p ? " on" : ""}`}>
              <input type="radio" name="plan" value={p} checked={plan === p} onChange={() => setPlan(p)} />
              <span className="bill-plan-head">
                <strong>{info.name}</strong>
                {currentPlan === p ? <span className="bill-tag">Your plan</span> : null}
              </span>
              <span className="bill-price">{formatEtb(PLAN_PRICES[p][period])}</span>
              <span className="muted bill-per">
                for {PERIOD_LABEL[period]} · about {formatEtb(PLAN_PRICES[p][period] / (period === "12m" ? 12 : 6))} a month
              </span>
              <ul>
                {info.points.map((point) => (
                  <li key={point}>
                    <span className="ms" aria-hidden="true">
                      check
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </label>
          );
        })}
      </fieldset>

      {bonusEligible ? (
        <p className="bill-bonus">
          <span className="ms" aria-hidden="true">
            workspace_premium
          </span>
          Free-trial reward: you get {TRIAL_BONUS_LABEL[period]} on top when you pay now.
        </p>
      ) : null}

      <input type="hidden" name="method" value="chapa" />
      <p className="muted bill-chapa">
        <span className="ms" aria-hidden="true">
          lock
        </span>
        You pay securely with Chapa: telebirr, CBE Birr or a bank card. Your plan starts as soon as it&apos;s paid.
      </p>
      {chapaAvailable ? null : (
        <p className="notice err" role="alert">
          Online payment is paused for a moment. Please try again later.
        </p>
      )}

      <div className="bill-total">
        <div>
          <span className="muted">Total</span>
          <strong>{formatEtb(price)}</strong>
          <span className="muted">
            {PLAN_INFO[plan].name}, {PERIOD_LABEL[period]} · about {formatEtb(monthly)} a month
          </span>
          <span className="muted bill-vat">Includes 15% VAT ({formatEtbCents(vatOf(price))})</span>
        </div>
        <button type="submit" className="btn btn-ink md" disabled={pending || !chapaAvailable}>
          {pending ? "Starting…" : "Pay with Chapa"}
        </button>
      </div>
    </form>
  );
}
