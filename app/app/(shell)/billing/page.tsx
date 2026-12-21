import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";
import { getTrial } from "@/lib/interests/data";
import { nowMs } from "@/lib/interests/trial";
import { isChapaConfigured } from "@/lib/chapa/config";
import { getBankConfig } from "@/lib/payment/bankConfig";
import { isPlanTxRef, verifyAndFinalizePlanOrder } from "@/lib/billing/verify";
import {
  ORDER_STATUS_LABEL,
  PERIOD_LABEL,
  PLAN_INFO,
  formatEtb,
  formatEtbCents,
  isPaidPlan,
  isPeriod,
  vatOf,
} from "@/lib/billing/plans";
import { PLAN_LABEL } from "@/lib/interests/constants";
import { BankReferenceForm, PlanPicker } from "@/components/app/BillingForms";

export const metadata = { title: "Plan & billing — Pivotroom" };

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Addis_Ababa" });
const day = (iso: string | null) => (iso ? dateFmt.format(new Date(iso)) : "");

type OrderRow = {
  id: string;
  plan: string;
  period: string;
  amount: number;
  method: string;
  status: string;
  tx_ref: string;
  bank_reference: string | null;
  bonus_days: number;
  credit_days: number;
  period_end: string | null;
  paid_at: string | null;
  created_at: string;
};

function orderName(o: { plan: string; period: string }): string {
  const plan = isPaidPlan(o.plan) ? PLAN_INFO[o.plan].name : o.plan;
  return `${plan}, ${isPeriod(o.period) ? PERIOD_LABEL[o.period] : o.period}`;
}

