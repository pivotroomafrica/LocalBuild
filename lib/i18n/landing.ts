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
  teaser: { title: string; experts: string; fields: string; companies: string; note: string };
  pricing: {
    title: string;
    lead: string;
    perYear: string;
    choose: string;
    popular: string;
    plans: { name: string; price: string; features: string[] }[];
    free: string;
  };
  forExperts: { title: string; text: string; cta: string };
  faq: { title: string; items: { q: string; a: string }[] };
  langLabel: string;
};

const en: LandingCopy = {
  nav: { signIn: "Sign in", start: "Get started", waitlist: "Join the waitlist" },
  hero: {
    kicker: "For companies in Ethiopia and across Africa",
    title: "Tell us what your business needs. We find the experts and companies.",
    lead: "Describe your goal in plain words. Pivotroom asks a few quick questions, then shows senior experts you can book and companies that fit — partners, buyers, suppliers and more.",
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
  teaser: {
    title: "Who you'll find",
    experts: "vetted experts",
    fields: "fields",
    companies: "verified companies",
    note: "Profiles open after you sign in.",
  },
  pricing: {
    title: "Plans for companies",
    lead: "One yearly plan for your whole team. Expert sessions are paid per booking.",
    perYear: "per year",
    choose: "Choose",
    popular: "Most popular",
    plans: [
      { name: "Starter", price: "15,000 ETB", features: ["2,000 AI credits a year", "3 team seats", "Quick and Standard matching", "200 SMS alerts a month"] },
      { name: "Growth", price: "60,000 ETB", features: ["5,000 AI credits a year", "10 team seats", "Deep matching included", "600 SMS alerts a month"] },
      { name: "Scale", price: "120,000 ETB", features: ["10,000 AI credits a year", "25 team seats", "Deep matching included", "1,500 SMS alerts a month"] },
    ],
    free: "A free company profile lets others find you. Running your own matches needs a plan.",
  },
  forExperts: {
    title: "Are you an expert?",
    text: "Share what you know with companies that need it, and get paid for your time. It takes about 3 minutes, mostly tapping.",
    cta: "Become an expert",
  },
  faq: {
    title: "Questions",
    items: [
      { q: "What is an AI credit?", a: "1 credit is 1 birr of real AI use. A typical match uses about 1 credit; you see the cost before and after each one." },
      { q: "Can my whole team use it?", a: "Yes. Invite colleagues by email or phone. Everyone shares your company's requests, saved experts and sessions." },
      { q: "How are companies checked?", a: "Companies are verified with their business licence or TIN before they appear in anyone's results." },
      { q: "How do I pay?", a: "By Chapa or bank transfer, once a year." },
    ],
  },
  langLabel: "Language",
};

const am: LandingCopy = {
  nav: { signIn: "ይግቡ", start: "ይጀምሩ", waitlist: "የመጠባበቂያ ዝርዝሩን ይቀላቀሉ" },
  hero: {
    kicker: "በኢትዮጵያና በመላው አፍሪካ ላሉ ድርጅቶች",
    title: "ድርጅትዎ የሚፈልገውን ይንገሩን። ባለሙያዎችንና ድርጅቶችን እናገኝልዎታለን።",
    lead: "ግብዎን በቀላል ቃላት ይግለጹ። ፒቮትሩም ጥቂት ፈጣን ጥያቄዎችን ከጠየቀ በኋላ ሊያስይዟቸው የሚችሉ ከፍተኛ ባለሙያዎችንና የሚስማሙ ድርጅቶችን — አጋሮች፣ ገዢዎች፣ አቅራቢዎችና ሌሎችንም — ያሳይዎታል።",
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
  teaser: {
    title: "የሚያገኟቸው",
    experts: "የተረጋገጡ ባለሙያዎች",
    fields: "ዘርፎች",
    companies: "የተረጋገጡ ድርጅቶች",
    note: "መገለጫዎች ከገቡ በኋላ ይከፈታሉ።",
  },
  pricing: {
    title: "ለድርጅቶች የሚሆኑ ዕቅዶች",
    lead: "ለመላው ቡድንዎ አንድ ዓመታዊ ዕቅድ። የባለሙያ ክፍለ ጊዜዎች በእያንዳንዱ ቀጠሮ ይከፈላሉ።",
    perYear: "በዓመት",
    choose: "ይምረጡ",
    popular: "በብዛት የሚመረጥ",
    plans: [
      { name: "ጀማሪ", price: "15,000 ብር", features: ["በዓመት 2,000 የAI ክሬዲቶች", "3 የቡድን መቀመጫዎች", "ፈጣንና መደበኛ ማዛመድ", "በወር 200 የSMS ማሳወቂያዎች"] },
      { name: "እድገት", price: "60,000 ብር", features: ["በዓመት 5,000 የAI ክሬዲቶች", "10 የቡድን መቀመጫዎች", "ጥልቅ ማዛመድ ተካትቷል", "በወር 600 የSMS ማሳወቂያዎች"] },
      { name: "ልኬት", price: "120,000 ብር", features: ["በዓመት 10,000 የAI ክሬዲቶች", "25 የቡድን መቀመጫዎች", "ጥልቅ ማዛመድ ተካትቷል", "በወር 1,500 የSMS ማሳወቂያዎች"] },
    ],
    free: "ነፃ የድርጅት መገለጫ ሌሎች እንዲያገኙዎት ያስችላል። የራስዎን ማዛመድ ለማካሄድ ዕቅድ ያስፈልጋል።",
  },
  forExperts: {
    title: "ባለሙያ ነዎት?",
    text: "የሚያውቁትን ለሚፈልጉት ድርጅቶች ያካፍሉ፣ ለጊዜዎም ይከፈልዎታል። 3 ደቂቃ ያህል ይወስዳል፣ በአብዛኛው መንካት ብቻ።",
    cta: "ባለሙያ ይሁኑ",
  },
  faq: {
    title: "ጥያቄዎች",
    items: [
      { q: "የAI ክሬዲት ምንድን ነው?", a: "1 ክሬዲት የ1 ብር ትክክለኛ የAI አጠቃቀም ነው። አንድ ማዛመድ በአብዛኛው 1 ክሬዲት ያህል ይወስዳል፤ ወጪውን ከእያንዳንዱ በፊትና በኋላ ያያሉ።" },
      { q: "መላው ቡድኔ ሊጠቀምበት ይችላል?", a: "አዎ። የሥራ ባልደረቦችዎን በኢሜል ወይም በስልክ ይጋብዙ። ሁሉም የድርጅትዎን ጥያቄዎች፣ የተቀመጡ ባለሙያዎችንና ክፍለ ጊዜዎችን ይጋራሉ።" },
      { q: "ድርጅቶች እንዴት ይረጋገጣሉ?", a: "ድርጅቶች በማንም ውጤት ውስጥ ከመታየታቸው በፊት በንግድ ፈቃዳቸው ወይም በTIN ይረጋገጣሉ።" },
      { q: "እንዴት እከፍላለሁ?", a: "በቻፓ ወይም በባንክ ማስተላለፍ፣ በዓመት አንድ ጊዜ።" },
    ],
  },
  langLabel: "ቋንቋ",
};

export const LANDING: Record<Lang, LandingCopy> = { en, am };
export const isLang = (value: unknown): value is Lang => value === "en" || value === "am";
