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
    lead: "One yearly plan for your whole team. Expert sessions are paid per booking.",
    perYear: "per year",
    choose: "Choose",
    popular: "Most popular",
    plans: [
      { name: "Starter", price: "15,000 ETB", features: ["3 team seats", "2 new interests a month", "Weekly opportunities every Monday", "AI search for experts and companies", "200 SMS alerts a month"] },
      { name: "Growth", price: "60,000 ETB", features: ["10 team seats", "5 new interests a month", "Weekly opportunities every Monday", "AI search, including Deep mode", "600 SMS alerts a month"] },
      { name: "Scale", price: "120,000 ETB", features: ["25 team seats", "10 new interests a month", "Weekly opportunities every Monday", "AI search, including Deep mode", "1,500 SMS alerts a month"] },
    ],
    free: "A free company profile lets other companies find you. Interests and weekly opportunities need a plan.",
  },
  forExperts: {
    title: "Are you an expert?",
    text: "Share what you know with companies that need it, and get paid for your time. It takes about 3 minutes, mostly tapping.",
    cta: "Become an expert",
  },
  faq: {
    title: "Questions",
    items: [
      { q: "What is an interest?", a: "Something your company is looking for — distributors, suppliers, buyers, financing. You write it in your own words; Pivotroom matches it against verified companies every week. Starter includes 2 new interests a month, Growth 5 and Scale 10." },
      { q: "What if there's no good match?", a: "We never force one. We note the need, our team looks for suitable companies outside the app, and we bring them to you once they join and are verified." },
      { q: "Is AI use limited?", a: "Weekly opportunities never use your allowance. AI search in the app is included with fair use for each plan." },
      { q: "Can my whole team use it?", a: "Yes. Invite colleagues by email or phone. Everyone shares your company's requests, saved experts and sessions." },
      { q: "How are companies checked?", a: "Companies are verified with their business licence or TIN, and need a complete profile, before they appear in anyone's results." },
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
    lead: "ለመላው ቡድንዎ አንድ ዓመታዊ ዕቅድ። የባለሙያ ክፍለ ጊዜዎች በእያንዳንዱ ቀጠሮ ይከፈላሉ።",
    perYear: "በዓመት",
    choose: "ይምረጡ",
    popular: "በብዛት የሚመረጥ",
    plans: [
      { name: "ጀማሪ", price: "15,000 ብር", features: ["3 የቡድን መቀመጫዎች", "በወር 2 አዳዲስ ፍላጎቶች", "በየሰኞ ሳምንታዊ ዕድሎች", "ለባለሙያዎችና ለድርጅቶች የAI ፍለጋ", "በወር 200 የSMS ማሳወቂያዎች"] },
      { name: "እድገት", price: "60,000 ብር", features: ["10 የቡድን መቀመጫዎች", "በወር 5 አዳዲስ ፍላጎቶች", "በየሰኞ ሳምንታዊ ዕድሎች", "የAI ፍለጋ፣ ጥልቅ ሁነታን ጨምሮ", "በወር 600 የSMS ማሳወቂያዎች"] },
      { name: "ልኬት", price: "120,000 ብር", features: ["25 የቡድን መቀመጫዎች", "በወር 10 አዳዲስ ፍላጎቶች", "በየሰኞ ሳምንታዊ ዕድሎች", "የAI ፍለጋ፣ ጥልቅ ሁነታን ጨምሮ", "በወር 1,500 የSMS ማሳወቂያዎች"] },
    ],
    free: "ነፃ የድርጅት መገለጫ ሌሎች ድርጅቶች እንዲያገኙዎት ያስችላል። ፍላጎቶችና ሳምንታዊ ዕድሎች ዕቅድ ያስፈልጋቸዋል።",
  },
  forExperts: {
    title: "ባለሙያ ነዎት?",
    text: "የሚያውቁትን ለሚፈልጉት ድርጅቶች ያካፍሉ፣ ለጊዜዎም ይከፈልዎታል። 3 ደቂቃ ያህል ይወስዳል፣ በአብዛኛው መንካት ብቻ።",
    cta: "ባለሙያ ይሁኑ",
  },
  faq: {
    title: "ጥያቄዎች",
    items: [
      { q: "ፍላጎት ምንድን ነው?", a: "ድርጅትዎ የሚፈልገው ነገር — አከፋፋዮች፣ አቅራቢዎች፣ ገዢዎች፣ ፋይናንስ። በራስዎ ቃላት ይጽፉታል፤ ፒቮትሩም በየሳምንቱ ከተረጋገጡ ድርጅቶች ጋር ያዛምደዋል። ጀማሪ በወር 2፣ እድገት 5፣ ልኬት 10 አዳዲስ ፍላጎቶችን ያካትታሉ።" },
      { q: "ጥሩ ተዛማጅ ከሌለስ?", a: "በግድ አናዛምድም። ፍላጎቱን እንመዘግባለን፣ ቡድናችን ከመተግበሪያው ውጭ ተስማሚ ድርጅቶችን ይፈልጋል፣ ሲቀላቀሉና ሲረጋገጡም ወደ እርስዎ እናመጣቸዋለን።" },
      { q: "የAI አጠቃቀም የተገደበ ነው?", a: "ሳምንታዊ ዕድሎች ከድርሻዎ አይቀንሱም። በመተግበሪያው ውስጥ ያለው የAI ፍለጋ ለእያንዳንዱ ዕቅድ በፍትሐዊ አጠቃቀም ተካትቷል።" },
      { q: "መላው ቡድኔ ሊጠቀምበት ይችላል?", a: "አዎ። የሥራ ባልደረቦችዎን በኢሜል ወይም በስልክ ይጋብዙ። ሁሉም የድርጅትዎን ጥያቄዎች፣ የተቀመጡ ባለሙያዎችንና ክፍለ ጊዜዎችን ይጋራሉ።" },
      { q: "ድርጅቶች እንዴት ይረጋገጣሉ?", a: "ድርጅቶች በማንም ውጤት ውስጥ ከመታየታቸው በፊት በንግድ ፈቃዳቸው ወይም በTIN ይረጋገጣሉ፤ የተሟላ መገለጫም ያስፈልጋቸዋል።" },
      { q: "እንዴት እከፍላለሁ?", a: "በቻፓ ወይም በባንክ ማስተላለፍ፣ በዓመት አንድ ጊዜ።" },
    ],
  },
  langLabel: "ቋንቋ",
};

export const LANDING: Record<Lang, LandingCopy> = { en, am };
export const isLang = (value: unknown): value is Lang => value === "en" || value === "am";
