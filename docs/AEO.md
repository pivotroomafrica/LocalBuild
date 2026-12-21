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
| `sitemap.xml` | Lists the guides, `/waitlist` and `/llms.txt` |

The guides and llms files stay open while the waitlist is on
(`lib/waitlist/gate.ts`); everything else still shows the waitlist.

## One source of facts

`lib/site/aeo.ts` holds the company facts, how it works, trust facts and the
guides. Plan names and prices come from `lib/billing/plans.ts` and the landing
copy, so a price change updates the guides, llms files and JSON-LD together.
Only real facts: no invented numbers, customers or testimonials.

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