/** Company plan: what you have, until when, and paying for 6 or 12 months. */
export default async function BillingPage({ searchParams }: PageProps<"/app/billing">) {
  const { current } = await requireOrg();
  const { tx_ref: txRefParam, order: orderParam } = await searchParams;
  const txRef = typeof txRefParam === "string" ? txRefParam : null;
  const isAdmin = current.role !== "member";

  // Back from Chapa: check with Chapa straight away (the webhook does the
  // same; both are idempotent).
  let returned: { status: string } | null = null;
  if (txRef && isPlanTxRef(txRef) && isAdmin) {
    const outcome = await verifyAndFinalizePlanOrder(txRef);
    returned = { status: outcome.error ? "pending" : outcome.status };
  }

  const supabase = await createClient();
  const [{ data: org }, trial, { data: orderData }] = await Promise.all([
    supabase.from("organizations").select("plan, plan_period, plan_expires_at").eq("id", current.id).maybeSingle(),
    getTrial(current.id),
    isAdmin
      ? supabase
          .from("plan_orders")
          .select("id, plan, period, amount, method, status, tx_ref, bank_reference, bonus_days, credit_days, period_end, paid_at, created_at")
          .eq("org_id", current.id)
          .order("created_at", { ascending: false })
          .limit(20)
          .returns<OrderRow[]>()
      : Promise.resolve({ data: [] as OrderRow[] }),
  ]);
  const plan = org?.plan ?? "free";
  const orders = orderData ?? [];
  const now = nowMs();
  const bonusEligible =
    ["waiting", "active", "ended"].includes(trial.state) && (!trial.bonusUntil || now <= new Date(trial.bonusUntil).getTime());
  const bankOrder = orders.find((o) => o.method === "bank" && (o.status === "initiated" || o.status === "pending_review"));
  const focusBank = bankOrder && (orderParam === bankOrder.id || bankOrder.status === "pending_review" || !orderParam);
  const bank = getBankConfig();
  const lastPaid = orders.find((o) => o.status === "paid");

  return (
    <div className="app-page">
      <h1 className="app-h1">Plan &amp; billing</h1>
      <p className="app-sub">
        Pay for 6 or 12 months with Chapa or by bank transfer. Prices include 15% VAT. No automatic renewals.
      </p>

      {returned ? (
        returned.status === "paid" ? (
          <p className="notice ok" role="status">
            Payment received — thank you. Your plan is active now.
          </p>
        ) : returned.status === "requires_review" ? (
          <p className="notice err" role="alert">
            Chapa reported a payment we need to check by hand. Our team will update your plan shortly — there is no need
            to pay again.
          </p>
        ) : returned.status === "failed" ? (
          <p className="notice err" role="alert">
            The payment didn&apos;t go through and nothing was charged. You can try again below.
          </p>
        ) : (
          <p className="notice" role="status">
            We&apos;re waiting for Chapa to confirm your payment. Refresh this page in a minute — there is no need to pay
            again.
          </p>
        )
      ) : null}

      <section className="app-card bill-current">
        <div>
          <p className="trial-kicker">Your plan</p>
          <h2>{PLAN_LABEL[plan] ?? plan}</h2>
          <p className="muted" style={{ margin: 0 }}>
            {plan === "free"
              ? "Other companies can find you. Interests and Monday opportunities come with a plan."
              : org?.plan_expires_at
                ? `Paid until ${day(org.plan_expires_at)}${org.plan_period && isPeriod(org.plan_period) ? ` (${PERIOD_LABEL[org.plan_period]} plan)` : ""}. Pay again any time to extend it.`
                : "Set up by the Pivotroom team."}
          </p>
          {lastPaid && (lastPaid.bonus_days > 0 || lastPaid.credit_days > 0) ? (
            <p className="muted" style={{ margin: "6px 0 0" }}>
              {lastPaid.bonus_days > 0 ? `Includes ${lastPaid.bonus_days} free-trial bonus days. ` : ""}
              {lastPaid.credit_days > 0 ? `Includes ${lastPaid.credit_days} days carried over from your previous plan.` : ""}
            </p>
          ) : null}
        </div>
      </section>

      {!isAdmin ? (
        <section className="app-card">
          <p className="muted" style={{ margin: 0 }}>Only your company&apos;s owner or admins can change or pay for the plan.</p>
        </section>
      ) : focusBank && bankOrder ? (
        <section className="app-card bill-bank">
          <p className="trial-kicker">Bank transfer</p>
          <h2>
            {orderName(bankOrder)} — {formatEtb(bankOrder.amount)}
          </h2>
          {bankOrder.status === "pending_review" ? (
            <p className="muted" style={{ margin: 0 }}>
              We received your reference <strong>{bankOrder.bank_reference}</strong> and are checking the transfer. Your
              plan starts as soon as it&apos;s confirmed, usually within one working day.
            </p>
          ) : (
            <>
              <dl className="bill-dl">
                <dt>Bank</dt>
                <dd>{bank.bankName}</dd>
                <dt>Account name</dt>
                <dd>{bank.accountName}</dd>
                <dt>Account number</dt>
                <dd>
                  <strong>{bank.accountNumber}</strong>
                </dd>
                <dt>Amount</dt>
                <dd>
                  <strong>{formatEtb(bankOrder.amount)}</strong>{" "}
                  <span className="muted">(includes {formatEtbCents(vatOf(bankOrder.amount))} VAT)</span>
                </dd>
                <dt>Write in the description</dt>
                <dd>
                  <strong>{bankOrder.tx_ref}</strong>
                </dd>
              </dl>
              <BankReferenceForm orderId={bankOrder.id} />
              <p className="muted" style={{ margin: "12px 0 0", fontSize: 14 }}>
                Changed your mind? Choose another plan or Chapa below — this transfer request will be replaced.
              </p>
            </>
          )}
        </section>
      ) : null}

      {isAdmin && bankOrder?.status !== "pending_review" ? (
        <section className="app-card">
          <h2>{plan === "free" ? "Choose a plan" : "Extend or change your plan"}</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            {plan === "free"
              ? "Prices include everything in the plan. Your plan starts when the payment is confirmed."
              : "Paying for your current plan adds the time to the end. Switching plans starts the new one now, and the unused days of your current plan are added by value."}
          </p>
          <PlanPicker currentPlan={plan} bonusEligible={bonusEligible} chapaAvailable={isChapaConfigured()} />
        </section>
      ) : null}

      {isAdmin && orders.length ? (
        <section className="app-card">
          <h2>Payments</h2>
          <ul className="bill-history">
            {orders.map((o) => (
              <li key={o.id}>
                <span>
                  <strong>{orderName(o)}</strong>
                  <span className="muted">
                    {day(o.paid_at ?? o.created_at)} · {o.method === "chapa" ? "Chapa" : "Bank transfer"} ·{" "}
                    <span className="bill-code">{o.tx_ref}</span>
                    {o.status === "paid" && o.period_end ? ` · until ${day(o.period_end)}` : ""}
                  </span>
                </span>
                <span className="bill-amount">
                  {formatEtb(o.amount)}
                  <span className="bill-status">incl. {formatEtbCents(vatOf(o.amount))} VAT</span>
                  <span className={`bill-status s-${o.status}`}>{ORDER_STATUS_LABEL[o.status] ?? o.status}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="muted" style={{ margin: "12px 0 0", fontSize: 14 }}>
            Need a VAT receipt for a payment? Email <a href="mailto:hello@pivotroom.africa">hello@pivotroom.africa</a> with
            the payment code.
          </p>
        </section>
      ) : null}
    </div>
  );
}
