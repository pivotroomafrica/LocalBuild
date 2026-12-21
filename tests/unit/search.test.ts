import { test } from "node:test";
import assert from "node:assert/strict";
import { buildResult, companyWhy, plainTerms } from "../../lib/search/rank.ts";
import { parseResult } from "../../lib/search/types.ts";
import { rankExpertsByTerms, searchExperts } from "../../lib/app/search.ts";
import type { PublicDirectoryCard } from "../../lib/public/data.ts";

const expert = (slug: string, over: Partial<PublicDirectoryCard> = {}): PublicDirectoryCard =>
  ({
    slug,
    fullName: slug,
    headline: null,
    currentPosition: null,
    currentCompany: null,
    photoUrl: null,
    categoryNames: [],
    startingPrice: null,
    startingDurationMinutes: null,
    onlineEnabled: true,
    inPersonEnabled: false,
    languages: [],
    stats: {},
    giving: null,
    ...over,
  }) as PublicDirectoryCard;

const company = {
  id: "c1",
  name: "Adama FMCG Distributors",
  industry: "Distribution",
  companyType: "Distributor",
  city: "Adama",
  regionsServed: ["Oromia", "Adama"],
  offers: ["Beverage distribution", "Cold chain trucks"],
  description: null,
};

test("plainTerms drops filler words, short words and repeats", () => {
  assert.deepEqual(plainTerms("We NEED beverage distributors for juice in Adama, juice!"), [
    "beverage",
    "distributors",
    "juice",
    "adama",
  ]);
  assert.deepEqual(plainTerms("we need a"), []);
});

test("companyWhy names matched words and a served region", () => {
  assert.equal(companyWhy(company, ["beverage", "juice"], ["adama"]), "Matches “beverage” · serves adama.");
  assert.equal(companyWhy(company, ["textiles"], []), "Related to your request.");
});

test("rankExpertsByTerms: any term may match; field and role beat headline", () => {
  const list = [
    expert("a", { headline: "Finance and supply chain" }),
    expert("b", { categoryNames: ["Supply chain"] }),
    expert("c", { categoryNames: ["Marketing"] }),
  ];
  assert.deepEqual(
    rankExpertsByTerms(list, ["supply chain", "logistics"]).map((e) => e.slug),
    ["b", "a"],
  );
  assert.deepEqual(rankExpertsByTerms(list, []), []);
});

test("searchExperts needs every word to match", () => {
  const list = [expert("a", { categoryNames: ["Finance"] }), expert("b", { categoryNames: ["Finance"], currentPosition: "CFO" })];
  assert.deepEqual(searchExperts(list, "finance cfo").map((e) => e.slug), ["b"]);
});

test("buildResult keeps Deep picks in the AI's order and falls back to plain reasons", () => {
  const experts = [expert("x", { categoryNames: ["Logistics"] }), expert("y")];
  const deep = buildResult({
    mode: "deep",
    lookFor: "both",
    summary: "s",
    terms: ["beverage"],
    regions: [],
    experts,
    companies: [company],
    deep: { experts: [{ slug: "y", why: "Fits." }, { slug: "x", why: "" }], companies: [{ id: "c1", why: "" }] },
  });
  assert.deepEqual(deep.experts.map((e) => e.slug), ["y", "x"]);
  assert.equal(deep.experts[1].why, "Works in Logistics");
  assert.equal(deep.companies[0].why, "Matches “beverage”.");

  const standard = buildResult({ mode: "standard", lookFor: "both", summary: null, terms: [], regions: [], experts, companies: [], deep: null });
  assert.equal(standard.experts.length, 2);
});

test("parseResult survives junk from the database", () => {
  const r = parseResult({ mode: "weird", experts: [null, { slug: "a", why: "w" }], companies: [{ id: "c", name: "C", offers: "x" }] });
  assert.equal(r.mode, "standard");
  assert.deepEqual(r.experts, [{ slug: "a", why: "w" }]);
  assert.deepEqual(r.companies[0].offers, []);
  assert.equal(parseResult(null).experts.length, 0);
});
