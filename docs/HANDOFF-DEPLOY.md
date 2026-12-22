# Hand-off: deploy Pivotroom (for another Claude session)

Written 2026-12-22. Give this file to a Claude that can reach Pivotroom's
Supabase project and build on the owner's computer. It covers everything
needed to put the current code live on cPanel.

The owner pastes the prompt below into the new session, together with the
source zip (or a clone of the repo).

---

## Prompt to paste into the other Claude

> You are deploying Pivotroom.Africa (Next.js 16 + Supabase) to cPanel.
> Read `docs/HANDOFF-DEPLOY.md` in this project first and follow it step by
> step. Also read `AGENTS.md`, `CLAUDE.md` and `docs/DEPLOY-CHECKLIST.md`.
> Ask me before anything that changes the database, and never ask me to
> paste a secret key or password into the chat.

---

## 1. What this is

- Product: Pivotroom.Africa, a B2B marketplace for companies in Ethiopia
  (verified companies + vetted experts, weekly matching, company plans).
- Code: GitHub `pivotroomafrica/LocalBuild`, branch
  `claude/pivotroom-phase-1-foundation-qyj4r6` (all current work is here,
  not on `main`). Latest commit when this was written: see `git log -1`.
- Hosting: cPanel "Setup Node.js App" (standalone Next.js build), domain
  `https://pivotroom.africa`.
- Database: Supabase. The original Pivotroom project ref is
  `csvnnhcanchmkmfbiqpn`. The owner may have moved to a new project; see
  `docs/MOVING-GITHUB-AND-SUPABASE.md`.

## 2. Hard rules

1. **Confirm the live Supabase project with the owner first.** Never use
   the Menesha project (`aipnmsnxwykrbyzjqiow`) or any other product's
   project for Pivotroom.
2. No database changes (migrations, cron jobs, settings) until the owner
   has confirmed the project, and ask before each one.
3. No secrets in chat, code, docs or commits. `.env.local` is never
   committed. Keys go into cPanel's environment variables or the Supabase
   dashboard, typed by the owner.
4. Chapa stays on **test** keys until the owner says otherwise.
5. Do not run `npm audit fix`. Do not add fake numbers or testimonials.
6. Do not turn the waitlist off until the new version is live (step 6).
7. Any code change goes through GitHub (commit + push to the branch above),
   never only on one computer.

## 3. Database: what's waiting

Migrations `078` to `087` in `supabase/migrations/` have been written and
tested locally but **not applied** to production:

| File | What it adds |
|---|---|
| `078_experts_behind_login.sql` | Expert profiles only visible after sign-in |
| `079_company_workspaces.sql` | Company workspaces, members, invites |
| `080_interests_weekly_opportunities.sql` | Interests, opportunities, weekly runs, scoring, launch date |
| `081_plan_billing.sql` | Plans, plan orders, Chapa plan payments, expiry |
| `082_weekly_auto_run.sql` | Sunday auto-start / Monday auto-release |
| `083_seat_limits.sql` | Seats per plan (1 / 3 / 15 / 40) |
| `084_app_notifications.sql` | In-app notifications |
| `085_company_verification.sql` | TIN/licence verification, profile completeness |
| `086_outreach.sql` | Reach out, accept/decline, conversations, meetings |
| `087_ai_search.sql` | AI search history, fair-use credits |

Steps (after the owner confirms the project):

1. Check which migrations are already applied (`supabase_migrations` table
   or the dashboard). Apply only the missing ones, **in order**, one at a
   time, stopping on the first error.
2. Schedule the cron jobs (run once in the SQL editor; pg_cron must be on):
   - Weekly matching: the three `cron.schedule` lines in
     `docs/WEEKLY-MATCHING.md` (prepare Saturday, auto-start Sunday,
     auto-release Monday).
   - Plans: `pivotroom-expire-plans` and `pivotroom-plan-reminders` in
     `docs/BILLING.md`.
   - `supabase/ops/schedule-integration-jobs.sql` is already applied on the
     original project; on a new project it must be run too (it needs the
     owner's `INTEGRATION_WORKER_SECRET`, so let the owner paste it into
     the SQL editor themselves).
