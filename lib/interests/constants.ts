/** Shared lists for interests, opportunities and company profiles. Safe to
 * import from client and server code (no secrets, no server APIs). */

export const INTEREST_CATEGORIES = [
  { value: "distributors", label: "Distributors / resellers" },
  { value: "suppliers", label: "Suppliers / manufacturers" },
  { value: "clients", label: "Clients / buyers" },
  { value: "partners", label: "Strategic partners" },
  { value: "sponsors", label: "Sponsors" },
  { value: "financing", label: "Financing / banks / investors" },
  { value: "service_providers", label: "Service providers" },
  { value: "trade", label: "Export / import partners" },
  { value: "other", label: "Other" },
] as const;

export type InterestCategory = (typeof INTEREST_CATEGORIES)[number]["value"];

export const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(
  INTEREST_CATEGORIES.map((c) => [c.value, c.label]),
);

export const COMPANY_TYPES = [
  "Manufacturer",
  "Distributor",
  "Wholesaler",
  "Retailer",
  "Importer",
  "Exporter",
  "Service provider",
  "Bank",
  "Microfinance institution",
  "Investor",
  "Insurance company",
  "Consultancy",
  "NGO",
  "Government agency",
];

/** Ethiopian regions and chartered cities, plus large towns people name. */
export const ETHIOPIA_REGIONS = [
  "Addis Ababa",
  "Afar",
  "Amhara",
  "Benishangul-Gumuz",
  "Central Ethiopia",
  "Dire Dawa",
  "Gambela",
  "Harari",
  "Oromia",
  "Sidama",
  "Somali",
  "South Ethiopia",
  "South West Ethiopia",
  "Tigray",
];

export const ETHIOPIA_TOWNS: Record<string, string> = {
  adama: "Oromia",
  nazret: "Oromia",
  jimma: "Oromia",
  shashemene: "Oromia",
  bishoftu: "Oromia",
  "debre zeit": "Oromia",
  ambo: "Oromia",
  nekemte: "Oromia",
  "bahir dar": "Amhara",
  gondar: "Amhara",
  dessie: "Amhara",
  "debre birhan": "Amhara",
  mekelle: "Tigray",
  hawassa: "Sidama",
  "arba minch": "South Ethiopia",
  wolaita: "South Ethiopia",
  jijiga: "Somali",
  harar: "Harari",
  semera: "Afar",
  "dire dawa": "Dire Dawa",
  "addis ababa": "Addis Ababa",
  addis: "Addis Ababa",
  gambela: "Gambela",
  assosa: "Benishangul-Gumuz",
};

export const VISIBILITY_OPTIONS = [
  { value: "me", label: "Only me", hint: "Admins see only that an interest exists." },
  { value: "admins", label: "Me + company admins", hint: "Recommended." },
  { value: "company", label: "Whole company", hint: "Everyone in your team can see it and its results." },
] as const;

export const PIPELINE = [
  { value: "new", label: "New" },
  { value: "saved", label: "Saved" },
  { value: "reviewing", label: "Reviewing" },
  { value: "contacted", label: "Contacted" },
  { value: "interested", label: "Interested" },
  { value: "meeting", label: "Meeting scheduled" },
  { value: "negotiation", label: "Negotiation" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
  { value: "dismissed", label: "Not relevant" },
] as const;

export const PLAN_LABEL: Record<string, string> = {
  free: "Free profile",
  starter: "Starter",
  growth: "Growth",
  scale: "Scale",
};

/** Shown when weekly matching found no company for an interest: we never
 * force a weak match; the Pivotroom team looks outside the app. */
export const NOTED_TEXT =
  "No match in Pivotroom yet. We've taken note of this need, and our team is now looking for potential matches outside the app. Please wait — we'll let you know.";

/** An interest that has seen every company that fits (weekly matching). */
export function ranOutText(shown: number): string {
  return `You've seen all ${shown} ${shown === 1 ? "company" : "companies"} that fit so far. We'll show you new ones as soon as they join, and our team is also looking outside the app.`;
}
