# Deploy checklist (step list)

Give this list to the owner whenever they ask about deploying, or when a
deploy is about to happen. Tick each step; don't skip the "before" part.

## Before you deploy

1. **Confirm which Supabase project is live** (see
   `docs/MOVING-GITHUB-AND-SUPABASE.md`). The app must point at Pivotroom's
   own project, never Menesha's.
2. **Apply the waiting database changes** (migrations 078–087) and the
   weekly-matching cron jobs, only after step 1 is confirmed.
3. **Server keys in cPanel** (Setup Node.js App → Environment variables):
   `SUPABASE_SERVICE_ROLE_KEY`, OpenAI key, Chapa key (test keys until
   launch), Resend key, SMS key. See `docs/SECURITY.md`.
4. **For SEO/AEO:** `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION`
   (the codes Search Console / Bing Webmaster show), `INDEXNOW_KEY` (any
   random 32 letters/digits), and `SOCIAL_PROFILE_URLS` once the profiles
   exist (comma-separated links).

## Build and upload

5. Build the standalone app (in this repo):
   ```
   rm -rf .next && NEXT_PUBLIC_APP_URL=https://pivotroom.africa \
     NEXT_PUBLIC_SUPABASE_URL=<live project URL> \
     NEXT_PUBLIC_SUPABASE_ANON_KEY=<live publishable key> \
     npm run build:standalone
   ```
6. Zip it: `cd .next/standalone && zip -qr pivotroom-prod.zip .next node_modules public package.json server.js`
7. cPanel → Setup Node.js App → **Stop App**.
8. File Manager → app folder → delete everything **except `tmp`**.
9. Upload the zip → **Extract**.
10. **Start App**, then open the site and press **Ctrl+Shift+R**.

## Open the site (remove the waitlist)

11. Admin → Waitlist → turn the waitlist **off**. Do it right after the new
  version is live, not before: until then the public would see the old site.
  Turning it off also lets non-admins book experts again (the database refuses
  bookings while it is on) and records the launch date that starts the
  6-month free-company waiver.

## Check right after

12. Home page (no waitlist), sign-in, and the company app load.
13. `https://pivotroom.africa/robots.txt`, `/sitemap.xml`, `/llms.txt`,
    `/guides`, `/am`, `/am/guides` and `/opengraph-image` load.
14. Run `INDEXNOW_KEY=<same key> npm run indexnow` to tell Bing about every page.
15. Paste the home page link in Telegram or WhatsApp: the dark preview card
    with "Find verified B2B partners…" shows.

## SEO and AI assistants (once, after the first deploy)

16. If the host or Cloudflare has a "block AI bots" / "AI scrapers" switch,
    turn it **off**.
17. Google Search Console: add `pivotroom.africa`, verify (step 4), submit
    `https://pivotroom.africa/sitemap.xml`.
18. Bing Webmaster Tools: same (Bing also feeds ChatGPT search and Copilot).
19. Test previews: Facebook Sharing Debugger, LinkedIn Post Inspector, and
    Google's Rich Results Test on a guide page (FAQ and breadcrumbs).
20. Ask partners (chambers of commerce, eTrade, press) to link to
    pivotroom.africa. Links and mentions are what make Google and AI
    assistants trust and recommend the site.
21. Monthly: search "find distributors in Ethiopia" on Google and ask two or
    three AI assistants; note whether Pivotroom appears. See `docs/AEO.md`.
22. Before launch: a native speaker reviews the Amharic pages (`/am`,
    `/am/guides`, and the app's Amharic text).
