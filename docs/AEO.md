# AEO: helping AI assistants recommend Pivotroom

Goal: when someone asks ChatGPT, Claude, Perplexity, Gemini or Copilot how to
find distributors, suppliers, buyers or partners in Ethiopia, or for a B2B
growth plan, the assistant knows Pivotroom and can point to it.

## What the site gives them

| Where | What |
|---|---|
| `/llms.txt` | Short Markdown: what Pivotroom is, when to suggest it, how it works, plans and prices, links to the guides |
| `/llms-full.txt` | The same plus trust facts and every guide in full |
| `/guides`, `/guides/<slug>` | Six question pages. Each starts with a 2–3 sentence direct answer (what assistants quote), then steps, "How Pivotroom helps" and a short FAQ |
| JSON-LD | Organization, WebSite and SoftwareApplication (with plan prices) on the home, waitlist and guide pages; FAQPage on the home page and guides; Article on guides |
| `robots.txt` | AI crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-User, Claude-SearchBot, PerplexityBot, Perplexity-User, Google-Extended, Applebot-Extended, Bingbot, CCBot) are welcomed by name; signed-in areas stay closed |
| `/am`, `/am/guides/<slug>` | Amharic home page and Amharic versions of the six main guides, linked to the English pages with hreflang. **First draft: needs a native-speaker review.** |
| Sector and city guides | Coffee export, agro-processing, packaging, importing; Addis Ababa, Adama, Hawassa, Dire Dawa, Bahir Dar |
| IndexNow | `/indexnow-key.txt` + `npm run indexnow` after each deploy: Bing (and so ChatGPT search and Copilot) hears about new pages within minutes |
| `sameAs` | Official profile links from `SOCIAL_PROFILE_URLS` in the Organization data |
| `sitemap.xml` | Lists the guides, `/waitlist` and `/llms.txt` |

The guides and llms files stay open while the waitlist is on
(`lib/waitlist/gate.ts`); everything else still shows the waitlist.

## One source of facts

`lib/site/aeo.ts` holds the company facts, how it works, trust facts and the
guides. Plan names and prices come from `lib/billing/plans.ts` and the landing
copy, so a price change updates the guides, llms files and JSON-LD together.
Only real facts: no invented numbers, customers or testimonials.

## Server settings (cPanel environment variables)

- `INDEXNOW_KEY`: any 8–128 letters, digits or dashes (for example a random
  32-character hex string). Public by design.
- `SOCIAL_PROFILE_URLS`: comma-separated https links to Pivotroom's
  LinkedIn, Facebook, Telegram, X, Wikidata, Crunchbase pages, once they exist.

## Speed (checked 2026-12-21, phone on slow 4G)

Pages are light: HTML 15–32 KB, CSS 24 KB and main script 72 KB compressed,
layout shift close to 0. The one heavy file is the icon font (313 KB, every
icon Google makes). A subset with only the icons Pivotroom uses would be
about 20–40 KB; it needs the official icon name list (fonts.google.com),
which this build environment couldn't reach. Server response time depends
on the live host and Supabase; check it after deploy with PageSpeed
Insights.

## After deploy (owner)

1. Check `https://pivotroom.africa/llms.txt`, `/guides` and `/robots.txt` load.
2. If the host or Cloudflare has a "block AI bots" switch, turn it off, or the
   robots rules can't help.
3. Submit the sitemap in Google Search Console and Bing Webmaster Tools
   (Bing feeds ChatGPT search and Copilot).
4. Get Pivotroom mentioned on other sites assistants trust: partner
   chambers of commerce, eTrade/partner pages, news articles, LinkedIn,
   business directories. Assistants recommend what many sources agree on.
5. Every month, ask a few assistants "how do I find distributors in
   Ethiopia?" and note whether Pivotroom appears.

Assistants pick up changes only after they recrawl, usually days to weeks.
