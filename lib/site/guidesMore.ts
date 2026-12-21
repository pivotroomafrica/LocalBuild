/**
 * Sector and city guides (AEO/SEO). Same rules as lib/site/aeo.ts: general,
 * practical guidance and well-known public facts only. No invented numbers,
 * customers or claims about who is on Pivotroom.
 */
import type { Guide } from "@/lib/site/aeo";

const VERIFIED =
  "Companies appear in Pivotroom results only after their business licence or TIN is checked and their profile is complete.";

export const SECTOR_GUIDES: Guide[] = [
  {
    slug: "coffee-export-ethiopia",
    group: "sector",
    question: "How do I start exporting coffee from Ethiopia?",
    title: "How to start exporting coffee from Ethiopia",
    description:
      "First steps for Ethiopian coffee producers, washing stations and traders who want to export: licences, quality, buyers and partners, and how Pivotroom helps.",
    answer:
      "Get the export licence and registration the current rules require (coffee exporters are regulated by the Ethiopian Coffee and Tea Authority, ECTA), secure a reliable supply and quality grading, then find buyers in one target market with samples and clear terms. Talk to someone who has exported coffee before your first contract. On Pivotroom you can book senior experts who have done it and find verified local partners such as processors, logistics and packaging companies.",
    sections: [
      {
        heading: "1. Licence and rules",
        items: [
          "Check the current export requirements with ECTA and the Ministry of Trade; the rules on who may export and how coffee is bought have changed in recent years.",
          "Register your business correctly (trade licence, TIN, export registration) before talking to buyers.",
        ],
      },
      {
        heading: "2. Supply and quality",
        items: [
          "Secure supply from your own farm, washing stations or licensed suppliers through the routes the current rules allow.",
          "Know your grades, cupping scores and traceability; specialty buyers ask for them first.",
        ],
      },
      {
        heading: "3. Buyers",
        items: [
          "Pick one market first (for example the Gulf, Europe, East Asia or the US) and learn its requirements.",
          "Approach importers and roasters with samples, a clear price basis (FOB) and shipment timing.",
          "Trade fairs, embassies' trade offices and specialty coffee associations are common ways to meet buyers.",
        ],
      },
      {
        heading: "4. Partners you will need",
        items: [
          "Dry mill and warehouse, freight forwarder and clearing agent, packaging (jute and GrainPro-type liners), and a bank for export finance.",
        ],
      },
    ],
    pivotroom: [
      "Describe the need (“first export buyer for washed Yirgacheffe coffee”) and Pivotroom suggests senior experts who have exported, plus verified local partners.",
      "Save it as an interest and get new matching companies every Monday.",
      "Book a one-to-one session with an expert before signing your first contract.",
    ],
    faq: [
      {
        q: "Does Pivotroom find overseas coffee buyers?",
        a: "Pivotroom's company network is verified companies registered on Pivotroom, mostly in Ethiopia. It helps you with experts who have exported and with the local partners you need; overseas buyers appear only if they join and are verified.",
      },
    ],
  },
  {
    slug: "agro-processing-suppliers-buyers-ethiopia",
    group: "sector",
    question: "How does an agro-processing company in Ethiopia find raw material suppliers and buyers?",
    title: "Agro-processing in Ethiopia: finding raw material suppliers and buyers",
    description:
      "How Ethiopian food and agro-processing companies can secure steady raw material supply and find wholesale and institutional buyers, and how Pivotroom helps.",
    answer:
      "Secure supply first: contract farmers, cooperatives and aggregators in the regions that grow your crop, with agreed quality, volumes and price formulas. Then line up buyers before you scale: wholesalers, distributors, supermarkets, hotels and institutions, plus export buyers if your product qualifies. On Pivotroom you describe each need and get verified suppliers, distributors and buyers that fit, with new matches every Monday.",
    sections: [
      {
        heading: "1. Raw material supply",
        items: [
          "Map where your crop is grown and when it is harvested; plan storage for the off-season.",
          "Work with cooperatives, unions and aggregators for volume, and agree quality standards in writing.",
          "Keep at least two supply sources for your main input.",
        ],
      },
      {
        heading: "2. Buyers",
        items: [
          "Wholesalers and distributors for retail reach; hotels, caterers and institutions for steady volume.",
          "Get the certification your buyers require (for example from the Ethiopian Standards Agency or food safety certification) before approaching them.",
        ],
      },
      {
        heading: "3. Partners",
        items: [
          "Packaging suppliers, transport with the right storage, and machinery service providers.",
          "Financing: banks and leasing companies that fund equipment and working capital.",
        ],
      },
    ],
    pivotroom: [
      "One interest per need: “sesame suppliers in Amhara”, “distributors for packaged flour in Addis”.",
      "Verified matches with the reason each one fits, and new ones every Monday.",
      "Senior experts in food processing, quality and export for one-to-one advice.",
    ],
    faq: [{ q: "Are the companies verified?", a: VERIFIED }],
  },
  {
    slug: "packaging-suppliers-ethiopia",
    group: "sector",
    question: "Where can manufacturers in Ethiopia find packaging and input suppliers?",
    title: "Finding packaging and input suppliers for manufacturing in Ethiopia",
    description:
      "How Ethiopian manufacturers and FMCG brands can find packaging, labels, raw materials and service providers they can rely on, and how Pivotroom helps.",
    answer:
      "Write a clear specification (material, size, print, food-contact needs, monthly volume, delivery point), compare at least three registered local suppliers against importing, and test with a small order before committing. Watch lead times and foreign-currency exposure for imported inputs. On Pivotroom you describe the input once and get verified suppliers that fit.",
    sections: [
      {
        heading: "1. Specify",
        items: [
          "Material and format (PET, glass, carton, flexible film, labels), dimensions, print colours, food-contact requirements.",
          "Monthly volume, delivery location, and how much stock you can hold.",
        ],
      },
      {
        heading: "2. Local or imported",
        items: [
          "Local suppliers mean shorter lead times and payment in birr; imports can mean better prices but longer lead times and foreign-currency needs.",
          "Many companies keep one local and one imported source for critical packaging.",
        ],
      },
      {
        heading: "3. Check and start small",
        items: [
          "Trade licence and TIN, samples, a factory visit for large orders, and references.",
          "A first small order with clear acceptance criteria.",
        ],
      },
    ],
    pivotroom: [
      "Describe the input (“food-grade PET preforms, 500 ml, Addis delivery”) and get verified suppliers that offer it.",
      "Save it as an interest so new suppliers that join are matched automatically every Monday.",
      "Book a procurement or operations expert to review a large contract.",
    ],
    faq: [{ q: "Are the suppliers verified?", a: VERIFIED }],
  },
  {
    slug: "import-partners-ethiopia",
    group: "sector",
    question: "How do I set up importing for my Ethiopian business?",
    title: "Importing into Ethiopia: partners and first steps",
    description:
      "First steps for Ethiopian companies that need to import machinery, raw materials or goods: licences, foreign currency, logistics partners and expert advice.",
    answer:
      "Make sure your business licence covers importing, plan the foreign currency and bank process with your bank early, and choose a freight forwarder and customs clearing agent with experience in your product. Get advice from someone who has imported the same kind of goods before placing a large order. On Pivotroom you can book experienced experts and find verified logistics, clearing and service partners.",
    sections: [
      {
        heading: "1. Licence and bank",
        items: [
          "Check that your trade licence covers importing your product category.",
          "Talk to your bank about the import permit, letter of credit or other payment method, and timing.",
        ],
      },
      {
        heading: "2. Logistics",
        items: [
          "Most imports come through the Djibouti corridor by road or by the Addis–Djibouti railway.",
          "Choose a freight forwarder and clearing agent who handle your product type and can explain duties and timelines.",
        ],
      },
      {
        heading: "3. Avoid common delays",
        items: [
          "Correct documents (invoice, packing list, certificates of origin and standards) before shipping.",
          "Ask about standards and product registration requirements for your goods in advance.",
        ],
      },
    ],
    pivotroom: [
      "Find verified freight forwarders, clearing agents and warehouse partners by describing what you import.",
      "Book a senior expert who has imported in your sector for a one-to-one session.",
    ],
    faq: [
      {
        q: "Is this legal or customs advice?",
        a: "No. It is general guidance; confirm requirements with your bank, the customs authority or a licensed clearing agent.",
      },
    ],
  },
];

