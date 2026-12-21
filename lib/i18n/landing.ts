/**
 * Landing page copy (Pivotroom v3), English and Amharic.
 * The Amharic text is a first draft and MUST be reviewed by a native
 * speaker before launch (owner decision, 2026-12-19).
 */
export type Lang = "en" | "am";
export const LANG_COOKIE = "pr-lang";

export type LandingCopy = {
  nav: { signIn: string; start: string; waitlist: string };
  hero: { kicker: string; title: string; lead: string; ctaStart: string; ctaWaitlist: string; ctaExperts: string };
  preview: { request: string; q1: string; q1a: string; q2: string; q2a: string; experts: string; companies: string };
  how: { title: string; steps: { title: string; text: string }[] };
  weekly: {
    title: string;
    lead: string;
    points: { icon: string; title: string; text: string }[];
    demo: { when: string; interest: string; count: string; reason: string; noMatch: string };
  };
  teaser: { title: string; experts: string; fields: string; companies: string; note: string };
  pricing: {
    title: string;
    lead: string;
    perYear: string;
    choose: string;
    popular: string;
    plans: { name: string; price: string; features: string[] }[];
    /** The free card shown before the paid plans. */
    freePlan: { name: string; price: string; per: string; tagline: string; features: string[]; cta: string };
    /** Note under the cards. */
    free: string;
    /** One line per plan: who it is for. */
    taglines: string[];
    /** One line per plan: the yearly price divided by 12. */
    monthly: string[];
    /** One line per plan: the 6-month price (half the yearly price + 10%). */
    sixMonth: string[];
  };
  /** Short promises under the hero buttons (icons are fixed in the page). */
  trust: string[];
  features: { title: string; lead: string; soon: string; items: { icon: string; title: string; text: string; soon?: boolean }[] };
  pipeline: {
    title: string;
    lead: string;
    stages: string[];
    card: { tag: string; interest: string; whyLabel: string; why: string; nextLabel: string; next: string; actions: string[] };
    points: { title: string; text: string }[];
  };
  teams: { title: string; lead: string; items: { icon: string; title: string; example: string }[] };
  safety: { title: string; lead: string; items: { icon: string; title: string; text: string }[] };
  compare: {
    title: string;
    lead: string;
    cols: string[];
    legend: { yes: string; part: string; no: string };
    /** Marks per column: y = yes, p = partly, n = no. */
    rows: { label: string; marks: ("y" | "p" | "n")[] }[];
  };
  /** Full plan table. Values: "y" = included, "n" = not included, anything else is shown as text. */
  planTable: {
    title: string;
    free: string;
    soon: string;
    note: string;
    groups: { title: string; rows: { label: string; values: string[]; soon?: boolean }[] }[];
  };
  /** Companies can also book experts for a need (not the "become an expert" block). */
  bookExperts: { title: string; lead: string; items: { icon: string; title: string; text: string }[]; cta: string };
  forExperts: { title: string; text: string; cta: string };
  faq: { title: string; items: { q: string; a: string }[] };
  finalCta: { title: string; text: string };
  langLabel: string;
};

