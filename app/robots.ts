import type { MetadataRoute } from "next";
import { isProductionSite, siteUrl } from "@/lib/site";

const PRIVATE = ["/admin", "/app/", "/manager", "/preview", "/expert/", "/dashboard", "/booking", "/book/", "/auth", "/api", "/dev"];

/**
 * Search and AI assistants we welcome by name (AEO), so a host-level
 * "block AI bots" default can't silently hide Pivotroom from them. They get
 * the same rules as everyone: public pages yes, signed-in areas no.
 */
const AI_AGENTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "CCBot",
];

/** Production is indexable except signed-in areas; staging and local
 * copies are hidden from search engines entirely. */
export default function robots(): MetadataRoute.Robots {
  if (!isProductionSite()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_AGENTS, allow: ["/", "/llms.txt", "/llms-full.txt", "/guides/"], disallow: PRIVATE },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