type City = {
  slug: string;
  name: string;
  region: string;
  facts: string[];
  sectors: string;
};

const CITIES: City[] = [
  {
    slug: "addis-ababa",
    name: "Addis Ababa",
    region: "the capital",
    facts: [
      "Ethiopia's capital and largest city, where most companies, banks and government offices have their head offices.",
      "Home to the African Union headquarters and Bole International Airport, the hub of Ethiopian Airlines.",
    ],
    sectors: "services, manufacturing, construction, trade, finance and technology",
  },
  {
    slug: "adama",
    name: "Adama",
    region: "Oromia",
    facts: [
      "About 100 km south-east of Addis Ababa, on the main road and railway corridor to Djibouti.",
      "A major commercial and transport hub for Oromia and the route to the east.",
    ],
    sectors: "distribution and logistics, manufacturing, agriculture and trade",
  },
  {
    slug: "hawassa",
    name: "Hawassa",
    region: "Sidama",
    facts: [
      "Capital of the Sidama region, on Lake Hawassa in southern Ethiopia.",
      "Home to the Hawassa Industrial Park, focused on textiles and apparel.",
    ],
    sectors: "textiles and apparel, agriculture and coffee, tourism and services",
  },
  {
    slug: "dire-dawa",
    name: "Dire Dawa",
    region: "a chartered city in the east",
    facts: [
      "On the Addis–Djibouti railway and a long-standing trade hub for eastern Ethiopia.",
      "Close to the Somali region and the routes to Djibouti and Somaliland.",
    ],
    sectors: "trade, logistics, manufacturing and services",
  },
  {
    slug: "bahir-dar",
    name: "Bahir Dar",
    region: "Amhara",
    facts: [
      "Capital of the Amhara region, on Lake Tana near the source of the Blue Nile.",
      "A regional centre for agriculture, education and tourism.",
    ],
    sectors: "agriculture and agro-processing, tourism, construction and services",
  },
];

