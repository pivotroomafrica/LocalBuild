# Moving Pivotroom to a new GitHub and a new Supabase

Written 2026-12-09, when the owner decided to move both. The first session
after the move must go through **"Start-of-session check"** before any
other work (CLAUDE.md points here).

No secret values are written here. Every key is entered by the owner in
the dashboard it belongs to, never pasted into chat.

---

## Start-of-session check (for Claude, every new session until done)

1. Run `git remote -v` and compare with the old repo, `pivotroomafrica/LocalBuild`.
   If it's still the old one, ask whether the move has happened.
2. Check which Supabase project the Supabase tools point at (`list_projects`).
   The old project ref is `csvnnhcanchmkmfbiqpn`. Never run migrations,
   deploy functions or change settings on a project before the owner has
   confirmed which one is live.
3. Go through the lists below and report what is done and what is missing.
   Tick items off in this file as they're confirmed.
4. Re-run any hard-coded references check:
   `grep -rn "csvnnhcanchmkmfbiqpn\|pivotroomafrica/LocalBuild" --exclude-dir=node_modules --exclude-dir=.next .`

---

## 1. GitHub

**Decision 2026-12-19: Pivotroom stays in the ORIGINAL repo,
`pivotroomafrica/LocalBuild`.** The session's GitHub connection was
switched back to the account that owns `pivotroomafrica`, and the two
commits that had only reached the new repo (`cd33bd9`, `cb6dd4b`) were
pushed here, so this repo is complete again. `tihitina1621/pivotroom` is a
full copy (all 4 branches) kept as a backup; the owner may delete it.
Menesha lives separately in `tihitina1621/menesha`.

History of the GitHub move (kept for reference):

- [x] **Done 2026-12-09:** the full branch (209 commits, up to `cd33bd9`)
  was pushed to the new private repo **`tihitina1621/pivotroom`**, where it
  is the default branch. The old repo `pivotroomafrica/LocalBuild` refuses
  pushes from the new GitHub account.
- [x] **Bring the work branch, not just `main`.** All work since phase 1
  is on `claude/pivotroom-phase-1-foundation-qyj4r6`: 206 commits that
  are NOT on `main` (as of 2026-12-09). A copy of `main` alone would lose
  all of it. Either merge it into `main` first, or push this branch to the
  new repo and make it the default.
- [ ] Other branches on the old repo: `pc-google-work` and
  `claude/intelligent-gates-me52c5`. Ask whether they're still needed.
- [ ] Never commit `.env.local`. Only `.env.example` (names, no values) is in git.
- [x] Give the Claude GitHub app access to the new repo (done: installed on
  `tihitina1621`; private repos need it to be listed under the app's
  Repository access at github.com/apps/claude).
- [ ] Optional: rename the branch to `main` in the new repo (GitHub → Settings
  → Branches) so it's simpler; nothing in the code depends on the name.

## 2. Supabase: the database

Recommended: **copy the whole old database** (structure + data + accounts)
into the new project, so the 28 accounts, experts, bookings, payments,
waitlist and settings all come along. Supabase's guide is
"Migrating within Supabase / Backup and restore using the CLI"
(`supabase db dump` for roles, schema and data, then restore into the new
project). The alternative is a fresh, empty database (below), where
everyone would have to sign up again.

Fresh database only (no old data):
- [ ] Run every file in `supabase/migrations/` **in filename order**
  (001 → 077, 90 files). Only 34 are recorded as applied in the old
  project because many were pasted into the SQL editor by hand, so the
  old project's migration history is not a complete list.
  `supabase/setup/new-project-part2.sql` is an older bundle of 019–051.
  Use the individual files instead.
- [ ] `supabase/seed.sql`: starter data (categories etc.); read it before running.

Either way:
- [ ] Extensions: `pg_cron`, `pg_net`, `pgcrypto`, `uuid-ossp`, `btree_gist`,
  `supabase_vault`, `pg_stat_statements`.
- [ ] Storage buckets (the dump does NOT copy files):
  `expert-profile-images` (private), `manual-payment-receipts` (private),
  `issued-receipts` (private), `company-logos` (public). The 9 files in
  the old project (photos, receipts, logos) must be copied across too.
