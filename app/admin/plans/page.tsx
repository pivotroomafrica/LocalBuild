import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { reviewPlanOrderAction } from "@/lib/billing/actions";
import { ORDER_STATUS_LABEL, PERIOD_LABEL, PLAN_INFO, formatEtb, isPaidPlan, isPeriod } from "@/lib/billing/plans";
import "../weekly/weekly.css";

export const metadata = { title: "Plan payments" };

const fmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Addis_Ababa",
});
const TABS = [
  { key: "", label: "To check" },
  { key: "paid", label: "Paid" },
  { key: "all", label: "All" },
];

type Row = {
  id: string;
  org_id: string;
  plan: string;
  period: string;
  amount: number;
  method: string;
  status: string;
  tx_ref: string;
  bank_reference: string | null;
  provider_reference: string | null;
  provider_mode: string | null;
  review_note: string | null;
  bonus_days: number;
  credit_days: number;
  period_end: string | null;
  created_at: string;
  paid_at: string | null;
};

/** Admin: company plan payments. Bank transfers and Chapa payments that
 * didn't match the order are confirmed or rejected here. */
export default async function AdminPlanPaymentsPage({ searchParams }: PageProps<"/admin/plans">) {
  const { tab } = await searchParams;
  const current = tab === "paid" || tab === "all" ? tab : "";
  const supabase = await createClient();
  let query = supabase
    .from("plan_orders")
    .select(
      "id, org_id, plan, period, amount, method, status, tx_ref, bank_reference, provider_reference, provider_mode, review_note, bonus_days, credit_days, period_end, created_at, paid_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (current === "") query = query.in("status", ["pending_review", "requires_review"]);
  if (current === "paid") query = query.eq("status", "paid");
  const { data } = await query.returns<Row[]>();
  const rows = data ?? [];
  const orgIds = [...new Set(rows.map((r) => r.org_id))];
  const { data: orgs } = orgIds.length
    ? await supabase.from("organizations").select("id, name, plan").in("id", orgIds)
    : { data: [] as { id: string; name: string; plan: string }[] };
  const orgName = new Map((orgs ?? []).map((o) => [o.id, o.name]));

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="ws-h1">Plan payments</h1>
        <p className="muted" style={{ margin: 0 }}>
          Company plans paid with Chapa start automatically. Bank transfers — and Chapa payments whose amount or reference
          didn&apos;t match — wait here. Check the bank statement for the payment code, then confirm.
        </p>
      </div>
      <nav className="opp-tabs" aria-label="Plan payment views">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key ? `/admin/plans?tab=${t.key}` : "/admin/plans"} aria-current={current === t.key ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>

      {!rows.length ? (
        <section className="panel">
          <p className="muted" style={{ margin: 0 }}>{current ? "Nothing here yet." : "Nothing to check right now."}</p>
        </section>
      ) : null}

      {rows.map((r) => {
        const toCheck = r.status === "pending_review" || r.status === "requires_review";
        return (
          <section key={r.id} className="panel stack" style={{ gap: 10 }}>
            <div className="wk-head">
              <div>
                <h2 className="ws-h2" style={{ margin: 0 }}>
                  {orgName.get(r.org_id) ?? "Company"} — {isPaidPlan(r.plan) ? PLAN_INFO[r.plan].name : r.plan},{" "}
                  {isPeriod(r.period) ? PERIOD_LABEL[r.period] : r.period}
                </h2>
                <p className="muted" style={{ margin: "4px 0 0" }}>
                  {formatEtb(r.amount)} · {r.method === "chapa" ? `Chapa${r.provider_mode ? ` (${r.provider_mode})` : ""}` : "Bank transfer"} ·
                  code <strong>{r.tx_ref}</strong> · {fmt.format(new Date(r.created_at))}
                </p>
              </div>
              <span className={`wk-status wk-${toCheck ? "prepared" : r.status === "paid" ? "released" : "skipped"}`}>
                {ORDER_STATUS_LABEL[r.status] ?? r.status}
              </span>
            </div>
            <dl className="opp-facts">
              {r.bank_reference ? (
                <>
                  <dt>Their reference</dt>
                  <dd>{r.bank_reference}</dd>
                </>
              ) : null}
              {r.provider_reference ? (
                <>
                  <dt>Chapa reference</dt>
                  <dd>{r.provider_reference}</dd>
                </>
              ) : null}
              {r.review_note ? (
                <>
                  <dt>Note</dt>
                  <dd>{r.review_note}</dd>
                </>
              ) : null}
              {r.status === "paid" && r.period_end ? (
                <>
                  <dt>Plan until</dt>
                  <dd>
                    {fmt.format(new Date(r.period_end))}
                    {r.bonus_days ? ` · ${r.bonus_days} trial bonus days` : ""}
                    {r.credit_days ? ` · ${r.credit_days} days carried over` : ""}
                  </dd>
                </>
              ) : null}
            </dl>
            {toCheck ? (
              <form action={reviewPlanOrderAction} className="stack" style={{ gap: 8 }}>
                <input type="hidden" name="order" value={r.id} />
                <input name="note" className="input" maxLength={400} placeholder="Note (optional), e.g. seen on CBE statement 21 Dec" aria-label="Note" />
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <button type="submit" name="decision" value="approve" className="btn btn-ink md">
                    Confirm payment — start plan
                  </button>
                  <button type="submit" name="decision" value="reject" className="btn md">
                    Not received — reject
                  </button>
                </div>
              </form>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
