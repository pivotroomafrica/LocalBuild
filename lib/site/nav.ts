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
  { slug: "expert-calls", label: "Expert calls" },
  { slug: "in-person-meetings", label: "In-person meetings" },
  { slug: "finding-the-right-expert", label: "Finding the right expert" },
  { slug: "pricing-and-payments", label: "Pricing and payments" },
] as const;

export function siteNav({ isApprovedExpert }: { isApprovedExpert: boolean }): NavSection[] {
  return [
    {
      key: "how",
      label: "How we help",
      href: "/how-we-help",
      links: HOW_WE_HELP_PAGES.map((page) => ({ href: `/how-we-help/${page.slug}`, label: page.label })),
      cards: [
        { href: "/how-we-help/expert-calls", label: "Expert calls", image: "/images/how-1.svg" },
        { href: "/how-we-help/in-person-meetings", label: "In-person meetings", image: "/images/how-4.svg" },
      ],
    },
    {
      key: "companies",
      label: "For companies",
      href: "/#how",
      links: [
        { href: "/#how", label: "How it works" },
        { href: "/#opportunities", label: "Weekly opportunities" },
        { href: "/#pricing", label: "Plans and prices" },
        { href: "/experts", label: "Find an expert (after sign-in)" },
      ],
      cards: [
        { href: "/#opportunities", label: "Monday matches", image: "/images/how-2.svg" },
        { href: "/#pricing", label: "Plans for your team", image: "/images/how-1.svg" },
      ],
    },
    {
      key: "experts",
      label: "For experts",
      href: "/become-an-expert",
      links: [
        isApprovedExpert
          ? { href: "/expert/dashboard", label: "Expert dashboard" }
          : { href: "/become-an-expert", label: "Become an expert" },
        { href: "/become-an-expert#terms", label: "How it works for experts" },
        { href: "/expert-terms", label: "Expert terms" },
      ],
      cards: [{ href: "/become-an-expert", label: "Apply to be an expert", image: "/images/how-4.svg" }],
    },
    {
      key: "about",
      label: "About us",
      href: "/about",
      links: [
        { href: "/about", label: "About Pivotroom" },
        { href: "/help", label: "Help and FAQ" },
        { href: "/contact", label: "Contact us" },
      ],
      cards: [
        { href: "/help", label: "Help and FAQ", image: "/images/how-1.svg" },
        { href: "/contact", label: "Contact us", image: "/images/about-map.svg" },
      ],
    },
  ];
}