- [ ] Scheduled job: run `supabase/ops/schedule-integration-jobs.sql` by
  hand (it creates the vault secrets `integration_worker_secret` and
  `pivotroom_app_url`, and the job `pivotroom-process-integration-jobs`
  every 5 minutes). Without it, booking emails and calendar invites stop.
- [ ] `platform_settings`: VAT, commission, currency, and
  **`waitlist_mode`** (the live site is in waitlist mode; keep it on unless
  the owner says otherwise).
- [ ] Give the Supabase connector access to the new project.

## 3. Supabase: Auth settings (dashboard)

- [ ] Authentication → URL Configuration: Site URL `https://pivotroom.africa`,
  plus redirect URLs for `https://pivotroom.africa/auth/callback`.
- [ ] Providers: **Email** (confirm email on), **Google** (client ID/secret;
  also add the NEW project's callback URL in Google Cloud Console →
  OAuth client → Authorized redirect URIs), **LinkedIn** if used,
  **Phone** enabled with "Enable phone confirmations" on.
- [ ] Email templates: copy from `supabase/templates/` (see its README).
- [ ] Custom SMTP (Resend) if it was set on the old project.
- [ ] SMS OTP expiry 300–600 seconds (elderly experts need time).
- [ ] **Send SMS hook**: deploy the Edge Function
  `supabase/functions/send-sms` (verify JWT **off**), then
  Auth Hooks → Send SMS → HTTPS →
  `https://<NEW-REF>.supabase.co/functions/v1/send-sms`.
  The cPanel host's firewall blocks the `pivotroom.africa/api/hooks/send-sms`
  route, so keep using the Edge Function.
- [ ] Edge Function secrets (owner adds them in the dashboard):
  `SEND_SMS_HOOK_SECRET` (the new hook's `v1,whsec_…`), `SMSETHIOPIA_API_KEY`.

## 4. cPanel (Setup Node.js App → pivotroom-prod → Environment variables)

Change to the new project's values:
- [ ] `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`
- [ ] `SEND_SMS_HOOK_SECRET` (only used by the old route; harmless to update)

Unchanged, but check they're still there: `NEXT_PUBLIC_APP_URL`, `CHAPA_*`
(stay on TEST keys), `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`,
`PIVOTROOM_EMAIL_FROM`, `PIVOTROOM_REPLY_TO`, `EMAIL_DELIVERY_ENABLED`,
`GOOGLE_*`, `INTEGRATION_WORKER_SECRET`, `OPENAI_API_KEY`, `OPENAI_MODEL`,
`VAPID_*`, `PIVOTROOM_BANK_*`, `SMSETHIOPIA_API_KEY`.
Must stay unset in production: `INTEGRATIONS_MODE`, `LOCAL_SHOW_FULL_SITE`.

## 5. The deploy zip

The Supabase URL and public key are **built into** the zip. Rebuild after
the switch with the new values:

```
rm -rf .next && NEXT_PUBLIC_APP_URL=https://pivotroom.africa \
  NEXT_PUBLIC_SUPABASE_URL=https://<NEW-REF>.supabase.co \
  NEXT_PUBLIC_SUPABASE_ANON_KEY=<new publishable key> \
  npm run build:standalone
cd .next/standalone && zip -qr <scratchpad>/pivotroom-prod.zip .next node_modules public package.json server.js
```

Deploy: Stop App → delete everything except `tmp` → upload + Extract →
Start App → Ctrl+Shift+R.

## 6. Outside services that point at Supabase or GitHub

- [ ] Google Cloud OAuth client: add the new Supabase callback URL (see 3).
- [ ] Chapa webhook: points at `pivotroom.africa`, so no change.
- [ ] Resend webhook: points at `pivotroom.africa`, so no change.
- [ ] SMSEthiopia: no change (the key stays the same).

## 7. Test after the move

- [ ] Email sign-up + confirmation email arrives
- [ ] Google sign-in (account chooser shows)
- [ ] Phone sign-in: code arrives, lands on the expert interview
- [ ] Expert photo shows; experts directory shows the 60-minute prices
- [ ] Admin pages load; `/admin/sms` all ticks green
- [ ] Waitlist page still shown to visitors