export const CITY_GUIDES: Guide[] = CITIES.map((city) => ({
  slug: `business-partners-${city.slug}`,
  group: "city",
  question: `How do I find business partners, distributors or suppliers in ${city.name}?`,
  title: `Finding business partners in ${city.name}, Ethiopia`,
  description: `How companies find distributors, suppliers, buyers and service providers in ${city.name} (${city.region}), and how Pivotroom matches you with verified companies there.`,
  answer: `Decide exactly what you need in ${city.name} (a distributor, supplier, buyer or service provider) and what they must have, then shortlist registered local companies, check their licence and TIN, and start with a small trial. On Pivotroom you describe the need with “${city.name}” as the location and get verified companies that serve it, with new matches every Monday.`,
  sections: [
    { heading: `About ${city.name}`, items: [...city.facts, `Common sectors: ${city.sectors}.`] },
    {
      heading: "How to find the right partner",
      items: [
        `Write a short brief: what you need, in ${city.name} only or the wider region, volumes and start date.`,
        "Ask existing customers, suppliers and the local chamber of commerce who they work with.",
        "Check trade licence and TIN, ask for references, and start with a trial.",
      ],
    },
  ],
  pivotroom: [
    `Search in plain words, e.g. “distributors for building materials in ${city.name}”; results show verified companies with the reason each fits.`,
    "Save it as an interest; new matching companies arrive every Monday at 8:00.",
    "Reach out inside the app; contact details are shared only when both sides agree.",
  ],
  faq: [{ q: "Are the companies verified?", a: VERIFIED }],
}));
