# Security

How Pivotroom protects data, and what to check before launch. Update this
file when a rule changes.

## Built in

- **Database first.** Every table has row-level security. Writes go through
  `security definer` functions that check the caller again (company member,
  company admin or Pivotroom admin), pin `search_path`, and are revoked from
  `public`/`anon`. Messages meant for people use errcode 22023; everything
  else shows a generic error (`messageForPeople`, lib/supabase/errors.ts).
- **Service role** (bypasses row-level security) is used only on the server,
  after an explicit admin or company-admin check, and only in files marked
  `server-only`. Never export a service-role helper from a `"use server"`
  file: every export there can be called from the browser.
- **Privacy between companies.** A contacted company never sees the interest,
  search, score or reason; searches are private to the person who ran them.
- **Uploads** (expert photos, payment receipts, issued receipts, company
  licences): size limits, and the real file type is read from the first bytes
  (`lib/validation/files.ts`); the browser's claimed type is ignored.
  Licences and receipts live in private buckets with 30-minute signed links.
- **Redirects** after sign-in accept only same-site paths (`safeNext`, which
  also refuses `/\evil.com`). Pages show fixed messages, never text taken from
  the address bar.
- **HTTP headers** (next.config.ts): no framing, nosniff, strict referrer,
  camera/microphone/location off, HTTPS remembered for 180 days.
- **Secrets compared in constant time** (Chapa webhook, job worker).
- **Abuse limits:** 60 searches per person a day; monthly AI allowance per
  company; 20 AI drafts and 10 new conversations per company a day; blocks
  and reports on conversations.
- **Checks:** `npm run check` (typecheck, lint, unit tests including
  tests/unit/security.test.ts).

## Known and accepted

- `npm audit`: 1 moderate finding in `semver` inside `sharp` (Next.js image
  tooling, build time only, never sees user input). Not fixed automatically;
  it goes away with a future Next.js update.
- No full Content-Security-Policy for scripts yet: Next.js inline scripts and
  Chapa/Google/LinkedIn redirects need a nonce-based policy and a careful test
  on the live site.

## Owner checklist before launch

- [ ] Pivotroom's own Supabase project: turn on leaked-password protection and
      MFA for every admin account; run the Security Advisor after migrations.
- [ ] Keys only in cPanel environment variables (service role, OpenAI,
      SMSEthiopia, VAPID, Chapa, worker secret); never in GitHub.
- [ ] New, long random `INTEGRATION_WORKER_SECRET` and Chapa webhook secret
      for production.
- [ ] Chapa live keys only after the pilot.
- [ ] Daily database backups on (Supabase plan) and one restore test.
- [ ] Rotate any key that was ever pasted in chat or email.
