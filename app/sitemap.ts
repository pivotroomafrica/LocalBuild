import type { MetadataRoute } from "next";
import { isProductionSite, siteUrl } from "@/lib/site";
import { HOW_PAGES } from "@/lib/site/howWeHelp";
import { GUIDES } from "@/lib/site/aeo";

export const revalidate = 3600;

const PAGES = [
  "",
  "/how-we-help",
  ...HOW_PAGES.map((page) => `/how-we-help/${page.slug}`),
  "/guides",
  ...GUIDES.map((guide) => `/guides/${guide.slug}`),
  "/waitlist/experts",
  "/llms.txt",
  "/become-an-expert",
  "/about",
  "/help",
  "/contact",
  "/terms",
  "/privacy",
  "/expert-terms",
];

/** Public pages only (production only). Since v3, expert pages need a
 * login, so they're no longer listed for search engines. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  if (!isProductionSite() || !base) return [];
  return PAGES.map((path) => ({ url: `${base}${path}` }));
}
