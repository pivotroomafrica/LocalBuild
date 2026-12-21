"use client";

import { useActionState, useState } from "react";
import { startPlanPaymentAction, submitBankReferenceAction, type BillingFormState } from "@/lib/billing/actions";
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

/** Choose plan, 6 or 12 months, and how to pay. */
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
  const [method, setMethod] = useState<"chapa" | "bank">(chapaAvailable ? "chapa" : "bank");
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

      <fieldset className="bill-methods">
        <legend>How to pay</legend>
        {chapaAvailable ? (
          <label className={`bill-method${method === "chapa" ? " on" : ""}`}>
            <input type="radio" name="method" value="chapa" checked={method === "chapa"} onChange={() => setMethod("chapa")} />
            <span>
              <strong>Chapa</strong>
              <span className="muted">telebirr, CBE Birr or a bank card. Your plan starts as soon as it&apos;s paid.</span>
            </span>
          </label>
        ) : null}
        <label className={`bill-method${method === "bank" ? " on" : ""}`}>
          <input type="radio" name="method" value="bank" checked={method === "bank"} onChange={() => setMethod("bank")} />
          <span>
            <strong>Bank transfer</strong>
            <span className="muted">Pay to our CBE account and send us the reference. We confirm within one working day.</span>
          </span>
        </label>
      </fieldset>

      <div className="bill-total">
        <div>
          <span className="muted">Total</span>
          <strong>{formatEtb(price)}</strong>
          <span className="muted">
            {PLAN_INFO[plan].name}, {PERIOD_LABEL[period]} · about {formatEtb(monthly)} a month
          </span>
          <span className="muted bill-vat">Includes 15% VAT ({formatEtbCents(vatOf(price))})</span>
        </div>
        <button type="submit" className="btn btn-ink md" disabled={pending}>
          {pending ? "Starting…" : method === "chapa" ? "Pay with Chapa" : "Get bank details"}
        </button>
      </div>
    </form>
  );
}

/** Bank transfer: send us the transfer reference. */
export function BankReferenceForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState<BillingFormState, FormData>(submitBankReferenceAction, {});
  if (state.ok) return <Notice state={state} />;
  return (
    <form action={action} className="app-form">
      <Notice state={state} />
      <input type="hidden" name="order" value={orderId} />
      <div className="field">
        <label htmlFor="bank-ref">Transfer reference</label>
        <input
          id="bank-ref"
          name="reference"
          className="input"
          required
          minLength={3}
          maxLength={120}
          placeholder="e.g. FT24355ABCDE"
          autoComplete="off"
        />
      </div>
      <button type="submit" className="btn btn-ink md" disabled={pending}>
        {pending ? "Sending…" : "I've paid — send reference"}
      </button>
    </form>
  );
}
