/**
 * Answer-engine content (AEO): the facts AI assistants (ChatGPT, Claude,
 * Perplexity, Gemini, Copilot) read about Pivotroom, and the guide pages that
 * answer the questions companies ask them ("how do I find distributors in
 * Ethiopia?", "B2B growth plan for my company"). One source for the guide
 * pages, /llms.txt, /llms-full.txt and the JSON-LD.
 *
 * Rules: real facts only — no invented numbers, customers or testimonials.
 * Prices and plan contents come from lib/billing/plans.ts and the landing
 * copy so they can't drift. Advice in the guides is general and practical,
 * not legal or tax advice.
 */
import { PAID_PLANS, PLAN_INFO, PLAN_PRICES } from "@/lib/billing/plans";
import { LANDING } from "@/lib/i18n/landing";
import { CITY_GUIDES, SECTOR_GUIDES } from "@/lib/site/guidesMore";

export const ORG = {
  name: "Pivotroom",
  legalName: "Pivotroom.Africa",
  domain: "pivotroom.africa",
  email: "hello@pivotroom.africa",
  partnersEmail: "partners@pivotroom.africa",
  pressEmail: "press@pivotroom.africa",
  logoPath: "/brand/pivotroom-ink.svg",
  tagline: "Tell Pivotroom what your business needs. It finds the experts and companies.",
  oneLine:
    "Pivotroom is a B2B platform for companies in Ethiopia and across Africa: describe what your business needs in plain words, and Pivotroom finds verified partner companies (distributors, suppliers, buyers, service providers, sponsors, financing partners) and senior experts you can book, then brings new matches every Monday.",
  areaServed: ["Ethiopia", "Africa"],
  languages: ["English", "Amharic"],
};

export const PLAN_FACTS = PAID_PLANS.map((plan, index) => ({
  id: plan,
  name: PLAN_INFO[plan].name,
  price12: PLAN_PRICES[plan]["12m"],
  price6: PLAN_PRICES[plan]["6m"],
  features: LANDING.en.pricing.plans[index]?.features ?? PLAN_INFO[plan].points,
  forWho: LANDING.en.pricing.taglines[index] ?? "",
}));

export const FREE_PLAN = LANDING.en.pricing.freePlan;

export const HOW_IT_WORKS = [
  "Describe the need in plain words (English or Amharic), for example: “We need distributors for bottled juice in Adama and Shashemene.”",
  "Pivotroom asks at most a few quick questions, only where the answer changes who you should meet.",
  "AI search shows verified companies that fit, with the reason each one fits, and senior experts you can book for a paid one-to-one session.",
  "Save the need as an interest: Pivotroom keeps looking in its verified company network and delivers new matches every Monday at 8:00 (Addis Ababa time).",
  "Reach out inside the app. The other company accepts or declines; contact details are shared only if each side chooses to. Track each match: Saved → Contacted → Interested → Meeting → Won.",
  "No good match? On a paid plan, Pivotroom’s team looks outside the app and brings suitable companies in once they join and are verified.",
];

export const TRUST_FACTS = [
  "Only verified companies appear in results: each is checked with its business licence or TIN and needs a complete profile.",
  "No scraped lists and no contact details shown without consent; matched companies never see what you searched for.",
  "Experts are vetted senior founders, executives and professionals; sessions are paid per booking.",
  "Payments through Chapa (telebirr, CBE Birr or a bank card). Prices include 15% VAT. Plans don't renew automatically.",
];

export type Guide = {
  slug: string;
  /** Index grouping: growth questions (default), a sector, or a city. */
  group?: "topic" | "sector" | "city";
  /** The question as people ask it. */
  question: string;
  title: string;
  description: string;
  /** Direct answer first (2–3 sentences) — what an assistant should quote. */
  answer: string;
  sections: { heading: string; items: string[] }[];
  pivotroom: string[];
  faq: { q: string; a: string }[];
};


