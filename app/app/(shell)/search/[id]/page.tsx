import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";
import { getDirectoryForRequest } from "@/lib/public/cached";
import { ExpertCard } from "@/components/site/ExpertCard";
import { parseResult } from "@/lib/search/types";
import { requestFollowupAction } from "@/lib/search/actions";
import { getAllowance } from "@/lib/search/data";

export const metadata = { title: "Search — Pivotroom" };

const FOLLOWUP_ERRORS: Record<string, string> = {
  plan: "Asking our team to look for you comes with a paid plan.",
  limit: "Your company already has 10 requests with our team. We'll get back to you on those first.",
  error: "That didn't work. Please try again.",
};

const MODE_LABEL = { keyword: "Keyword search", standard: "AI search", deep: "Deep search" } as const;

/** A saved search (087): what was asked, experts and verified companies. */
export default async function SearchResultPage({ params, searchParams }: PageProps<"/app/search/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { current } = await requireOrg();
  const supabase = await createClient();
  const [{ data: row }, directory, { data: threads }, allowance] = await Promise.all([
    supabase
      .from("app_searches")
      .select("id, org_id, query, mode, summary, result, followup_status, followup_note, created_at")
      .eq("id", id)
      .maybeSingle(),
    getDirectoryForRequest(),
    supabase.rpc("my_outreach_threads", { p_org: current.id }),
    getAllowance(current.id),
  ]);
  if (!row || row.org_id !== current.id) notFound();

  const result = parseResult(row.result);
  const bySlug = new Map(directory.map((e) => [e.slug, e]));
  const experts = result.experts.flatMap((e) => {
    const card = bySlug.get(e.slug);
    return card ? [{ card, why: e.why }] : [];
  });
  const openWith = new Map(
    (threads ?? []).filter((t) => ["pending", "accepted"].includes(t.status)).map((t) => [t.other_org, t.id]),
  );
  const isPaid = allowance.plan !== "free";
  const followupError = typeof sp.followup === "string" ? (FOLLOWUP_ERRORS[sp.followup] ?? FOLLOWUP_ERRORS.error) : null;
  const nothing = !experts.length && !result.companies.length;
  const showCompanies = result.lookFor !== "experts" || result.companies.length > 0;
  const showExperts = result.lookFor !== "companies" || experts.length > 0;

  return (
    <div className="app-page app-search">
      <p className="app-sub" style={{ marginBottom: 4 }}>
        <Link href="/app">← New request</Link>
      </p>
      <h1 className="app-h1 app-search-q">&ldquo;{row.query}&rdquo;</h1>
      <p className="app-sub">
        <span className="app-search-mode">{MODE_LABEL[result.mode]}</span>
        {result.summary ? ` ${result.summary}` : ""}
      </p>
      {sp.deep === "off" ? (
        <p className="notice" role="status">
          Deep mode wasn&apos;t available just now, so these are Standard results.
        </p>
      ) : null}
      {result.mode === "keyword" ? (
        <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>
          AI wasn&apos;t used for this search, so results match your words only. Try naming the product, service or
          type of company.
        </p>
      ) : null}

      {showCompanies ? (
        <section className="app-card">
          <h2>Companies</h2>
          {result.companies.length ? (
            <ul className="srch-list">
              {result.companies.map((c) => {
                const thread = openWith.get(c.id);
                return (
                  <li key={c.id} className="srch-co">
                    <div className="srch-co-head">
                      <strong>{c.name}</strong>
                      <span className="srch-verified">
                        <span className="ms" aria-hidden="true">
                          verified
                        </span>
                        Verified
                      </span>
                    </div>
                    <p className="muted srch-meta">
                      {[c.industry, c.companyType, c.city].filter(Boolean).join(" · ")}
                      {c.regionsServed.length ? ` · Serves ${c.regionsServed.slice(0, 4).join(", ")}` : ""}
                    </p>
                    {c.offers.length ? <p className="srch-offers">Offers: {c.offers.slice(0, 6).join(", ")}</p> : null}
                    <p className="srch-why">{c.why}</p>
                    <div className="srch-actions">
                      {thread ? (
                        <Link href={`/app/messages/${thread}`} className="btn btn-line sm">
                          Open conversation
                        </Link>
                      ) : (
                        <Link href={`/app/companies/${c.id}/reach-out?from=${row.id}`} className="btn btn-ink sm">
                          Reach out
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              No verified company on Pivotroom matches this yet.
            </p>
          )}
        </section>
      ) : null}

      {showExperts ? (
        <section className="app-results" style={{ marginTop: 20 }}>
          <div className="app-results-head">
            <h2>Experts</h2>
          </div>
          {experts.length ? (
            <div className="app-results-grid">
              {experts.map(({ card, why }) => (
                <div key={card.slug} className="srch-expert">
                  <ExpertCard expert={card} showFormat />
                  <p className="srch-why">{why}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">No expert matches this yet.</p>
          )}
        </section>
      ) : null}

      <section className="app-card srch-followup">
        {row.followup_status === "open" ? (
          <p style={{ margin: 0 }}>
            <strong>Our team is looking for you.</strong>{" "}
            <span className="muted">We search outside the app and bring you companies once they join and are verified.</span>
          </p>
        ) : row.followup_status === "done" ? (
          <p style={{ margin: 0 }}>
            <strong>From the Pivotroom team:</strong> {row.followup_note}
          </p>
        ) : isPaid ? (
          <form action={requestFollowupAction} className="srch-followup-form">
            <input type="hidden" name="search" value={row.id} />
            <p style={{ margin: 0 }}>
              <strong>{nothing ? "Nothing fits?" : "Not quite right?"}</strong>{" "}
              <span className="muted">Our team can look outside the app and bring suitable companies to you.</span>
            </p>
            {followupError ? (
              <p className="notice err" role="alert">
                {followupError}
              </p>
            ) : null}
            <button type="submit" className="btn btn-line sm">
              Ask Pivotroom to look for us
            </button>
          </form>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            On a paid plan, our team can look outside the app when nothing fits. <Link href="/app/billing">See plans</Link>
          </p>
        )}
      </section>
    </div>
  );
}