const en: LandingCopy = {
  nav: { signIn: "Sign in", start: "Get started", waitlist: "Join the waitlist" },
  hero: {
    kicker: "For companies in Ethiopia and across Africa",
    title: "Tell us what your business needs. We find the experts and companies.",
    lead: "Describe your goal in plain words. Pivotroom asks a few quick questions, then shows senior experts you can book and verified companies that fit — partners, buyers, suppliers and more. Save it as an interest and new matches arrive every Monday.",
    ctaStart: "Create your company workspace",
    ctaWaitlist: "Join the waitlist",
    ctaExperts: "I'm an expert",
  },
  preview: {
    request: "We want to start exporting coffee to the Gulf.",
    q1: "Which country first?",
    q1a: "UAE",
    q2: "What do you need first?",
    q2a: "Find buyers",
    experts: "Senior experts you can book",
    companies: "Companies that fit",
  },
  how: {
    title: "How it works",
    steps: [
      { title: "Describe what you need", text: "A goal, a problem or a partner you're looking for — in your own words." },
      { title: "Answer a few quick questions", text: "Tap an answer. Pivotroom only asks what changes who you should meet." },
      { title: "Meet the right people", text: "Book a senior expert, or reach out to matched companies inside the app." },
    ],
  },
  weekly: {
    title: "Tell us once. Get opportunities every Monday.",
    lead: "Save what your company is looking for as an interest. Pivotroom keeps looking in its verified company network and brings you new matches every week.",
    points: [
      { icon: "edit_note", title: "In your own words", text: "\"We need distributors in Oromia for our new juice.\" Pivotroom turns it into a short brief you check and approve." },
      { icon: "event_repeat", title: "Every Monday at 8:00", text: "New matches for each interest, with the reason they fit. Only strong matches — never filler." },
      { icon: "verified", title: "Verified companies only", text: "Every company is checked with its licence or TIN. No scraped lists, no contact details shown without consent." },
      { icon: "person_search", title: "No match? We look for you", text: "We note the need and our team searches outside the app, then brings the companies we find to you." },
    ],
    demo: {
      when: "Monday, 8:00",
      interest: "Distributors in Oromia",
      count: "3 new opportunities",
      reason: "Example",
      noMatch: "Track each one: Saved → Contacted → Meeting → Won",
    },
  },
  teaser: {
    title: "Who you'll find",
    experts: "vetted experts",
    fields: "fields",
    companies: "verified companies",
    note: "Profiles open after you sign in.",
  },
  pricing: {
    title: "Plans for companies",
    lead: "One plan for your whole team, paid for 12 months or 6 months. All prices include 15% VAT. Expert sessions are paid per booking.",
    perYear: "per year, incl. VAT",
    choose: "Choose",
    popular: "Most popular",
    plans: [
      { name: "Starter", price: "15,000 ETB", features: ["3 team seats", "2 new interests a month", "Weekly opportunities every Monday", "AI search for experts and companies", "200 SMS alerts a month"] },
      { name: "Growth", price: "60,000 ETB", features: ["15 team seats", "8 new interests a month", "Weekly opportunities every Monday", "AI search, including Deep mode", "600 SMS alerts a month"] },
      { name: "Scale", price: "120,000 ETB", features: ["40 team seats", "16 new interests a month", "Weekly opportunities every Monday", "AI search, including Deep mode", "1,500 SMS alerts a month"] },
    ],
    freePlan: {
      name: "Free",
      price: "0 ETB",
      per: "no payment details",
      tagline: "Try Pivotroom and let other companies find you",
      features: [
        "1 seat",
        "Free trial: 1 interest, up to 3 matching companies straight away",
        "Up to 3 more next Monday (14 days from the first match)",
        "Company profile other companies can find (from month 7 after launch: up to 3 times a month)",
        "Search and book experts (paid per session)",
      ],
      cta: "Start free",
    },
    free: "Choose a plan during the free trial or within 7 days after: 13 months for the price of 12, or 2 extra weeks on a 6-month plan.",
    taglines: ["For small teams starting to look for partners", "For growing companies with several teams", "For large companies sourcing across many teams"],
    monthly: ["About 1,250 ETB a month", "About 5,000 ETB a month", "About 10,000 ETB a month"],
    sixMonth: ["Or 8,250 ETB for 6 months", "Or 33,000 ETB for 6 months", "Or 66,000 ETB for 6 months"],
  },
  bookExperts: {
    title: "Need advice? Book an expert for it.",
    lead: "Some needs are best answered by a person who has done it. Alongside partner companies, Pivotroom connects you with vetted Ethiopian founders, executives and professionals — for exporting, financing, hiring, entering a new region and more.",
    items: [
      { icon: "person_search", title: "Describe it, we suggest them", text: "Write what you need help with. AI search suggests the experts whose experience fits, and says why." },
      { icon: "verified_user", title: "Vetted, senior people", text: "Founders, executives and professionals, reviewed by our team before they appear." },
      { icon: "schedule", title: "15 to 90 minutes, your way", text: "Online on Google Meet or in person, at a time that suits you." },
      { icon: "payments", title: "Pay per session", text: "The price is shown up front and includes 15% VAT. No company plan needed to book." },
    ],
    cta: "Find an expert",
  },
  forExperts: {
    title: "Are you an expert?",
    text: "Share what you know with companies that need it, and get paid for your time. It takes about 3 minutes, mostly tapping.",
    cta: "Become an expert",
  },
  faq: {
    title: "Questions",
    items: [
      { q: "What is an interest?", a: "Something your company is looking for — distributors, suppliers, buyers, financing. You write it in your own words; Pivotroom matches it against verified companies every week. Starter includes 2 new interests a month, Growth 8 and Scale 16." },
      { q: "Is there a free trial?", a: "Yes. Write one interest and get up to 3 verified companies that fit straight away, plus up to 3 more the next Monday. After that we show you how many more we found. Choose a plan during the 14-day trial or within 7 days after and get 13 months for the price of 12 (or 2 extra weeks on a 6-month plan). No payment details needed to start." },
      { q: "What if there's no good match?", a: "We never force one. On a paid plan, we note the need, our team looks for suitable companies outside the app, and we bring them to you once they join and are verified." },
      { q: "Who can see our interests?", a: "You choose for each one: only you, you and your company admins (the default), or the whole company." },
      { q: "Do matched companies know we were looking?", a: "No. They never see your interest text. They only hear from you if you decide to reach out." },
      { q: "Is AI use limited?", a: "Weekly opportunities never use your allowance. AI search in the app is included with fair use for each plan." },
      { q: "Can my whole team use it?", a: "Yes. Invite colleagues by email or phone. Everyone shares your company's requests, saved experts and sessions." },
      { q: "How are companies checked?", a: "Companies are verified with their business licence or TIN, and need a complete profile, before they appear in anyone's results." },
      { q: "How do I pay?", a: "With Chapa (telebirr, CBE Birr or a bank card), for 12 or 6 months at a time. Paying for 12 months costs about 9% less. All prices include 15% VAT, and you get a VAT receipt. Plans don't renew automatically." },
    ],
  },
  trust: ["Verified companies only", "Contact only with consent", "English and Amharic"],
  features: {
    title: "Everything your team needs to find new business",
    lead: "One workspace to find partners, buyers, suppliers and experts — and turn them into real relationships.",
    soon: "Coming soon",
    items: [
      { icon: "edit_note", title: "Interests in plain words", text: "Write what you're looking for the way you'd tell a colleague. Pivotroom turns it into a clear brief you approve." },
      { icon: "event_repeat", title: "Weekly opportunities", text: "Every Monday at 8:00: new verified companies that fit each interest, with the reason they fit." },
      { icon: "view_kanban", title: "Opportunity pipeline", text: "Move each match from Saved to Contacted, Meeting and Won. Add notes so the whole team stays in sync." },
      { icon: "person_search", title: "Senior experts on demand", text: "Search vetted experts by field and book a paid session whenever you need advice." },
      { icon: "groups", title: "Team workspace", text: "Invite colleagues by email or phone, with owner, admin and member roles." },
      { icon: "lock", title: "Private by default", text: "Choose who sees each interest: only you, you and your admins, or the whole company." },
      { icon: "forum", title: "AI requests", text: "Ask in a chat. Pivotroom asks up to three quick questions, then returns experts and companies.", soon: true },
      { icon: "send", title: "Consent-based outreach", text: "AI drafts a tailored first message. Contact details are shared only when the other side accepts.", soon: true },
      { icon: "bolt", title: "Instant alerts", text: "On Growth and Scale, hear the same day when a strongly matching company joins.", soon: true },
    ],
  },
  pipeline: {
    title: "From match to deal — tracked",
    lead: "A recommendation is only the start. Every opportunity sits in a simple pipeline, so you can see which ones turned into real business.",
    stages: ["New", "Saved", "Reviewing", "Contacted", "Interested", "Meeting", "Negotiation", "Won"],
    card: {
      tag: "Example",
      interest: "For: Distributors in Oromia",
      whyLabel: "Why it fits",
      why: "Distributes chilled drinks in Adama and Shashemene and lists new food brands as a need.",
      nextLabel: "Suggested next step",
      next: "Reach out to their Partnerships team",
      actions: ["Save", "Reach out", "Not relevant"],
    },
    points: [
      { title: "Notes for the team", text: "Keep calls, prices and next steps on the opportunity, visible to whoever can see the interest." },
      { title: "Honest results", text: "Up to five matches per interest each week, and only above our quality bar. Some weeks that means none." },
      { title: "Never the same match twice", text: "A company shown for an interest isn't repeated in later weeks." },
    ],
  },
  teams: {
    title: "Built for the teams that grow your business",
    lead: "Each team writes its own interests. They might look like this:",
    items: [
      { icon: "storefront", title: "Sales and distribution", example: "“Distributors with their own trucks in Amhara and Tigray.”" },
      { icon: "inventory_2", title: "Procurement", example: "“Local suppliers of food-grade packaging, 50,000 units a month.”" },
      { icon: "handshake", title: "Partnerships and sponsorship", example: "“A bank to sponsor our youth business award.”" },
      { icon: "account_balance", title: "Finance", example: "“Banks or investors that finance agro-processing equipment.”" },
      { icon: "local_shipping", title: "Export and import", example: "“Freight forwarders for exporting coffee to the Gulf.”" },
      { icon: "engineering", title: "Operations and services", example: "“An IT company to maintain our branch network.”" },
    ],
  },
  safety: {
    title: "Trust, built in",
    lead: "Business relationships need trust. These rules apply to every company on Pivotroom.",
    items: [
      { icon: "verified", title: "Every company verified", text: "Checked with a business licence or TIN, with a complete profile, before it appears in any results." },
      { icon: "visibility_off", title: "Your interests stay private", text: "Companies you're matched with never see your interest text or who was looking." },
      { icon: "handshake", title: "Contact only with consent", text: "No phone numbers or emails up front. Details are shared only when both sides agree." },
      { icon: "block", title: "No scraped lists", text: "Only companies that joined Pivotroom themselves. No bought or copied databases." },
    ],
  },
  compare: {
    title: "Why companies choose Pivotroom",
    lead: "How Pivotroom compares with the usual ways of finding business partners.",
    cols: ["Pivotroom", "Business directories", "Cold calls and social media"],
    legend: { yes: "Yes", part: "Partly", no: "No" },
    rows: [
      { label: "Only verified companies", marks: ["y", "p", "n"] },
      { label: "Tell it once, keep getting matches", marks: ["y", "n", "n"] },
      { label: "A reason given for every match", marks: ["y", "n", "n"] },
      { label: "Contact only with consent", marks: ["y", "n", "n"] },
      { label: "Built for Ethiopia, in Amharic", marks: ["y", "p", "p"] },
      { label: "Senior experts in the same place", marks: ["y", "n", "p"] },
      { label: "Track every lead to a deal", marks: ["y", "n", "n"] },
    ],
  },
  planTable: {
    title: "Compare plans",
    free: "Free profile",
    soon: "Coming soon",
    note: "Expert sessions are paid per booking on every plan.",
    groups: [
      {
        title: "Team",
        rows: [
          { label: "Team seats", values: ["1", "3", "15", "40"] },
          { label: "Invite colleagues, roles", values: ["n", "y", "y", "y"] },
        ],
      },
      {
        title: "Opportunities",
        rows: [
          { label: "New interests a month", values: ["n", "2", "8", "16"] },
          { label: "Weekly opportunities every Monday", values: ["n", "y", "y", "y"] },
          { label: "We search outside the app when there's no match", values: ["n", "y", "y", "y"] },
          { label: "Opportunity pipeline and notes", values: ["n", "y", "y", "y"] },
          { label: "Opportunity history", values: ["n", "12 months", "Unlimited", "Unlimited"] },
          { label: "Instant alerts", values: ["n", "n", "y", "y"], soon: true },
          { label: "Company opportunities overview", values: ["n", "n", "Basic", "Full"], soon: true },
        ],
      },
      {
        title: "Experts and AI",
        rows: [
          { label: "Search and book experts", values: ["y", "y", "y", "y"] },
          { label: "AI search (fair use)", values: ["n", "y", "y", "y"] },
          { label: "Deep mode", values: ["n", "n", "y", "y"] },
        ],
      },
      {
        title: "Visibility and alerts",
        rows: [
          { label: "Found by other companies", values: ["Limited", "y", "y", "y"] },
          { label: "SMS alerts a month", values: ["n", "200", "600", "1,500"] },
        ],
      },
      {
        title: "Billing",
        rows: [
          { label: "Price per year (incl. VAT)", values: ["Free", "15,000 ETB", "60,000 ETB", "120,000 ETB"] },
          { label: "Price for 6 months (incl. VAT)", values: ["Free", "8,250 ETB", "33,000 ETB", "66,000 ETB"] },
          { label: "Payment", values: ["n", "Chapa", "Chapa", "Chapa"] },
        ],
      },
    ],
  },
  finalCta: {
    title: "Start finding the right partners",
    text: "Set up your company workspace and start with a free trial — your first matches can arrive the same day.",
  },
  langLabel: "Language",
};

