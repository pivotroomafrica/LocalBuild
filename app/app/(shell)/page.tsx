import Link from "next/link";
import { requireOrg } from "@/lib/org/context";
import { getCategoryNamesForRequest, getDirectoryForRequest } from "@/lib/public/cached";
import { searchExperts } from "@/lib/app/search";
import { ExpertCard } from "@/components/site/ExpertCard";
import { greeting } from "@/lib/utils/greeting";

export const metadata = { title: "Pivotroom" };

type Props = { searchParams: Promise<{ q?: string | string[] }> };

/**
 * Company app home (Claude-style): a greeting and one box. Phase 1 finds
 * experts by name, field, role or company; Phase 2 turns this box into
 * the AI conversation that also matches companies.
 */
export default async function CompanyAppHome({ searchParams }: Props) {
  const { current, fullName } = await requireOrg();
  const sp = await searchParams;
  const query = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 200);
  const [experts, categories] = await Promise.all([getDirectoryForRequest(), getCategoryNamesForRequest()]);
  const results = query ? searchExperts(experts, query) : [];
  const firstName = fullName.split(/\s+/)[0] || "there";

  return (
    <>
      <div className="app-home">
        <h1 className="app-greet">
          {greeting()}, {firstName}.<span>What does {current.name} need today?</span>
        </h1>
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
        <p className="app-hint">Soon: describe what your business needs, and Pivotroom finds the experts and companies.</p>
        {!query && categories.length ? (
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