3. Run Supabase's security and performance advisors and report anything new.

## 4. cPanel environment variables

In cPanel → Setup Node.js App → the app → Environment variables, check
these exist (names in `.env.example`; the owner types the values):

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY` (must match the live project)
- `NEXT_PUBLIC_APP_URL=https://pivotroom.africa`
- `CHAPA_SECRET_KEY`, `CHAPA_WEBHOOK_SECRET`, `CHAPA_MODE` (test)
- `OPENAI_API_KEY`, `OPENAI_MODEL`
- `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `PIVOTROOM_EMAIL_FROM`,
  `PIVOTROOM_REPLY_TO`, `EMAIL_DELIVERY_ENABLED`
- `SMSETHIOPIA_API_KEY`, `SMSETHIOPIA_URL`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`,
  `GOOGLE_CALENDAR_ID`, `INTEGRATION_WORKER_SECRET`
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`
- New, optional (search engines): `GOOGLE_SITE_VERIFICATION`,
  `BING_SITE_VERIFICATION`, `INDEXNOW_KEY`, `SOCIAL_PROFILE_URLS`
- Must stay **unset** in production: `INTEGRATIONS_MODE`,
  `LOCAL_SHOW_FULL_SITE`

## 5. Build the zip

Needs Node 22. In the project folder:

```
npm ci
npm run check
rm -rf .next && NEXT_PUBLIC_APP_URL=https://pivotroom.africa \
  NEXT_PUBLIC_SUPABASE_URL=<live project URL> \
  NEXT_PUBLIC_SUPABASE_ANON_KEY=<live publishable key> \
  npm run build:standalone
cd .next/standalone && zip -qr ../../pivotroom-prod.zip .next node_modules public package.json server.js
```

The URL and publishable key are public values (Supabase → Project Settings
→ API), and they are built into the zip. Never use the service-role key
here. `npm run check` must pass (typecheck, lint, unit tests) before
building.

On Windows, run these in Git Bash or WSL. In PowerShell, set the three
variables first (`$env:NEXT_PUBLIC_APP_URL="https://pivotroom.africa"`,
and so on), then `npm run build:standalone`.

On Windows without `zip`, use PowerShell:
`Compress-Archive -Path .next,node_modules,public,package.json,server.js -DestinationPath ..\..\pivotroom-prod.zip`
(run inside `.next/standalone`).

## 6. Upload (the owner does this in cPanel)

1. Setup Node.js App → **Stop App**.
2. File Manager → app folder → delete everything **except `tmp`**.
3. Upload `pivotroom-prod.zip` → **Extract**.
4. **Start App**, open the site, press **Ctrl+Shift+R**.
5. Admin → Waitlist → turn it **off** (only now, once the new version is
   live). This also records the launch date for the free-company waiver
   and lets non-admins book experts again.

## 7. Check right after

- Home page (no waitlist), About, sign-in, the company app (`/app`) and
  Admin load.
- `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/guides`, `/am`,
  `/am/guides`, `/opengraph-image` return 200.
- Create a test company workspace, write one interest, check it appears.
- A test plan payment with Chapa **test** mode reaches the success page.
- If `INDEXNOW_KEY` is set: `INDEXNOW_KEY=<same key> npm run indexnow`.

Then continue with the "SEO and AI assistants" part of
`docs/DEPLOY-CHECKLIST.md` (Search Console, Bing, preview checks).

## 8. Still open (not part of this deploy)

- Native-speaker review of the Amharic pages; the Amharic home page still
  has the older, longer copy.
- Not built yet: VAT invoices, SMS alerts with caps + Monday email digest,
  legal text for company plans, admin reports/refunds/account deletion,
  Amharic in the company app.
- Owner questions: does "Chapa only" also cover expert bookings (bank
  transfer is still allowed above 300,000 ETB)?
