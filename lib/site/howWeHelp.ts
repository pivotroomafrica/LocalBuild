/**
 * "How we help" pages. Every statement here reflects how Pivotroom works
 * today (booking rules in types/booking.ts and the booking functions,
 * payments, the Help page); keep them in step when those change.
 */
export type HowPage = {
  slug: string;
  title: string;
  lead: string;
  image: string;
  /** Short facts shown as tiles under the intro. */
  facts: { value: string; label: string }[];
  points: { icon: string; title: string; body: string }[];
  steps: { title: string; body: string }[];
  faqs: { q: string; a: string }[];
  cta: { label: string; href: string };
};

export const HOW_PAGES: HowPage[] = [
  {
    slug: "ai-search",
    title: "AI search for companies and experts",
    lead: "Describe what your business needs in plain words. Pivotroom finds verified companies that fit and senior experts you can book, and says why each one fits.",
    image: "/images/how-2.svg",
    facts: [
      { value: "EN · አማ", label: "write in English or Amharic" },
      { value: "≤3", label: "quick questions, only if they matter" },
      { value: "Why", label: "a reason with every match" },
    ],
    points: [
      { icon: "edit_note", title: "In your own words", body: "“We need distributors for bottled juice in Adama.” No forms and no keywords to guess." },
      { icon: "quiz", title: "Only the questions that matter", body: "Pivotroom asks a few quick questions, with tap-to-answer choices, only where the answer changes who you should meet." },
      { icon: "domain", title: "Verified companies that fit", body: "Partners, distributors, suppliers, buyers and service providers from Pivotroom's verified network, each with the reason it fits." },
      { icon: "auto_awesome", title: "Deep mode", body: "On Growth and Scale plans, AI reviews the best matches in more depth and explains each pick." },
    ],
    steps: [
      { title: "Write the need", body: "A goal, a problem or the kind of partner you are looking for." },
      { title: "Answer a question or two", body: "Tap an answer; skip anything that doesn't matter." },
      { title: "See who fits", body: "Companies to reach out to and experts to book, side by side." },
      { title: "Keep it going", body: "Save the need as an interest and get new matches every Monday." },
    ],
    faqs: [
      { q: "Do the companies see what I searched for?", a: "No. Matched companies never see your search. They only hear from you if you decide to reach out." },
      { q: "Who in my company can see my searches?", a: "Your searches are yours. Colleagues don't see them." },
      { q: "What if nothing fits?", a: "On a paid plan you can ask our team to look outside the app; we bring suitable companies in once they join and are verified." },
    ],
    cta: { label: "Create your company workspace", href: "/auth/signup?next=/app/onboarding" },
  },
  {
    slug: "weekly-opportunities",
    title: "Weekly opportunities",
    lead: "Tell Pivotroom once what your company is looking for. It keeps looking in its verified network and brings new matches every Monday morning.",
    image: "/images/how-1.svg",
    facts: [
      { value: "Mon 8:00", label: "new matches, Addis Ababa time" },
      { value: "2 · 8 · 16", label: "new interests a month by plan" },
      { value: "0", label: "AI allowance used by weekly matching" },
    ],
    points: [
      { icon: "bookmark_add", title: "Save a need as an interest", body: "Pivotroom turns it into a short brief you check and approve." },
      { icon: "event_repeat", title: "Every Monday at 8:00", body: "New matches for each interest, with the reason they fit. Only strong matches, never filler." },
      { icon: "visibility_lock", title: "You choose who sees it", body: "Only you, you and your company admins (the default), or the whole company." },
      { icon: "view_kanban", title: "Track every match", body: "Saved → Contacted → Interested → Meeting → Won, so discovery turns into real relationships." },
    ],
    steps: [
      { title: "Write what you're looking for", body: "Distributors, suppliers, buyers, sponsors, financing partners and more." },
      { title: "Approve the brief", body: "Check the summary and choose who can see it." },
      { title: "Open Monday's matches", body: "Each with why it fits and a suggested next step." },
      { title: "Reach out and track", body: "Contact the companies you like and move them through your pipeline." },
    ],
    faqs: [
      { q: "Which plans include weekly opportunities?", a: "All paid plans: Starter (2 new interests a month), Growth (8) and Scale (16). The free trial includes one interest." },
      { q: "What if there are no good matches this week?", a: "You'll see that honestly. We never force a match, and we keep looking." },
      { q: "Do weekly matches use our AI allowance?", a: "No. Weekly opportunities never use your plan's AI allowance." },
    ],
    cta: { label: "See plans", href: "/#pricing" },
  },
  {
    slug: "reaching-out",
    title: "Reaching out to companies",
    lead: "Contact matched companies inside Pivotroom. They accept or decline, and contact details are shared only when each side chooses to.",
    image: "/images/how-4.svg",
    facts: [
      { value: "Consent", label: "before any contact details" },
      { value: "AI", label: "drafts a tailored first message" },
      { value: "1 place", label: "messages, files and meetings" },
    ],
    points: [
      { icon: "draft", title: "A first message that fits", body: "Pivotroom drafts a short, tailored message from your need and their profile. You edit and send it." },
      { icon: "how_to_reg", title: "They choose to accept", body: "The other company accepts or declines. No cold calls and no exposed phone numbers." },
      { icon: "forum", title: "Talk in one place", body: "Messages, shared contact details when both agree, and meeting times in the same conversation." },
      { icon: "event", title: "Agree a meeting", body: "Propose a time inside the conversation, online or in person." },
    ],
    steps: [
      { title: "Pick a match", body: "From AI search or your Monday opportunities." },
      { title: "Send a tailored message", body: "Start from the AI draft and make it yours." },
      { title: "Wait for their answer", body: "You're told when they accept or decline." },
      { title: "Meet and move forward", body: "Share contact details, agree a meeting, and track the result." },
    ],
    faqs: [
      { q: "Can anyone message our company?", a: "Only companies on Pivotroom, through a request you can accept or decline. Your contact details stay private until you share them." },
      { q: "Is there a limit?", a: "Yes, to keep requests meaningful: a company can start up to 10 new conversations a day." },
    ],
    cta: { label: "Create your company workspace", href: "/auth/signup?next=/app/onboarding" },
  },
  {
    slug: "verified-companies",
    title: "A verified company network",
    lead: "Every company that appears in Pivotroom results has been checked. No scraped lists, no fake profiles.",
    image: "/images/how-3.svg",
    facts: [
      { value: "TIN", label: "or business licence checked" },
      { value: "60%+", label: "profile complete to appear" },
      { value: "No", label: "scraped or bought lists" },
    ],
    points: [
      { icon: "verified", title: "Checked before they appear", body: "Companies are verified with their business licence or TIN by our team." },
      { icon: "fact_check", title: "Complete profiles only", body: "A company needs a complete enough profile (what it offers, needs and where it works) to be matched." },
      { icon: "storefront", title: "Be found too", body: "Your verified profile lets other companies find you for what you offer, even on the free plan." },
      { icon: "shield_lock", title: "Your data stays yours", body: "Licence documents are seen only by our verification team, and contact details only by companies you choose." },
    ],
    steps: [
      { title: "Create a workspace", body: "Free to start, with no payment details." },
      { title: "Complete your profile", body: "What you offer, what you need, and where you work." },
      { title: "Get verified", body: "Upload your licence or enter your TIN; our team checks it." },
      { title: "Start matching", body: "Appear in others' results and find the companies you need." },
    ],
    faqs: [
      { q: "Who checks the companies?", a: "Pivotroom's own team reviews each company by hand before it can appear in anyone's results." },
      { q: "Can a free company be found?", a: "Yes. Free company profiles can appear in other companies' results (from month 7 after launch, up to 3 times a month)." },
    ],
    cta: { label: "Create your company workspace", href: "/auth/signup?next=/app/onboarding" },
  },
  {
    slug: "expert-calls",
    title: "Expert calls",
    lead: "A one-to-one video call on Google Meet with someone who has already done what you're about to do.",
    image: "/images/how-1.svg",
    facts: [
      { value: "15–90", label: "minutes, you choose" },
      { value: "1:1", label: "just you and the expert" },
      { value: "24h", label: "to reschedule yourself" },
    ],
    points: [
      { icon: "schedule", title: "The length that fits", body: "Choose 15, 30, 45, 60 or 90 minutes, from the lengths each expert offers." },
      { icon: "videocam", title: "Google Meet, ready to go", body: "Your Meet link and a calendar invite arrive by email and stay on the booking in your account." },
      { icon: "edit_note", title: "An expert who has prepared", body: "When you book, you write what you want to discuss, so the expert comes ready for your question." },
      { icon: "public", title: "On your own clock", body: "Open times are shown in your time zone, wherever you are booking from." },
    ],
    steps: [
      { title: "Find your expert", body: "Search by what you're working on and open a profile to see their experience, prices and open times." },
      { title: "Pick a length and a time", body: "Times run from 24 hours to 12 months ahead, as the expert has opened them." },
      { title: "Pay to confirm", body: "Pay with Chapa (telebirr, CBE Birr or card) or by bank transfer. The booking is confirmed once payment is verified." },
      { title: "Join the call", body: "Open the Meet link at the start time. Afterwards you can leave a review." },
    ],
    faqs: [
      { q: "Where is my Google Meet link?", a: "In your confirmation email and on the booking in your account." },
      { q: "Can a colleague join my call?", a: "Calls are booked one to one. If you'd like someone to join, say so in what you write for the expert and ask whether they agree." },
      { q: "Can I record the call?", a: "Only if the expert agrees at the start of the session." },
    ],
    cta: { label: "Find an expert for a call", href: "/experts" },
  },
  {
    slug: "in-person-meetings",
    title: "In-person meetings",
    lead: "Some conversations go better across a table. Many experts also meet clients face to face.",
    image: "/images/how-4.svg",
    facts: [
      { value: "15–90", label: "minutes, you choose" },
      { value: "Same", label: "prices and booking as calls" },
      { value: "Full", label: "refund if the expert doesn't come" },
    ],
    points: [
      { icon: "person_pin_circle", title: "Experts who meet in person", body: "Filter the directory by format to see experts who offer in-person sessions." },
      { icon: "storefront", title: "A suitable place", body: "Sessions take place in a public or business location agreed for the booking." },
      { icon: "event_available", title: "Booked like any session", body: "Pick the in-person option, a length and a time, and pay to confirm. The same rules apply." },
      { icon: "support_agent", title: "We're here if something feels off", body: "If anything about the location makes you uncomfortable, tell us before the session." },
    ],
    steps: [
      { title: "Choose an expert who meets in person", body: "Use the format filter, then open their profile." },
      { title: "Book the in-person option", body: "Pick a length and a time, and tell the expert what you want to discuss." },
      { title: "Pay to confirm", body: "With Chapa or by bank transfer. You'll get a confirmation email." },
      { title: "Meet and talk it through", body: "Afterwards you can leave a review on the expert's profile." },
    ],
    faqs: [
      { q: "Where do in-person sessions take place?", a: "In a public or business location agreed for the booking." },
      { q: "What if the expert is late or doesn't show up?", a: "Wait ten minutes, then write to us. You get a full refund or a free rebooking, your choice." },
      { q: "Can I change the time?", a: "Yes. Open the booking in your account and choose Reschedule, up to 24 hours before the start time." },
    ],
    cta: { label: "Find an expert to meet", href: "/experts" },
  },
  {
    slug: "finding-the-right-expert",
    title: "Finding the right expert",
    lead: "Every expert on Pivotroom has been reviewed by our team. Here's how to find the one who has solved your problem.",
    image: "/images/how-2.svg",
    facts: [
      { value: "Vetted", label: "every expert is reviewed" },
      { value: "Up front", label: "prices on every card" },
      { value: "Real", label: "reviews from completed sessions" },
    ],
    points: [
      { icon: "search", title: "Search by your problem", body: "Describe what you're working on, such as exporting, a bank loan or hiring, and see who has done it." },
      { icon: "tune", title: "Filter what matters", body: "Narrow by topic, by online or in person, and by price." },
      { icon: "badge", title: "Profiles that show the work", body: "See each expert's experience, the problems they help with, their session lengths, prices and open times." },
      { icon: "reviews", title: "Reviews you can trust", body: "Only clients whose session took place can review. Experts who earn it get a Top expert badge." },
    ],
    steps: [
      { title: "Start with your question", body: "Search for the problem, not the job title." },
      { title: "Compare a few profiles", body: "Look at what they've done, who they help and what clients say." },
      { title: "Check the fit", body: "Look at their languages, whether they meet online or in person, and their open times." },
      { title: "Book the time you need", body: "Short calls suit a quick question; longer ones suit a plan or a review." },
    ],
    faqs: [
      { q: "How are experts checked?", a: "Experts apply with their background and the problems they've solved. Our team reviews every application before a profile goes live." },
      { q: "What does the Top expert badge mean?", a: "It is earned, never bought: at least 3 completed sessions, at least 2 client reviews and an average rating of 4.5 or higher." },
      { q: "Who sees my details?", a: "The expert you book sees your name, your professional background and what you write for the session. Never your phone number or email." },
    ],
    cta: { label: "Browse experts", href: "/experts" },
  },
  {
    slug: "pricing-and-payments",
    title: "Expert session prices and payments",
    lead: "For expert sessions, the price on the profile is the price you pay. Here's how paying, receipts and refunds work.",
    image: "/images/how-3.svg",
    facts: [
      { value: "15%", label: "VAT included in every price" },
      { value: "No", label: "extra fees" },
      { value: "24h", label: "to cancel for a refund" },
    ],
    points: [
      { icon: "sell", title: "Experts set their price", body: "Each expert sets their rate. Prices are shown with 15% VAT already included." },
      { icon: "account_balance_wallet", title: "Pay your way", body: "Pay through Chapa with telebirr, CBE Birr or a bank card, or by bank transfer, which our team verifies." },
      { icon: "receipt_long", title: "Receipts on request", body: "After paying, ask for a receipt from your session page. We email you when it's ready to download." },
      { icon: "currency_exchange", title: "Fair refunds", body: "Cancel at least 24 hours ahead for a refund. If the expert cancels or doesn't attend, you get a full refund or a free rebooking." },
    ],
    steps: [
      { title: "See the full price", body: "Each session length shows its price, VAT included." },
      { title: "Choose how to pay", body: "Chapa confirms straight away once verified; bank transfers are checked by our team." },
      { title: "Get your confirmation", body: "Your booking is confirmed once the payment is verified." },
      { title: "Ask for a receipt", body: "From the session page, whenever you need one." },
    ],
    faqs: [
      { q: "Are there any extra fees?", a: "No. The price you see already includes 15% VAT. There is nothing else to pay." },
      { q: "What about very large payments?", a: "Payments above ETB 300,000 are made by bank transfer and checked by our team before the booking is confirmed." },
      { q: "How do refunds work?", a: "Refunds go back to the payment method you used, and we email you when yours has been sent." },
    ],
    cta: { label: "Find an expert", href: "/experts" },
  },
];

export function getHowPage(slug: string) {
  return HOW_PAGES.find((page) => page.slug === slug) ?? null;
}
