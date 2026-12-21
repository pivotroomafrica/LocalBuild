/**
 * The site's menu, shared by the desktop mega menu and the phone menu.
 * Each section has a landing page (`href`), its sub-pages (`links`) and up
 * to two picture cards shown on the right of the desktop panel.
 */
/** `soon`: shown as "Coming soon" and not clickable yet. */
export type NavLink = { href: string; label: string; soon?: boolean };
export type NavCard = { href: string; label: string; image: string };
export type NavSection = {
  key: string;
  label: string;
  href: string;
  links: NavLink[];
  cards: NavCard[];
};

export const HOW_WE_HELP_PAGES = [
  { slug: "ai-search", label: "AI search" },
  { slug: "weekly-opportunities", label: "Weekly opportunities" },
  { slug: "reaching-out", label: "Reaching out to companies" },
  { slug: "verified-companies", label: "Verified companies" },
  { slug: "expert-calls", label: "Expert calls" },
  { slug: "in-person-meetings", label: "In-person meetings" },
  { slug: "finding-the-right-expert", label: "Finding the right expert" },
  { slug: "pricing-and-payments", label: "Expert prices and payments" },
] as const;

export function siteNav({ isApprovedExpert }: { isApprovedExpert: boolean }): NavSection[] {
  return [
    {
      key: "companies",
      label: "For companies",
      href: "/#how",
      links: [
        { href: "/#how", label: "How it works" },
        { href: "/how-we-help/ai-search", label: "AI search" },
        { href: "/how-we-help/weekly-opportunities", label: "Weekly opportunities" },
        { href: "/how-we-help/reaching-out", label: "Reaching out to companies" },
        { href: "/how-we-help/verified-companies", label: "Verified companies" },
        { href: "/#pricing", label: "Plans and prices" },
      ],
      cards: [
        { href: "/how-we-help/weekly-opportunities", label: "Monday matches", image: "/images/how-2.svg" },
        { href: "/#pricing", label: "Plans for your team", image: "/images/how-1.svg" },
      ],
    },
    {
      key: "experts",
      label: "Experts",
      href: "/#experts",
      links: [
        { href: "/experts", label: "Book an expert (after sign-in)" },
        { href: "/how-we-help/expert-calls", label: "Expert calls" },
        { href: "/how-we-help/in-person-meetings", label: "In-person meetings" },
        { href: "/how-we-help/finding-the-right-expert", label: "Finding the right expert" },
        { href: "/how-we-help/pricing-and-payments", label: "Expert prices and payments" },
        isApprovedExpert
          ? { href: "/expert/dashboard", label: "Expert dashboard" }
          : { href: "/become-an-expert", label: "Become an expert" },
      ],
      cards: [
        { href: "/#experts", label: "Advice for your need", image: "/images/how-1.svg" },
        { href: "/become-an-expert", label: "Apply to be an expert", image: "/images/how-4.svg" },
      ],
    },
    {
      key: "guides",
      label: "Guides",
      href: "/guides",
      links: [
        { href: "/guides/b2b-growth-plan-ethiopia", label: "B2B growth plan" },
        { href: "/guides/find-distributors-in-ethiopia", label: "Find distributors" },
        { href: "/guides/find-suppliers-in-ethiopia", label: "Find suppliers" },
        { href: "/guides/find-export-buyers-ethiopia", label: "Find export buyers" },
        { href: "/guides", label: "All guides" },
        { href: "/am/guides", label: "መመሪያዎች በአማርኛ" },
      ],
      cards: [{ href: "/guides", label: "Practical answers", image: "/images/how-3.svg" }],
    },
    {
      key: "about",
      label: "About us",
      href: "/about",
      links: [
        { href: "/about", label: "About Pivotroom" },
        { href: "/how-we-help", label: "How we help" },
        { href: "/help", label: "Help and FAQ" },
        { href: "/contact", label: "Contact us" },
        { href: "/expert-terms", label: "Expert terms" },
      ],
      cards: [
        { href: "/help", label: "Help and FAQ", image: "/images/how-1.svg" },
        { href: "/contact", label: "Contact us", image: "/images/about-map.svg" },
      ],
    },
  ];
}