const am: LandingCopy = {
  nav: { signIn: "ይግቡ", start: "ይጀምሩ", waitlist: "የመጠባበቂያ ዝርዝሩን ይቀላቀሉ" },
  hero: {
    kicker: "በኢትዮጵያና በመላው አፍሪካ ላሉ ድርጅቶች",
    title: "ድርጅትዎ የሚፈልገውን ይንገሩን። ባለሙያዎችንና ድርጅቶችን እናገኝልዎታለን።",
    lead: "ግብዎን በቀላል ቃላት ይግለጹ። ፒቮትሩም ጥቂት ፈጣን ጥያቄዎችን ከጠየቀ በኋላ ሊያስይዟቸው የሚችሉ ከፍተኛ ባለሙያዎችንና የሚስማሙ የተረጋገጡ ድርጅቶችን — አጋሮች፣ ገዢዎች፣ አቅራቢዎችና ሌሎችንም — ያሳይዎታል። እንደ ፍላጎት ያስቀምጡት፤ አዳዲስ ተዛማጆች በየሰኞ ይደርሱዎታል።",
    ctaStart: "የድርጅትዎን የሥራ ቦታ ይፍጠሩ",
    ctaWaitlist: "የመጠባበቂያ ዝርዝሩን ይቀላቀሉ",
    ctaExperts: "እኔ ባለሙያ ነኝ",
  },
  preview: {
    request: "ቡና ወደ ገልፍ አገሮች መላክ መጀመር እንፈልጋለን።",
    q1: "መጀመሪያ የትኛው አገር?",
    q1a: "ዩ.ኤ.ኢ",
    q2: "መጀመሪያ ምን ያስፈልግዎታል?",
    q2a: "ገዢዎችን ማግኘት",
    experts: "ሊያስይዟቸው የሚችሉ ከፍተኛ ባለሙያዎች",
    companies: "የሚስማሙ ድርጅቶች",
  },
  how: {
    title: "እንዴት ይሠራል",
    steps: [
      { title: "የሚፈልጉትን ይግለጹ", text: "ግብ፣ ችግር ወይም የሚፈልጉትን አጋር — በራስዎ ቃላት።" },
      { title: "ጥቂት ፈጣን ጥያቄዎችን ይመልሱ", text: "መልስ ይንኩ። ፒቮትሩም የሚጠይቀው ማንን ማግኘት እንዳለብዎ የሚቀይረውን ብቻ ነው።" },
      { title: "ትክክለኛዎቹን ሰዎች ያግኙ", text: "ከፍተኛ ባለሙያ ያስይዙ፣ ወይም ከተዛመዱ ድርጅቶች ጋር በመተግበሪያው ውስጥ ይገናኙ።" },
    ],
  },
  weekly: {
    title: "አንድ ጊዜ ይንገሩን። በየሰኞ ዕድሎችን ያግኙ።",
    lead: "ድርጅትዎ የሚፈልገውን እንደ ፍላጎት ያስቀምጡ። ፒቮትሩም በተረጋገጡ ድርጅቶች መረብ ውስጥ መፈለጉን ይቀጥላል፤ በየሳምንቱም አዳዲስ ተዛማጆችን ያመጣልዎታል።",
    points: [
      { icon: "edit_note", title: "በራስዎ ቃላት", text: "«ለአዲሱ ጭማቂያችን በኦሮሚያ አከፋፋዮች እንፈልጋለን።» ፒቮትሩም እርስዎ የሚያረጋግጡትና የሚያጸድቁት አጭር መግለጫ ያዘጋጃል።" },
      { icon: "event_repeat", title: "በየሰኞ ከጠዋቱ 2:00", text: "ለእያንዳንዱ ፍላጎት አዳዲስ ተዛማጆች፣ ለምን እንደሚስማሙ ከማብራሪያ ጋር። ጠንካራ ተዛማጆች ብቻ።" },
      { icon: "verified", title: "የተረጋገጡ ድርጅቶች ብቻ", text: "እያንዳንዱ ድርጅት በንግድ ፈቃዱ ወይም በTIN ይረጋገጣል። ያለፈቃድ የመገኛ መረጃ አይታይም።" },
      { icon: "person_search", title: "ተዛማጅ ከሌለ እኛ እንፈልግልዎታለን", text: "ፍላጎቱን እንመዘግባለን፤ ቡድናችን ከመተግበሪያው ውጭ ይፈልጋል፣ ያገኘናቸውንም ድርጅቶች ወደ እርስዎ እናመጣለን።" },
    ],
    demo: {
      when: "ሰኞ፣ ከጠዋቱ 2:00",
      interest: "በኦሮሚያ አከፋፋዮች",
      count: "3 አዳዲስ ዕድሎች",
      reason: "ምሳሌ",
      noMatch: "እያንዳንዱን ይከታተሉ፦ ተቀምጧል → ተገናኝተናል → ስብሰባ → ተሳክቷል",
    },
  },
  teaser: {
    title: "የሚያገኟቸው",
    experts: "የተረጋገጡ ባለሙያዎች",
    fields: "ዘርፎች",
    companies: "የተረጋገጡ ድርጅቶች",
    note: "መገለጫዎች ከገቡ በኋላ ይከፈታሉ።",
  },
  pricing: {
    title: "ለድርጅቶች የሚሆኑ ዕቅዶች",
    lead: "ለመላው ቡድንዎ አንድ ዕቅድ፣ ለ12 ወይም ለ6 ወራት የሚከፈል። ሁሉም ዋጋዎች 15% ቫትን ያካትታሉ። የባለሙያ ክፍለ ጊዜዎች በእያንዳንዱ ቀጠሮ ይከፈላሉ።",
    perYear: "በዓመት፣ ቫትን ጨምሮ",
    choose: "ይምረጡ",
    popular: "በብዛት የሚመረጥ",
    plans: [
      { name: "ጀማሪ", price: "15,000 ብር", features: ["3 የቡድን መቀመጫዎች", "በወር 2 አዳዲስ ፍላጎቶች", "በየሰኞ ሳምንታዊ ዕድሎች", "ለባለሙያዎችና ለድርጅቶች የAI ፍለጋ", "በወር 200 የSMS ማሳወቂያዎች"] },
      { name: "እድገት", price: "60,000 ብር", features: ["15 የቡድን መቀመጫዎች", "በወር 8 አዳዲስ ፍላጎቶች", "በየሰኞ ሳምንታዊ ዕድሎች", "የAI ፍለጋ፣ ጥልቅ ሁነታን ጨምሮ", "በወር 600 የSMS ማሳወቂያዎች"] },
      { name: "ልኬት", price: "120,000 ብር", features: ["40 የቡድን መቀመጫዎች", "በወር 16 አዳዲስ ፍላጎቶች", "በየሰኞ ሳምንታዊ ዕድሎች", "የAI ፍለጋ፣ ጥልቅ ሁነታን ጨምሮ", "በወር 1,500 የSMS ማሳወቂያዎች"] },
    ],
    freePlan: {
      name: "ነፃ",
      price: "0 ብር",
      per: "የክፍያ መረጃ አያስፈልግም",
      tagline: "Pivotroomን ይሞክሩ፣ ሌሎች ድርጅቶችም ያግኙዎት",
      features: [
        "1 መቀመጫ",
        "ነፃ ሙከራ፦ 1 ፍላጎት፣ ወዲያውኑ እስከ 3 የሚስማሙ ድርጅቶች",
        "በሚቀጥለው ሰኞ እስከ 3 ተጨማሪ (ከመጀመሪያው ተዛማጅ 14 ቀናት)",
        "ሌሎች ድርጅቶች የሚያገኙት የድርጅት መገለጫ (ከተጀመረ ከ7ኛው ወር ጀምሮ፦ በወር እስከ 3 ጊዜ)",
        "ባለሙያዎችን ይፈልጉ፣ ቀጠሮ ይያዙ (በክፍለ ጊዜ ይከፈላል)",
      ],
      cta: "በነፃ ይጀምሩ",
    },
    free: "በነፃ ሙከራው ወቅት ወይም ካለቀ በኋላ በ7 ቀናት ውስጥ ዕቅድ ከመረጡ 13 ወራትን በ12 ወራት ዋጋ ያገኛሉ፤ ለ6 ወራት ዕቅድ ደግሞ 2 ተጨማሪ ሳምንታት።",
    taglines: ["አጋሮችን መፈለግ ለሚጀምሩ ትናንሽ ቡድኖች", "ብዙ ቡድኖች ላሏቸው እያደጉ ላሉ ድርጅቶች", "በብዙ ቡድኖች ለሚፈልጉ ትላልቅ ድርጅቶች"],
    monthly: ["በወር 1,250 ብር ገደማ", "በወር 5,000 ብር ገደማ", "በወር 10,000 ብር ገደማ"],
    sixMonth: ["ወይም ለ6 ወራት 8,250 ብር", "ወይም ለ6 ወራት 33,000 ብር", "ወይም ለ6 ወራት 66,000 ብር"],
  },
  bookExperts: {
    title: "ምክር ያስፈልግዎታል? ለዚያው ባለሙያ ይያዙ።",
    lead: "አንዳንድ ፍላጎቶች በተሻለ የሚመለሱት ከዚህ በፊት ባደረገው ሰው ነው። Pivotroom ከአጋር ኩባንያዎች በተጨማሪ ከተመረጡ የኢትዮጵያ መሥራቾች፣ ሥራ አስፈጻሚዎችና ባለሙያዎች ጋር ያገናኝዎታል — ለኤክስፖርት፣ ለፋይናንስ፣ ለቅጥር፣ ወደ አዲስ ክልል ለመግባት እና ለሌሎችም።",
    items: [
      { icon: "person_search", title: "ይግለጹት፣ እኛ እንጠቁማለን", text: "እገዛ የሚፈልጉበትን ይጻፉ። AI ፍለጋ ልምዳቸው የሚስማማ ባለሙያዎችን ከምክንያቱ ጋር ይጠቁማል።" },
      { icon: "verified_user", title: "የተመረጡ ከፍተኛ ባለሙያዎች", text: "ከመታየታቸው በፊት በቡድናችን የተገመገሙ መሥራቾች፣ ሥራ አስፈጻሚዎችና ባለሙያዎች።" },
      { icon: "schedule", title: "ከ15 እስከ 90 ደቂቃ፣ እንደ ምርጫዎ", text: "በGoogle Meet በኦንላይን ወይም በአካል፣ በሚመችዎ ሰዓት።" },
      { icon: "payments", title: "በእያንዳንዱ ቀጠሮ ይክፈሉ", text: "ዋጋው አስቀድሞ ይታያል፣ 15% ቫትንም ያካትታል። ለመያዝ የኩባንያ ዕቅድ አያስፈልግም።" },
    ],
    cta: "ባለሙያ ያግኙ",
  },
  forExperts: {
    title: "ባለሙያ ነዎት?",
    text: "የሚያውቁትን ለሚፈልጉት ድርጅቶች ያካፍሉ፣ ለጊዜዎም ይከፈልዎታል። 3 ደቂቃ ያህል ይወስዳል፣ በአብዛኛው መንካት ብቻ።",
    cta: "ባለሙያ ይሁኑ",
  },
  faq: {
    title: "ጥያቄዎች",
    items: [
      { q: "ፍላጎት ምንድን ነው?", a: "ድርጅትዎ የሚፈልገው ነገር — አከፋፋዮች፣ አቅራቢዎች፣ ገዢዎች፣ ፋይናንስ። በራስዎ ቃላት ይጽፉታል፤ ፒቮትሩም በየሳምንቱ ከተረጋገጡ ድርጅቶች ጋር ያዛምደዋል። ጀማሪ በወር 2፣ እድገት 8፣ ልኬት 16 አዳዲስ ፍላጎቶችን ያካትታሉ።" },
      { q: "ነፃ ሙከራ አለ?", a: "አዎ። አንድ ፍላጎት ይጻፉ፤ ወዲያውኑ የሚስማሙ እስከ 3 የተረጋገጡ ድርጅቶችን፣ በሚቀጥለው ሰኞ ደግሞ እስከ 3 ተጨማሪ ያገኛሉ። ከዚያ በኋላ ስንት ተጨማሪ እንዳገኘን እናሳይዎታለን። በ14 ቀኑ ሙከራ ውስጥ ወይም ካለቀ በኋላ በ7 ቀናት ውስጥ ዕቅድ ከመረጡ 13 ወራትን በ12 ወራት ዋጋ ያገኛሉ (ለ6 ወራት ዕቅድ ደግሞ 2 ተጨማሪ ሳምንታት)። ለመጀመር የክፍያ መረጃ አያስፈልግም።" },
      { q: "ጥሩ ተዛማጅ ከሌለስ?", a: "በግድ አናዛምድም። በክፍያ ዕቅድ ላይ ከሆኑ ፍላጎቱን እንመዘግባለን፣ ቡድናችን ከመተግበሪያው ውጭ ተስማሚ ድርጅቶችን ይፈልጋል፣ ሲቀላቀሉና ሲረጋገጡም ወደ እርስዎ እናመጣቸዋለን።" },
      { q: "ፍላጎቶቻችንን ማን ማየት ይችላል?", a: "ለእያንዳንዱ እርስዎ ይመርጣሉ፦ እርስዎ ብቻ፣ እርስዎና የድርጅትዎ አስተዳዳሪዎች (ነባሪ)፣ ወይም መላው ድርጅት።" },
      { q: "የተዛመዱን ድርጅቶች እንደፈለግናቸው ያውቃሉ?", a: "አይ። የፍላጎትዎን ጽሑፍ በፍጹም አያዩም። ከእርስዎ የሚሰሙት እርስዎ ለማግኘት ከወሰኑ ብቻ ነው።" },
      { q: "የAI አጠቃቀም የተገደበ ነው?", a: "ሳምንታዊ ዕድሎች ከድርሻዎ አይቀንሱም። በመተግበሪያው ውስጥ ያለው የAI ፍለጋ ለእያንዳንዱ ዕቅድ በፍትሐዊ አጠቃቀም ተካትቷል።" },
      { q: "መላው ቡድኔ ሊጠቀምበት ይችላል?", a: "አዎ። የሥራ ባልደረቦችዎን በኢሜል ወይም በስልክ ይጋብዙ። ሁሉም የድርጅትዎን ጥያቄዎች፣ የተቀመጡ ባለሙያዎችንና ክፍለ ጊዜዎችን ይጋራሉ።" },
      { q: "ድርጅቶች እንዴት ይረጋገጣሉ?", a: "ድርጅቶች በማንም ውጤት ውስጥ ከመታየታቸው በፊት በንግድ ፈቃዳቸው ወይም በTIN ይረጋገጣሉ፤ የተሟላ መገለጫም ያስፈልጋቸዋል።" },
      { q: "እንዴት እከፍላለሁ?", a: "በቻፓ (ቴሌብር፣ ሲቢኢ ብር ወይም የባንክ ካርድ)፣ ለ12 ወይም ለ6 ወራት። ለ12 ወራት መክፈል 9% ገደማ ያነሰ ያስከፍላል። ሁሉም ዋጋዎች 15% ቫትን ያካትታሉ፤ የቫት ደረሰኝም ያገኛሉ። ዕቅዶች በራሳቸው አይታደሱም።" },
    ],
  },
  trust: ["የተረጋገጡ ድርጅቶች ብቻ", "ግንኙነት በፈቃድ ብቻ", "በእንግሊዝኛና በአማርኛ"],
  features: {
    title: "ቡድንዎ አዲስ ንግድ ለማግኘት የሚያስፈልገው ሁሉ",
    lead: "አጋሮችን፣ ገዢዎችን፣ አቅራቢዎችንና ባለሙያዎችን ለማግኘት — ወደ እውነተኛ ግንኙነትም ለመቀየር — አንድ የሥራ ቦታ።",
    soon: "በቅርቡ",
    items: [
      { icon: "edit_note", title: "ፍላጎቶች በቀላል ቃላት", text: "ለሥራ ባልደረባዎ እንደሚነግሩት የሚፈልጉትን ይጻፉ። ፒቮትሩም እርስዎ የሚያጸድቁት ግልጽ መግለጫ ያደርገዋል።" },
      { icon: "event_repeat", title: "ሳምንታዊ ዕድሎች", text: "በየሰኞ ከጠዋቱ 2:00፦ ለእያንዳንዱ ፍላጎት የሚስማሙ አዳዲስ የተረጋገጡ ድርጅቶች፣ ከምክንያቱ ጋር።" },
      { icon: "view_kanban", title: "የዕድሎች መከታተያ", text: "እያንዳንዱን ተዛማጅ ከ«ተቀምጧል» ወደ «ተገናኝተናል»፣ «ስብሰባ» እና «ተሳክቷል» ያንቀሳቅሱ። ቡድኑ እንዲከታተል ማስታወሻ ይጨምሩ።" },
      { icon: "person_search", title: "ከፍተኛ ባለሙያዎች በፈለጉ ጊዜ", text: "የተረጋገጡ ባለሙያዎችን በዘርፍ ይፈልጉ፤ ምክር ሲያስፈልግዎ የሚከፈልበት ክፍለ ጊዜ ያስይዙ።" },
      { icon: "groups", title: "የቡድን የሥራ ቦታ", text: "ባልደረቦችዎን በኢሜል ወይም በስልክ ይጋብዙ፤ የባለቤት፣ የአስተዳዳሪና የአባል ሚናዎች አሉ።" },
      { icon: "lock", title: "በነባሪ የግል", text: "እያንዳንዱን ፍላጎት ማን እንደሚያየው ይምረጡ፦ እርስዎ ብቻ፣ እርስዎና አስተዳዳሪዎች፣ ወይም መላው ድርጅት።" },
      { icon: "forum", title: "የAI ጥያቄዎች", text: "በውይይት ይጠይቁ። ፒቮትሩም እስከ ሦስት ፈጣን ጥያቄዎች ጠይቆ ባለሙያዎችንና ድርጅቶችን ያመጣል።", soon: true },
      { icon: "send", title: "በፈቃድ ላይ የተመሠረተ ግንኙነት", text: "AI ለእያንዳንዱ ድርጅት የተዘጋጀ የመጀመሪያ መልዕክት ያረቅቃል። የመገኛ መረጃ የሚጋራው ሌላኛው ወገን ሲቀበል ብቻ ነው።", soon: true },
      { icon: "bolt", title: "ፈጣን ማሳወቂያዎች", text: "በእድገትና በልኬት ዕቅዶች፣ በጣም የሚስማማ ድርጅት ሲቀላቀል በዚያው ቀን ይነገርዎታል።", soon: true },
    ],
  },
  pipeline: {
    title: "ከተዛማጅ እስከ ስምምነት — ሁሉም ይከታተላል",
    lead: "ምክረ ሐሳብ ጅማሬ ብቻ ነው። እያንዳንዱ ዕድል በቀላል መከታተያ ውስጥ ይቀመጣል፤ የትኞቹ ወደ እውነተኛ ንግድ እንደተቀየሩ ያያሉ።",
    stages: ["አዲስ", "ተቀምጧል", "በግምገማ ላይ", "ተገናኝተናል", "ፍላጎት አሳይቷል", "ስብሰባ", "ድርድር", "ተሳክቷል"],
    card: {
      tag: "ምሳሌ",
      interest: "ለ፦ በኦሮሚያ አከፋፋዮች",
      whyLabel: "ለምን ይስማማል",
      why: "በአዳማና በሻሸመኔ ቀዝቃዛ መጠጦችን ያከፋፍላል፤ አዳዲስ የምግብ ብራንዶችንም እንደሚፈልግ ገልጿል።",
      nextLabel: "የሚመከር ቀጣይ እርምጃ",
      next: "የአጋርነት ክፍላቸውን ያግኙ",
      actions: ["አስቀምጥ", "አግኝ", "አይመለከተኝም"],
    },
    points: [
      { title: "ለቡድኑ ማስታወሻዎች", text: "ጥሪዎችን፣ ዋጋዎችንና ቀጣይ እርምጃዎችን በዕድሉ ላይ ያስቀምጡ፤ ፍላጎቱን ማየት የሚችል ሁሉ ያያቸዋል።" },
      { title: "ታማኝ ውጤቶች", text: "ለእያንዳንዱ ፍላጎት በሳምንት እስከ አምስት ተዛማጆች፣ ከጥራት መለኪያችን በላይ የሆኑ ብቻ። አንዳንድ ሳምንት ምንም ላይኖር ይችላል።" },
      { title: "አንድ ተዛማጅ ሁለት ጊዜ አይመጣም", text: "ለአንድ ፍላጎት የታየ ድርጅት በሚቀጥሉት ሳምንታት አይደገምም።" },
    ],
  },
  teams: {
    title: "ንግድዎን ለሚያሳድጉ ቡድኖች የተሠራ",
    lead: "እያንዳንዱ ቡድን የራሱን ፍላጎቶች ይጽፋል። ይህን ሊመስሉ ይችላሉ፦",
    items: [
      { icon: "storefront", title: "ሽያጭና ስርጭት", example: "«በአማራና በትግራይ የራሳቸው መኪኖች ያሏቸው አከፋፋዮች።»" },
      { icon: "inventory_2", title: "ግዥ", example: "«በወር 50,000 ለምግብ የሚሆን ማሸጊያ የሚያቀርቡ የአገር ውስጥ አቅራቢዎች።»" },
      { icon: "handshake", title: "አጋርነትና ስፖንሰርሺፕ", example: "«የወጣቶች የንግድ ሽልማታችንን ስፖንሰር የሚያደርግ ባንክ።»" },
      { icon: "account_balance", title: "ፋይናንስ", example: "«የግብርና ምርት ማቀነባበሪያ መሣሪያዎችን የሚደግፉ ባንኮች ወይም ባለሀብቶች።»" },
      { icon: "local_shipping", title: "ኤክስፖርትና ኢምፖርት", example: "«ቡና ወደ ገልፍ አገሮች ለመላክ የጭነት አስተላላፊዎች።»" },
      { icon: "engineering", title: "ኦፕሬሽንና አገልግሎቶች", example: "«የቅርንጫፍ ኔትወርካችንን የሚጠግን የአይቲ ድርጅት።»" },
    ],
  },
  safety: {
    title: "እምነት ከመሠረቱ",
    lead: "የንግድ ግንኙነት እምነት ይፈልጋል። እነዚህ ሕጎች በፒቮትሩም ላይ ላለ እያንዳንዱ ድርጅት ይሠራሉ።",
    items: [
      { icon: "verified", title: "እያንዳንዱ ድርጅት የተረጋገጠ ነው", text: "በማንም ውጤት ውስጥ ከመታየቱ በፊት በንግድ ፈቃድ ወይም በTIN ይረጋገጣል፤ የተሟላ መገለጫም ያስፈልገዋል።" },
      { icon: "visibility_off", title: "ፍላጎቶችዎ የግል ናቸው", text: "የተዛመዱዎት ድርጅቶች የፍላጎትዎን ጽሑፍ ወይም ማን እንደፈለጋቸው አያዩም።" },
      { icon: "handshake", title: "ግንኙነት በፈቃድ ብቻ", text: "ስልክ ቁጥር ወይም ኢሜል አስቀድሞ አይታይም። መረጃ የሚጋራው ሁለቱም ወገኖች ሲስማሙ ብቻ ነው።" },
      { icon: "block", title: "ከሌላ ቦታ የተሰበሰቡ ዝርዝሮች የሉም", text: "ራሳቸው ፒቮትሩምን የተቀላቀሉ ድርጅቶች ብቻ። የተገዙ ወይም የተቀዱ የመረጃ ቋቶች የሉም።" },
    ],
  },
  compare: {
    title: "ድርጅቶች ፒቮትሩምን ለምን ይመርጣሉ",
    lead: "ፒቮትሩም የንግድ አጋሮችን ለማግኘት ከተለመዱት መንገዶች ጋር ሲነጻጸር።",
    cols: ["ፒቮትሩም", "የንግድ ማውጫዎች", "ቀጥታ ስልክና ማኅበራዊ ሚዲያ"],
    legend: { yes: "አዎ", part: "በከፊል", no: "የለም" },
    rows: [
      { label: "የተረጋገጡ ድርጅቶች ብቻ", marks: ["y", "p", "n"] },
      { label: "አንድ ጊዜ ይንገሩ፣ ተዛማጆች መምጣታቸውን ይቀጥላሉ", marks: ["y", "n", "n"] },
      { label: "ለእያንዳንዱ ተዛማጅ ምክንያት ይሰጣል", marks: ["y", "n", "n"] },
      { label: "ግንኙነት በፈቃድ ብቻ", marks: ["y", "n", "n"] },
      { label: "ለኢትዮጵያ የተሠራ፣ በአማርኛ", marks: ["y", "p", "p"] },
      { label: "ከፍተኛ ባለሙያዎች በዚያው ቦታ", marks: ["y", "n", "p"] },
      { label: "እያንዳንዱን ዕድል እስከ ስምምነት መከታተል", marks: ["y", "n", "n"] },
    ],
  },
  planTable: {
    title: "ዕቅዶችን ያወዳድሩ",
    free: "ነፃ መገለጫ",
    soon: "በቅርቡ",
    note: "የባለሙያ ክፍለ ጊዜዎች በሁሉም ዕቅዶች በእያንዳንዱ ቀጠሮ ይከፈላሉ።",
    groups: [
      {
        title: "ቡድን",
        rows: [
          { label: "የቡድን መቀመጫዎች", values: ["1", "3", "15", "40"] },
          { label: "ባልደረቦችን መጋበዝ፣ ሚናዎች", values: ["n", "y", "y", "y"] },
        ],
      },
      {
        title: "ዕድሎች",
        rows: [
          { label: "በወር አዳዲስ ፍላጎቶች", values: ["n", "2", "8", "16"] },
          { label: "በየሰኞ ሳምንታዊ ዕድሎች", values: ["n", "y", "y", "y"] },
          { label: "ተዛማጅ ከሌለ ከመተግበሪያው ውጭ እንፈልጋለን", values: ["n", "y", "y", "y"] },
          { label: "የዕድሎች መከታተያና ማስታወሻዎች", values: ["n", "y", "y", "y"] },
          { label: "የዕድሎች ታሪክ", values: ["n", "12 ወራት", "ያልተገደበ", "ያልተገደበ"] },
          { label: "ፈጣን ማሳወቂያዎች", values: ["n", "n", "y", "y"], soon: true },
          { label: "የድርጅቱ የዕድሎች አጠቃላይ እይታ", values: ["n", "n", "መሠረታዊ", "ሙሉ"], soon: true },
        ],
      },
      {
        title: "ባለሙያዎችና AI",
        rows: [
          { label: "ባለሙያ መፈለግና ማስያዝ", values: ["y", "y", "y", "y"] },
          { label: "የAI ፍለጋ (ፍትሐዊ አጠቃቀም)", values: ["n", "y", "y", "y"] },
          { label: "ጥልቅ ሁነታ", values: ["n", "n", "y", "y"] },
        ],
      },
      {
        title: "ታይነትና ማሳወቂያዎች",
        rows: [
          { label: "በሌሎች ድርጅቶች መገኘት", values: ["የተገደበ", "y", "y", "y"] },
          { label: "በወር የSMS ማሳወቂያዎች", values: ["n", "200", "600", "1,500"] },
        ],
      },
      {
        title: "ክፍያ",
        rows: [
          { label: "ዋጋ በዓመት (ቫትን ጨምሮ)", values: ["ነፃ", "15,000 ብር", "60,000 ብር", "120,000 ብር"] },
          { label: "ዋጋ ለ6 ወራት (ቫትን ጨምሮ)", values: ["ነፃ", "8,250 ብር", "33,000 ብር", "66,000 ብር"] },
          { label: "የክፍያ መንገድ", values: ["n", "ቻፓ", "ቻፓ", "ቻፓ"] },
        ],
      },
    ],
  },
  finalCta: {
    title: "ትክክለኛ አጋሮችን ማግኘት ይጀምሩ",
    text: "የድርጅትዎን የሥራ ቦታ ያዘጋጁና በነፃ ሙከራ ይጀምሩ — የመጀመሪያ ተዛማጆችዎ በዚያው ቀን ሊደርሱ ይችላሉ።",
  },
  langLabel: "ቋንቋ",
};

export const LANDING: Record<Lang, LandingCopy> = { en, am };
export const isLang = (value: unknown): value is Lang => value === "en" || value === "am";