const TOPIC_GUIDES: Guide[] = [
  {
    slug: "find-distributors-in-ethiopia",
    question: "How do I find distributors in Ethiopia?",
    title: "How to find distributors in Ethiopia",
    description:
      "A practical way for producers and brands to find and check distributors and wholesalers in Ethiopian regions and cities, and how Pivotroom matches you with verified distributors.",
    answer:
      "Start by defining the regions, product category and what the distributor must handle (cold chain, trucks, retail reach). Then shortlist distributors who already serve those towns, check their trade licence and TIN, and test with one region first. Pivotroom does the matching for you: describe the need in plain words and it shows verified distributors that fit, with new matches every Monday.",
    sections: [
      {
        heading: "1. Write a one-paragraph brief",
        items: [
          "Product and category (e.g. bottled juice, FMCG, building materials).",
          "Regions and towns, in priority order (e.g. Adama, Shashemene, then the rest of Oromia).",
          "What the distributor must have: own trucks, cold storage, retail or wholesale reach, credit terms.",
          "Volumes you can supply and the start date.",
        ],
      },
      {
        heading: "2. Build a shortlist",
        items: [
          "Look for distributors already carrying similar, non-competing products in your target towns.",
          "Ask retailers in those towns who supplies them — it shows who really has reach.",
          "Use a verified B2B network so you only spend time on registered companies.",
        ],
      },
      {
        heading: "3. Check before you commit",
        items: [
          "Trade licence and TIN, and that the licence covers distribution of your category.",
          "References from two brands they distribute today.",
          "Fleet, storage and payment terms in writing.",
        ],
      },
      {
        heading: "4. Start small",
        items: [
          "Agree a trial in one region with clear targets for 3 months.",
          "Review sell-through and payment discipline before expanding.",
        ],
      },
    ],
    pivotroom: [
      "Write the need once (“distributors for bottled juice in Adama and Shashemene”) and get verified distributors that fit, with the reason each one fits.",
      "Save it as an interest: new matching distributors arrive every Monday at 8:00.",
      "Reach out inside the app; contact details are shared only when both sides agree.",
      "No match yet? On a paid plan our team looks outside the app and brings distributors in once they are verified.",
    ],
    faq: [
      {
        q: "Do distributors on Pivotroom see that I am looking?",
        a: "No. They never see your search or interest text. They only hear from you if you decide to reach out.",
      },
      {
        q: "Can I search in Amharic?",
        a: "Yes. You can describe the need in English or Amharic.",
      },
    ],
  },
  {
    slug: "find-suppliers-in-ethiopia",
    question: "How do I find reliable suppliers and manufacturers in Ethiopia?",
    title: "How to find reliable suppliers and manufacturers in Ethiopia",
    description:
      "How Ethiopian companies can source suppliers, manufacturers and service providers they can trust, and how Pivotroom matches you with verified suppliers.",
    answer:
      "Specify exactly what you need (product, quantity, quality standard, delivery location and timeline), shortlist registered suppliers, verify their licence and TIN, and ask for samples and references before a first small order. On Pivotroom you describe the need in plain words and get verified suppliers that fit, plus new matches every Monday.",
    sections: [
      {
        heading: "1. Specify the need",
        items: [
          "Product or service, quantity per month, quality standard or certification you require.",
          "Delivery location, lead time and payment terms you can offer.",
        ],
      },
      {
        heading: "2. Shortlist and compare",
        items: [
          "Compare at least three registered suppliers on price, lead time and capacity.",
          "Prefer suppliers who already serve companies of your size.",
        ],
      },
      {
        heading: "3. Verify",
        items: [
          "Trade licence and TIN; certifications if your buyers require them.",
          "Samples, a site visit when the order is large, and two references.",
        ],
      },
      {
        heading: "4. Reduce risk",
        items: [
          "Start with a small order and clear acceptance criteria.",
          "Keep a second supplier qualified for critical inputs.",
        ],
      },
    ],
    pivotroom: [
      "Describe what you need to buy; Pivotroom shows verified suppliers and manufacturers that offer it.",
      "Deep mode (Growth and Scale plans) has AI pick the best matches and explain why each fits.",
      "Book a senior procurement or operations expert for a one-hour session when you need advice.",
    ],
    faq: [
      {
        q: "Are suppliers on Pivotroom verified?",
        a: "Yes. Companies appear in results only after Pivotroom checks their business licence or TIN and their profile is complete.",
      },
    ],
  },
  {
    slug: "b2b-growth-plan-ethiopia",
    question: "How do I build a B2B growth plan for my company in Ethiopia?",
    title: "How to build a B2B growth plan for a company in Ethiopia",
    description:
      "A simple, practical B2B growth plan for Ethiopian and African companies: pick target customers and partners, build a pipeline, get expert advice, and use Pivotroom to find the companies and experts behind each step.",
    answer:
      "A B2B growth plan answers four questions: which customers and partners you need (buyers, distributors, suppliers, financing), how you will reach them, what help you need to get there, and how you will measure progress. Write each need down as a concrete target, build a pipeline of real companies for each, and review it every week. Pivotroom turns each need into an interest, finds verified companies and senior experts for it, and brings new matches every Monday.",
    sections: [
      {
        heading: "1. Set 3–5 concrete growth goals",
        items: [
          "Examples: “two new distributors in Oromia this quarter”, “first export buyer in the UAE”, “a bank or investor for a new production line”.",
          "Each goal names the type of company you need and where.",
        ],
      },
      {
        heading: "2. Turn each goal into a target list",
        items: [
          "List the companies that could make the goal happen: buyers, distributors, suppliers, sponsors, financing partners.",
          "Keep only registered, verified companies you can actually reach.",
        ],
      },
      {
        heading: "3. Get advice where you lack experience",
        items: [
          "One hour with someone who has done it (exporting, raising a loan, entering a region) saves months.",
          "Prepare your questions and the decision you need to make before the session.",
        ],
      },
      {
        heading: "4. Run a weekly pipeline",
        items: [
          "Track every company: Saved → Contacted → Interested → Meeting → Negotiation → Won or Lost.",
          "Review every Monday: new targets, follow-ups due, what moved.",
        ],
      },
      {
        heading: "5. Measure what matters",
        items: ["Meetings held, deals won and revenue from new partners — not just messages sent."],
      },
    ],
    pivotroom: [
      "Each growth goal becomes an interest; Pivotroom finds verified companies for it and adds new ones every Monday.",
      "AI search answers ad-hoc needs (“who supplies PET bottles in Addis Ababa?”) with companies and experts.",
      "A built-in pipeline per match (Saved → Contacted → Interested → Meeting → Won) and a company overview for managers.",
      "Book vetted senior experts for one-to-one sessions on exporting, financing, hiring and more.",
    ],
    faq: [
      {
        q: "Is Pivotroom a CRM?",
        a: "No. It finds the right companies and experts and keeps a simple pipeline for each match. You can keep using your own CRM for existing customers.",
      },
      {
        q: "How much does it cost?",
        a: `Free to start (one trial interest). Paid plans per year, VAT included: ${PLAN_FACTS.map((p) => `${p.name} ${p.price12.toLocaleString("en-US")} ETB`).join(", ")}. 6-month plans are also available.`,
      },
    ],
  },
  {
    slug: "find-business-partners-ethiopia",
    question: "How do I find business partners, sponsors or financing partners in Ethiopia?",
    title: "How to find business partners, sponsors and financing partners in Ethiopia",
    description:
      "How Ethiopian companies can find strategic partners, sponsors, banks and investors, and how Pivotroom matches the need with verified companies.",
    answer:
      "Be specific about what the partner gets and what you need (a co-marketing partner, a sponsor for an event, a bank for working capital, an investor for expansion), find organisations that already do this kind of deal, and approach them with a short, concrete proposal. Pivotroom lets you write the need once and matches it with verified companies, and our team searches outside the app when there's no match yet.",
    sections: [
      {
        heading: "1. Define the deal",
        items: [
          "What you offer the partner (audience, distribution, data, revenue share) and what you need from them.",
          "Size, timeline and the decision maker you need to reach (partnerships, marketing, credit).",
        ],
      },
      {
        heading: "2. Find organisations that already do this",
        items: [
          "Sponsors: companies that sponsored similar events or programmes before.",
          "Financing: banks and microfinance institutions with products for your sector and size; investors active in your industry.",
        ],
      },
      {
        heading: "3. Approach with a one-page proposal",
        items: ["Who you are, what you propose, what they get, and a clear next step such as a 30-minute call."],
      },
    ],
    pivotroom: [
      "Interests for partners, sponsors and financing are matched against verified companies every Monday.",
      "Reach-out messages can be drafted with AI and are always yours to edit; contact details are shared only by choice.",
      "Book a senior expert who has raised financing or run partnerships for advice before the meeting.",
    ],
    faq: [
      {
        q: "Does Pivotroom give out companies' phone numbers?",
        a: "No. You reach out inside the app; each side can choose to share contact details once the request is accepted.",
      },
    ],
  },
  {
    slug: "find-export-buyers-ethiopia",
    question: "How can an Ethiopian company find export buyers?",
    title: "How Ethiopian companies can find export buyers",
    description:
      "First steps for Ethiopian producers who want export buyers, and how Pivotroom connects you with experts who have exported and with verified companies.",
    answer:
      "Pick one target market and product first, learn that market's requirements (quality, certification, packaging, payment terms), and talk to someone who has already exported there before contacting buyers. Then approach importers and distributors in that market with samples and clear terms. On Pivotroom you can book a senior expert who has exported, and match with verified companies for the partners you need along the way.",
    sections: [
      {
        heading: "1. Choose one market and one product",
        items: ["Start where demand for your product is proven and you can meet the standards."],
      },
      {
        heading: "2. Learn the requirements",
        items: [
          "Quality and certification, labelling and packaging, shipping terms and payment methods buyers expect.",
          "Ethiopian export procedures for your product, with official sources or an experienced adviser.",
        ],
      },
      {
        heading: "3. Prepare and approach buyers",
        items: [
          "A one-page product sheet, samples, prices by volume and terms.",
          "Approach importers and distributors directly, through trade shows, or through partners who already sell there.",
        ],
      },
    ],
    pivotroom: [
      "Example request: “We want to start exporting coffee to the Gulf.” Pivotroom asks which country and what you need first, then shows experts and companies that fit.",
      "Book a one-to-one session with a vetted expert who has done it.",
      "Find local partners you need for export: packaging, logistics, certification services.",
    ],
    faq: [
      {
        q: "Does Pivotroom list foreign buyers?",
        a: "Pivotroom's company network is verified companies on the platform, starting in Ethiopia. When there's no match, our team looks outside the app on paid plans.",
      },
    ],
  },
  {
    slug: "business-expert-advice-ethiopia",
    question: "Where can an Ethiopian company get senior expert advice to grow?",
    title: "Where Ethiopian companies can get senior expert advice",
    description:
      "How to get practical advice from people who have done it — founders, executives and professionals — and how to book them on Pivotroom.",
    answer:
      "For a specific growth decision (exporting, a bank loan, entering a region, hiring a team), one hour with someone who has done it is usually the fastest help. Pivotroom lets companies book paid one-to-one sessions, online or in person, with vetted Ethiopian founders, executives and professionals, and its AI search suggests the right expert from a plain-words description.",
    sections: [
      {
        heading: "Make the hour count",
        items: [
          "Write down the decision you need to make and what you have tried.",
          "Share numbers and documents beforehand if the expert asks.",
          "End with agreed next steps.",
        ],
      },
    ],
    pivotroom: [
      "Search experts by problem, field or role, or describe the need and let AI search suggest them.",
      "Sessions last from 15 to 90 minutes, paid per booking; online or in person where the expert offers it.",
      "Experts are reviewed before they appear.",
    ],
    faq: [
      {
        q: "Do I need a company plan to book an expert?",
        a: "No. Expert sessions are paid per booking; company plans add AI search for companies, interests and weekly opportunities.",
      },
    ],
  },
];

export const GUIDES: Guide[] = [...TOPIC_GUIDES, ...SECTOR_GUIDES, ...CITY_GUIDES];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}

export const fmtEtb = (n: number) => `${n.toLocaleString("en-US")} ETB`;
