import Link from "next/link";
import { requireOrg } from "@/lib/org/context";
import { getCategoryNamesForRequest, getDirectoryForRequest } from "@/lib/public/cached";
import { searchExperts } from "@/lib/app/search";
import { ExpertCard } from "@/components/site/ExpertCard";
import { greeting } from "@/lib/utils/greeting";
import { getAllowance } from "@/lib/search/data";
import { SearchComposer } from "@/components/app/SearchComposer";

export const metadata = { title: "Pivotroom" };

type Props = { searchParams: Promise<{ q?: string | string[] }> };

/**
 * Company app home (Claude-style): a greeting and one box. Companies with
 * AI search (paid plans, or a free trial in progress) describe the need in
 * plain words and get experts and verified companies (087). Other free
 * companies search experts by name, field, role or company.
 */
export default async function CompanyAppHome({ searchParams }: Props) {
  const { current, fullName } = await requireOrg();
  const sp = await searchParams;
  const query = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 200);
  const [experts, categories, allowance] = await Promise.all([
    getDirectoryForRequest(),
    getCategoryNamesForRequest(),
    getAllowance(current.id),
  ]);
  const results = query ? searchExperts(experts, query) : [];
  const firstName = fullName.split(/\s+/)[0] || "there";

  return (
    <>
      <div className="app-home">
        <h1 className="app-greet">
          {greeting()}, {firstName}.<span>What does {current.name} need today?</span>
        </h1>
        {allowance.ai && !query ? (
          <SearchComposer deepAllowed={allowance.deep} aiLeft={allowance.left} />
        ) : (
          <>
            <form action="/app" method="get" className="app-composer" role="search">
              <label htmlFor="app-q" className="sr-only">
                Search experts
              </label>
              <input
                id="app-q"
                name="q"
                defaultValue={query}
                maxLength={200}
                autoComplete="off"
                autoFocus={!query}
                placeholder="Search experts by name, field or role…"
              />
              <button type="submit" className="app-send" aria-label="Search">
                <span className="ms" aria-hidden="true">
                  arrow_upward
                </span>
              </button>
            </form>
            <p className="app-hint">
              {allowance.ai ? (
                <>
                  Searching experts by name or field. <Link href="/app">Describe a need instead</Link>
                </>
              ) : (
                <>
                  With a plan, describe what your business needs and Pivotroom finds experts and companies.{" "}
                  <Link href="/app/billing">See plans</Link>
                </>
              )}
            </p>
          </>
        )}
        {!query && !allowance.ai && categories.length ? (
          <div className="app-chips">
            {categories.slice(0, 8).map((name) => (
              <Link key={name} href={`/app?q=${encodeURIComponent(name)}`} className="app-chip">
                {name}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      {query ? (
        <section className="app-results" aria-live="polite">
          <div className="app-results-head">
            <h2>
              {results.length
                ? `${results.length} ${results.length === 1 ? "expert" : "experts"} for “${query}”`
                : `No experts found for “${query}”`}
            </h2>
            <Link href="/app" className="app-link-btn">
              Clear
            </Link>
          </div>
          {results.length ? (
            <div className="app-results-grid">
              {results.slice(0, 24).map((expert) => (
                <ExpertCard key={expert.slug} expert={expert} showFormat />
              ))}
            </div>
          ) : (
            <p className="muted">Try a field like “Finance” or “Marketing”, or part of a name.</p>
          )}
        </section>
      ) : null}
    </>
  );
}
