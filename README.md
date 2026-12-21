# Pivotroom

Expert marketplace where customers book paid one-to-one consultations with
experienced professionals.

**Current implemented milestone: Pivotroom V1 Phase 6 — Manual Payment &
Admin Verification.** Customers can apply to become experts (Phase 2); an
admin can review and publish an application (Phase 3); an approved expert
can make a small amount of time available each month (Phase 4's final
day-of-month model); a logged-out visitor can browse a published expert's
real availability, select a time, sign in, and reserve a hold through to
"Ready for Payment" (Phase 5). A customer can now choose manual bank
transfer, see Pivotroom's bank details, submit their transaction
reference (and an optional receipt), and wait for admin verification; an
admin has a simple payment queue and can verify (which atomically
confirms the booking) or reject (with a reason, so the customer can
resubmit). `booking_status = 'confirmed'` is reachable for the first time
in this milestone, exclusively through that one admin-verification path
— see "Manual Payment (Phase 6)" below and "Explicitly not implemented"
for the exact boundary (no Chapa, no automatic bank verification, no
refunds, no payouts/commission, no calendar/meeting integration, no
notifications).

**Note on Phase 4's history — two retired models before the current one:**
Phase 4 originally shipped with a Monday-Sunday recurring *weekly*
schedule model, retired before any real user used it (zero rows existed)
because it didn't match Pivotroom's low-commitment expert-recruitment
proposition (`022_retire_weekly_availability_model.sql`). It was replaced
with a *week-of-month + weekday* monthly model ("first Monday, 3-4 PM"),
which user testing then showed was confusing to pick and reason about.
That model was itself retired (`027_retire_week_of_month_and_unavailable_
dates.sql` — one real rule existed at that point, on the project's own
demo/test applicant account; confirmed with the user before dropping it,
since a week-of-month rule has no exact equivalent in the new model) in
favor of the **final V1 model described throughout this document**:
a plain day-of-month (1st-28th) recurring rule, with a separate
override mechanism for editing, skipping, or adding time to one specific
month. Every retirement is its own migration, never a rewrite of
history — see "Database" below.

**Note on the pre-Phase-5 repair pass:** after browser testing of the
final day-of-month model, four issues were fixed without changing the
availability data model itself: the "+ Add Time" action on an Upcoming
Months card (was inert — it silently opened an unrelated form far down
the page instead of a dialog scoped to that month; now a proper "Add time
in `<Month>`" modal, still saving through the same
`add_expert_one_off_availability()` RPC); every `window.confirm()` on an
availability action (Skip, Remove) replaced with a reusable
`ConfirmDialog` component (`components/ui/{Modal,ConfirmDialog}.tsx`);
`/expert/availability`'s unauthorized-access UX (a customer with no
application now lands on `/become-an-expert` with an explanation instead
of a generic error; every other non-approved state lands on
`/expert/application`, which already explains it); and the 3
`security_definer_view` CRITICAL advisor findings against the Phase 3
public views, resolved by replacing them with equivalent `SECURITY
DEFINER` functions (`031_public_data_functions.sql` — see "Public data
exposure" below for the full comparison of alternatives). A genuinely
unrelated pre-existing bug was also found and fixed along the way: the
route-protection middleware matched `/expert` as a plain string prefix,
which meant `pathname.startsWith("/expert")` also matched `/experts` and
`/experts/[slug]` (the *public* directory) and forced every logged-out
visitor into a login redirect before ever reaching the public
marketplace — see "Row Level Security"/`lib/supabase/middleware.ts`.

## Stack

Next.js 16 (App Router, TypeScript, Tailwind v4) + Supabase (Auth, Postgres,
Storage, RLS).

## Local setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in the values from the
   PIVOTROOM-DEMO Supabase project (Project Settings → API). See
   "Environment variables" below.
3. Run the dev server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

## Checks before every commit

```bash
npm run check        # typecheck + lint + unit tests (no database needed)
```

- `npm run test:unit` runs `tests/unit/*.test.ts` with Node's built-in test
  runner (no extra packages). They cover the pure logic: prices, seats and VAT
  (and that they match the SQL migrations), search ranking, trial states,
  and which database errors may be shown to people.
- Code that unit tests import must not import `server-only` or use the `@/`
  alias at runtime (type-only imports are fine); keep such logic in files
  like `lib/search/rank.ts`.
- End-to-end browser tests: `npm run test:e2e` (Playwright, needs a running
  app and a test Supabase project).

## Environment variables

Defined in `.env.local` (gitignored — never commit it). `.env.example`
documents the names only.

| Variable | Used by | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | Public, safe to expose. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server | Public, safe to expose. |
| `SUPABASE_SERVICE_ROLE_KEY` | *(reserved, still unused)* | Not used anywhere in this codebase, Phase 3 included — admin authorization is fully data-driven (`profiles.role = 'admin'`, checked via `is_admin()` and RLS), so every admin write still runs through the normal authenticated client under RLS, never a privileged service-role connection. Never expose to the browser. |

## Supabase (PIVOTROOM-DEMO)

This project connects only to a demo/dev Supabase project (`PIVOTROOM-DEMO`),
containing fake data only. Never point `.env.local` at a production project.

**Manual Supabase Dashboard configuration required:**

- **Auth → URL Configuration**: set Site URL to `http://localhost:3000` and
  add `http://localhost:3000/**` to the redirect URL allowlist, so email
  confirmation and password-reset links work locally.
- **Auth → Providers → Email**: by default new Supabase projects require
  email confirmation before login. The signup form already handles both
  cases (shows "check your email" or logs the customer in immediately), but
  if you want instant login during local testing, turn "Confirm email" off.
- **Auth → Providers → Password strength**: the security advisor flags
  "Leaked Password Protection Disabled" (checks new passwords against
  HaveIBeenPwned). Not required for local dev; worth turning on before any
  real deployment.
- **Promoting an admin**: there is no self-service or API path to become an
  admin anywhere in this codebase, by design (`profiles.role` escalation is
  blocked for every client, admin included — see "Row Level Security"
  below). To test the admin flow locally, sign up a normal account through
  `/auth/signup`, then in the Supabase SQL editor run
  `update public.profiles set role = 'admin' where id = '<user id>';`.

## Database

Schema lives entirely in `supabase/migrations/`, applied in order. Phase 1
migrations (`001`–`004`) are unchanged by Phase 2 — nothing here modifies or
replaces them.

**Phase 1:**
- `001_profiles.sql` — the `profiles` table (shared identity, one row per
  `auth.users`), the `handle_new_user()` trigger that creates it on signup,
  and the reusable `set_updated_at()` trigger function.
- `002_industries.sql` — the `industries` lookup table.
- `003_customer_profiles.sql` — the `customer_profiles` table (customer
  professional profile, unique per customer).
- `004_customer_rls.sql` — Row Level Security policies, column-level
  privilege grants, and the `protect_privileged_profile_fields()` trigger
  that blocks role/account_status escalation.

**Phase 2:**
- `005_expert_profiles.sql` — the `expert_profiles` table: both the expert
  application record and the foundation of the future public expert
  profile. One row per user (unique constraint). Submitting an application
  never changes `profiles.role` — it stays `customer` throughout Phase 2.
- `006_expert_categories.sql` — the `expert_categories` lookup table
  (distinct from `industries` — what an expert offers to advise on, not
  their own industry background).
- `007_expert_profile_categories.sql` — join table for an applicant's
  selected categories, capped at 3 by a trigger
  (`enforce_expert_category_limit()`).
- `008_expert_session_types.sql` — `expert_session_types`: base session
  offerings (duration/price/format). No commission, VAT, or payout math —
  that belongs to a future payments phase.
  V1 pricing model (see `011_expert_base_pricing.sql` below): an expert
  sets one 60-minute rate; every enabled duration's row here is *derived*
  from it, not entered individually.
- `009_expert_storage.sql` — creates the `expert-profile-images` Storage
  bucket (private, 3&nbsp;MB cap, image MIME types only).
- `010_expert_rls.sql` — RLS policies, column grants, and
  `protect_expert_profile_privileged_fields()` (blocks self-approval,
  self-rejection, self-publishing, and moving `user_id`) for every Phase 2
  table, plus Storage policies scoping each applicant to their own photo
  path (`<user_id>/profile-photo`).
- `011_expert_base_pricing.sql` — adds `base_hourly_price`,
  `online_enabled`, `in_person_enabled` to `expert_profiles`: the source
  of truth for the V1 base-rate pricing model. Purely additive — does not
  modify `expert_session_types` or any migration above.

**Phase 3:**
- `012_expert_review_fields.sql` — adds `reviewed_at`/`reviewed_by`/
  `review_message`/`approved_at`/`approved_by`/`published_at`/
  `published_by` to `expert_profiles`, and extends the
  `application_status` check constraint to allow `changes_requested`.
  Minimal audit trail by design (spec-sanctioned): one current review
  message, no separate review-events/history table — a past round's
  message is overwritten by the next admin action, never retained.
- `013_admin_authorization.sql` — the `is_admin()` `SECURITY DEFINER`
  helper (checks the *caller's own* `profiles.role`, never anyone else's);
  new RLS SELECT/UPDATE policies on `expert_profiles` and SELECT policies
  on `expert_profile_categories`/`expert_session_types`/`profiles` scoped
  to `is_admin()`; column grants for the 7 new fields; and a rewritten
  `protect_expert_profile_privileged_fields()` with an admin branch (the
  full review + publish state machine below) alongside the
  byte-for-byte-preserved applicant branch, extended by exactly one
  transition (`changes_requested → submitted`, for resubmission). Also
  adds `expert_review_message_required_check`: the database itself
  refuses a `changes_requested`/`rejected` row with an empty message, independent of
  server-action validation.
- `014_expert_review_trigger_fix.sql` — fixes a gap live-testing found in
  013's applicant branch: `profile_status` was writable back to `'draft'`
  by the applicant even after approval/publication (not a public-visibility
  leak — `draft` is never selected by the public views — but it let an
  applicant self-eject their own profile from the admin-managed publish
  state machine, contradicting "only admin performs review decisions").
  Fixed by scoping applicant-writable `profile_status` to the pre-review
  phase only (`draft`/`submitted`/`changes_requested`).
- `015_is_admin_revoke_anon.sql` — a security-advisor follow-up: Supabase's
  default privileges separately grant new functions EXECUTE to `anon`
  (013's `revoke ... from public` only stripped the PUBLIC pseudo-role
  grant). `is_admin()` has no legitimate anon use, so this closes it —
  not a data leak either way, since the function only ever reports the
  caller's own admin status.
- `016_public_expert_views.sql` — the three views the entire public
  surface reads through: `expert_directory_public` (card projection),
  `expert_profile_public` (full single-profile projection), and
  `expert_session_types_public` (active-duration pricing) — every one
  filtered to `profile_status = 'published'` and keyed by `slug`, never
  `id`/`user_id`. Plus one Storage policy making a published expert's
  photo (and only that photo) readable by `anon`/`authenticated`, and a
  supporting index on `expert_profiles.profile_status`.
- `017_expert_photo_public_fix.sql` — fixes a gap live-testing found in
  016's storage policy: its `EXISTS` subquery against `expert_profiles`
  was itself evaluated as the querying role, so `anon` (who has no RLS
  visibility into that table) always saw zero matches — even a genuinely
  published expert's photo stayed invisible. Fixed with the same
  `SECURITY DEFINER` pattern as `is_admin()`:
  `is_published_expert_photo()` bypasses RLS for this one narrow,
  read-only, non-sensitive check.
- `018_expert_photo_admin_access.sql` — a Storage policy letting an admin
  view any applicant's photo during review, before it is ever published
  (neither the owner-only nor the published-only policy covered this).

**Phase 4 (original — weekly model, retired same-phase):**
- `019_expert_availability_tables.sql` — `expert_availability_settings`
  (timezone — **kept and reused**, see below), `expert_availability_
  windows` (recurring **weekly** schedule — **retired**), `expert_
  unavailable_dates` (full-day exceptions — **kept and reused**).
- `020_expert_availability_rls.sql` — RLS for all three tables above.
- `021_expert_availability_functions.sql` — `resolve_own_approved_expert_
  profile_id()` (internal only — **kept, still used by every function
  below**), `save_expert_availability_schedule()` (the weekly-schedule
  RPC — **retired**), `add_expert_unavailable_date()` /
  `remove_expert_unavailable_date()` (**kept and reused unchanged**).

**Phase 4 adjustment (monthly model — the model actually in use today):**
- `022_retire_weekly_availability_model.sql` — drops
  `save_expert_availability_schedule()`, drops
  `expert_availability_windows` (verified zero rows live before writing
  this migration — see "Old Phase 4 model" in the completion report for
  the exact query), drops `prevent_expert_availability_window_overlap()`.
  Updates the `comment on table` for `expert_availability_settings` and
  `expert_unavailable_dates` to describe their reused role. Does **not**
  touch `resolve_own_approved_expert_profile_id()`,
  `add_expert_unavailable_date()`, or `remove_expert_unavailable_date()`
  — none of them ever referenced the dropped table.
- `023_expert_monthly_availability_tables.sql` — the two new tables:
  `expert_monthly_availability_rules` (`week_of_month` ∈ first/second/
  third/fourth/last, `day_of_week`, local `start_time`/`end_time`; a
  trigger blocks overlapping rules for the same expert/day, treating
  "fourth" and "last" as the same recurrence bucket — see "Overlap
  protection" below) and `expert_one_off_availability` (a specific
  `available_date` + local time window; a trigger blocks overlapping
  windows on the same date). Same 15-minute-grid + `end > start` CHECK
  constraints as the retired weekly table.
- `024_expert_monthly_availability_rls.sql` — RLS for both new tables,
  identical pattern to `020`: owner-while-approved `SELECT`, admin
  `SELECT`, no `authenticated` write grant at all.
- `025_expert_monthly_availability_functions.sql` — the date-arithmetic
  helpers (`nth_weekday_of_month()`, `is_last_weekday_of_month()`,
  `monthly_rule_matches_date()` — internal only, mirrored exactly in
  `lib/availability/engine.ts` for client-side instant feedback);
  `add/update/remove_expert_monthly_rule()` (5-hour cap, overlap
  including the fourth/last bucket, 15-minute grid); `add/update/
  remove_expert_one_off_availability()` (same-date overlap, plus
  overlap against any recurring rule that resolves to that exact date).
- `026_expert_availability_timezone_function.sql` — a gap found and
  fixed in the same session: `022` dropped the only function that ever
  wrote `expert_availability_settings.timezone`
  (`save_expert_availability_schedule()`), but that table was
  deliberately kept for reuse. `set_expert_availability_timezone()`
  fills the gap it left — the only write path for the timezone now.

**Phase 4 final adjustment (day-of-month model — the model actually in
use today):**
- `027_retire_week_of_month_and_unavailable_dates.sql` — drops the
  week-of-month/day-of-week `expert_monthly_availability_rules` (023) and
  its RPCs/date-arithmetic helpers (`add/update_expert_monthly_rule()`,
  `validate_monthly_rule_fields()`, `monthly_rule_matches_date()`,
  `is_last_weekday_of_month()`, `nth_weekday_of_month()`,
  `prevent_expert_monthly_rule_overlap()`). One real row existed at this
  point ("fourth Saturday, 15:00-16:00", created through the live UI on
  the project's own demo/test applicant account) — reported to the user
  per the "stop and report before destructive migration" rule and
  confirmed safe to drop (auto-converting week-of-month to day-of-month
  would silently change what date it represents most months). Also drops
  `expert_unavailable_dates` (019) and its two RPCs — confirmed empty (0
  rows) first — since "skip a date" is now a per-occurrence override
  (below), and keeping both would mean two competing exception systems.
  Does **not** touch `expert_availability_settings`, `expert_one_off_
  availability`, `resolve_own_approved_expert_profile_id()`, or
  `validate_availability_time_range()`.
- `028_expert_monthly_availability_final_tables.sql` — the final shape:
  a new `expert_monthly_availability_rules` (`day_of_month` 1-28 instead
  of week-of-month/weekday — every month has a 1st through 28th
  unambiguously, no "no such day" case to design around; a trigger blocks
  overlapping rules for the same expert/day-of-month) and the new
  `expert_availability_overrides` table: a change to **one specific
  month's occurrence** of a recurring rule — `modified` (moved to a
  different date/time) or `skipped` (removed for that month only) —
  keyed uniquely by `(recurring_rule_id, original_date)`, without ever
  rewriting the base rule. No overlap-prevention trigger on the overrides
  table by design (its effective conflict set spans multiple tables and
  is computed once, correctly, inside the RPC below — and there is no
  direct write grant to it regardless).
- `029_expert_monthly_availability_final_rls.sql` — RLS for both new
  tables, identical pattern to every prior availability RLS migration:
  owner-while-approved `SELECT`, admin `SELECT`, no `authenticated` write
  grant at all.
- `030_expert_monthly_availability_final_functions.sql` — the full
  write/read-helper path: `max_expert_monthly_availability_minutes()` (a
  **named function**, not a hardcoded number in a CHECK constraint, so
  the 5-hour/month cap can later become per-expert configurable without
  touching every call site); `expert_recurring_and_override_windows_for_
  date()` (internal — "what's actually available on this one calendar
  date," natural rule occurrences with no override UNION any modified
  override moved to that date, reused for one-off and override overlap
  checks); `expert_month_total_minutes()` (internal — the actual computed
  total for one real month: unoverridden natural occurrences + modified
  overrides landing in that month + one-off availability in that month);
  new-signature `add/update_expert_monthly_rule(int, time, time)` (Cap
  A — sum of every rule's own duration, checked against recurring vs.
  recurring, recurring vs. modified-occurrence, and recurring vs. one-off
  collisions); `set_expert_month_override()` (upserts on
  `(recurring_rule_id, original_date)` — `skipped` needs no time/cap
  checks since it only removes time; `modified` checks against every
  other window on its target date via the helper above, checks against
  one-off availability on that date, and enforces Cap B — the real
  month's actual total, correctly excluding both the override's own
  prior contribution on an update AND the natural occurrence it is about
  to replace, so a same-month move never double-counts); `remove_expert_
  month_override()` ("Restore Regular Time" — deletes the override row,
  the rule itself is never touched); and rewritten `add/update_expert_
  one_off_availability()` (same signatures as `025`, now checking against
  the day-of-month + override model instead of the retired
  `monthly_rule_matches_date()`, and now also enforcing Cap B).
  `remove_expert_monthly_rule(uuid)` and `remove_expert_one_off_
  availability(uuid)` from `025` are reused unchanged — neither ever
  referenced the retired columns.

**Pre-Phase-5 repair:**
- `031_public_data_functions.sql` — drops the 3 Phase 3 public views
  (`expert_directory_public`, `expert_profile_public`,
  `expert_session_types_public`, `016`) and replaces them with 3
  equivalent `SECURITY DEFINER` functions of the same name pattern
  (`get_expert_directory_public()`, `get_expert_profile_public(slug)`,
  `get_expert_session_types_public(slug)`) to resolve 3 CRITICAL
  `security_definer_view` Security Advisor findings — see "Public data
  exposure" below for the full before/after and the alternatives
  considered. Does not touch `expert_profiles`/`profiles`/
  `expert_profile_categories`/`expert_session_types`/`expert_categories`
  RLS or grants at all — `anon` has exactly the same (zero) direct access
  to those tables before and after this migration, confirmed live.

**Phase 5:**
- `032_bookings.sql` — the two new tables. `bookings`: one row is BOTH a
  temporary hold (`booking_status` `held`/`awaiting_payment` +
  `hold_expires_at`) and, in a future phase, a real appointment
  (`confirmed`) — deliberately no separate `booking_holds` table. Stores
  a price/duration/format snapshot at hold-creation time, never a live
  join back to `expert_session_types`
  (`session_type_id` is nullable, `on delete set null`). `btree_gist` is
  installed here (not previously used in this project) so two GiST
  exclusion constraints — `bookings_no_overlapping_expert_time`
  (`expert_profile_id WITH =`, time-range `WITH &&`) and
  `bookings_no_overlapping_customer_time` (same shape, keyed on
  `customer_id`) — can enforce "no two active bookings occupy overlapping
  time" atomically at the database level, restricted to
  `booking_status IN ('held','awaiting_payment','confirmed')`. `booking_
  intake`: one row per booking, the session-preparation questions
  (spec-mandated fields only — no business-stage or file-upload
  questions). No pre-generated slot table anywhere — bookable times are
  derived on demand (`034`), so schema growth is proportional to real
  booking attempts, never to possible future slots.
- `033_bookings_rls.sql` — RLS + grants for both new tables, same
  discipline as every table since Phase 4: `revoke all ... from anon,
  authenticated` FIRST (this project's new tables default to full CRUD
  grants for both roles), then narrow `SELECT`-only policies scoped to
  `customer_id = auth.uid()` or `is_admin()`. Zero `INSERT`/`UPDATE`/
  `DELETE` grant to `authenticated` at all — every write goes through the
  `SECURITY DEFINER` functions in `034`, never a direct client write.
- `034_booking_functions.sql` — the policy constants
  (`booking_slot_increment_minutes()` 15, `booking_hold_minutes()` 15,
  `booking_min_notice_hours()` 24, `booking_horizon_days()` 90 — internal
  only, mirrored by hand as TypeScript constants in `types/booking.ts`);
  the slot-derivation layer (`expert_all_raw_windows_for_date()` — unions
  the existing `expert_recurring_and_override_windows_for_date()` (`030`,
  unchanged) with `expert_one_off_availability`, the one place both are
  combined; `expert_merged_windows_for_date()` — merges touching/
  overlapping raw windows into continuous ranges; `expert_window_is_
  available()` — the single revalidation check `create_booking_hold` uses
  to independently confirm a candidate slot really fits); the one new
  public RPC (`get_bookable_slots()` — `SECURITY DEFINER`, granted to
  `anon`+`authenticated`, returns only `(start_at, end_at,
  expert_timezone)` for a published/approved expert, minus active
  bookings, never a raw availability/booking row or any private ID); and
  the three authenticated-only mutation functions —
  `create_booking_hold()` (resolves customer from `auth.uid()` and
  expert/price from server-side lookups only, never a client-supplied ID
  or price; re-validates duration/format/notice/horizon/slot-fit
  regardless of what the frontend displayed; lazily flips this expert's
  and this customer's own stale `held`/`awaiting_payment` rows to
  `expired` before the exclusion-constraint-protected `INSERT`, since
  there is no cron — see "Booking Engine (Phase 5)" below for why that
  ordering matters), `save_booking_intake()` (re-derives ownership from
  `auth.uid()` + the booking's own `customer_id` every call; upserts one
  row per booking), and `advance_booking_to_awaiting_payment()`
  (`held → awaiting_payment` only, with a fresh `hold_expires_at` —
  spec-mandated "Continue to Payment" behavior; re-verifies the hold is
  still active, intake exists, and the four required professional-profile
  fields are complete; never writes `confirmed`).
- `035_booking_expert_slug_lookup.sql` — one small read-only helper,
  `get_expert_slug_for_booking()`: `expert_profiles` RLS only lets the
  owner or an admin read a row, so a customer with a real booking has no
  other way to resolve `booking.expert_profile_id` back to the expert's
  public slug for the "Choose Another Time" link on an expired hold.
  `SECURITY DEFINER`, authenticated-only, re-derives ownership from
  `auth.uid()` every call, returns only the slug (and only if the expert
  is still published) — never any other `expert_profiles` column.

**Phase 6:**
- `036_payments.sql` — the `payments` table (generic, not
  `manual_payments`, so a future Chapa integration can add rows to the
  same table rather than a parallel one — `payment_method` only allows
  `'manual'` today, but `payment_status`'s CHECK constraint already
  includes the wider future vocabulary, the same forward-compatible
  pattern `bookings.booking_status` used in Phase 5). Multiple rows may
  exist per booking over time (a rejection followed by a resubmission) —
  history is never overwritten. A partial unique index
  (`payments_one_pending_per_booking`) enforces at most one
  `pending_verification` row per booking at the database level. Also
  creates the private `manual-payment-receipts` Storage bucket (5 MB cap,
  JPEG/PNG/WebP/PDF), object keys scoped
  `<customer_id>/<booking_id>/<random>-<name>` — one file per submission
  attempt, so a rejected attempt's receipt survives a later resubmission.
- `037_payments_rls.sql` — RLS + grants for `payments` (same
  revoke-all-then-narrow-grant discipline as every table since Phase 4:
  owner/admin `SELECT` only, zero `INSERT`/`UPDATE`/`DELETE` grant to
  `authenticated` — every write goes through `038`'s functions) and
  Storage policies for the receipts bucket (owner-scoped read/write by
  the object key's first folder segment, plus a bucket-wide admin `SELECT`
  policy, same pattern as `expert-profile-images`).
- `038_payment_functions.sql` — `manual_payment_verification_hold_hours()`
  (24, the one named policy constant, mirrored in `types/payment.ts`);
  `submit_manual_payment()` (the only way a `payments` row is created —
  resolves the booking from the caller's own `auth.uid()`, never a
  client-supplied customer/amount; re-validates the booking is still
  `awaiting_payment` and not stale-expired; on success, extends
  `bookings.hold_expires_at` to the 24-hour manual-verification window —
  reusing the exact same column Phase 5's short hold already uses, not a
  second competing expiry field; a concurrent double-submission is
  handled idempotently via the partial unique index, returning the
  existing pending payment instead of erroring); `verify_manual_payment()`
  (admin-only; atomically flips `pending_verification → verified` AND
  `awaiting_payment → confirmed` in one transaction — the first and only
  Phase 6 path to `confirmed`); `reject_manual_payment()` (admin-only;
  `pending_verification → rejected` with a required reason; never touches
  the booking, so the customer can resubmit).
- `039_expert_session_access.sql` (Phase 7) — the one database change
  Phase 7 needed: two additive RLS policies granting an expert read access
  to their OWN `confirmed`/`completed` bookings (`bookings_select_own_
  expert`) and that booking's intake (`booking_intake_select_expert`) —
  the status gate lives directly in the `USING` predicate itself, so a
  held/awaiting_payment/expired booking is invisible to the expert at the
  database level, not merely hidden in the UI. Also adds
  `get_customer_context_for_booking(p_booking_id)`, a narrow `SECURITY
  DEFINER` function that is the *only* way an expert reads any customer
  professional-profile data (name/role/employment type/company/industry/
  years experience/LinkedIn — never email, phone, or payment info); it
  re-derives the caller's expert identity from `auth.uid()` and
  re-validates booking ownership + confirmed/completed status internally,
  returning zero rows for anything else — indistinguishable from a
  booking that doesn't exist. No table was added and no existing policy
  was modified or removed.

`supabase/seed.sql` seeds the 17 industries and the 8 expertise categories.
It's separate from the migrations on purpose — schema vs. seed/demo data are
never mixed. Fake customer/applicant accounts are **not** seeded there
(inserting directly into `auth.users` bypasses Supabase Auth's password
machinery); create test accounts through the real `/auth/signup` flow
instead.

Apply migrations and seed via the Supabase Dashboard SQL editor, the
Supabase CLI (`supabase db push`), or the Supabase MCP tools, in the order
listed above.

Public application tables (14 total — Phase 3 added columns/views to the
Phase 2 set of 7, not new tables; Phase 4's final model nets 3: `expert_
availability_settings` kept and reused from the original weekly model,
`expert_monthly_availability_rules` and `expert_one_off_availability` in
their final day-of-month shape, plus `expert_availability_overrides` —
`expert_availability_windows` and `expert_unavailable_dates` from the
original weekly model, and the week-of-month `expert_monthly_availability_
rules` shape, were all dropped along the way; Phase 5 adds `bookings` and
`booking_intake`; Phase 6 adds exactly 1, `payments`; Phase 7 adds ZERO —
it reads exclusively from tables that already existed, per its own
strong preference against new tables): `profiles`,
`industries`, `customer_profiles`, `expert_profiles`, `expert_categories`,
`expert_profile_categories`, `expert_session_types`,
`expert_availability_settings`, `expert_monthly_availability_rules`,
`expert_one_off_availability`, `expert_availability_overrides`,
`bookings`, `booking_intake`, `payments`. Zero
views — the 3 public projections that used to be views
(`expert_directory_public`, `expert_profile_public`,
`expert_session_types_public`) are now the 3 `SECURITY DEFINER` functions
described under "Public data exposure" below (`031_public_data_
functions.sql`). Supabase Auth's own `auth.users` is the root identity; nothing
here duplicates it. There is no separate expert authentication system —
an expert application is just another row owned by an existing
`auth.users`/`profiles` identity, and there is no separate admin
authentication system either — an admin is just a `profiles` row with
`role = 'admin'`.

No new table was added for the Phase 3 review/publish workflow. A
review-events/history table was considered and deliberately rejected: the
spec explicitly sanctions keeping only the *current* review message
(overwritten by each new admin action, no history), so a handful of
columns on `expert_profiles` (`012_expert_review_fields.sql`) covers it
without a second table whose only job would be redundant audit rows.

Phase 4's four availability tables (timezone / recurring day-of-month
rule / per-occurrence override / one-off date) are deliberately NOT
collapsed into one JSON blob column: future booking queries need
predictable, indexable, constraint-enforced schedule data, which a JSON
configuration column can't give at the database level. No pre-generated
future time-slot table exists anywhere — availability stays rule-based (a
handful of recurring-rule, override, and date rows per expert), never a
row per possible future appointment time, and never a stored row for a
future month's occurrence ("the 15th" is stored exactly as that one rule;
"Upcoming Months" resolves it to actual calendar dates only when the page
is rendered, never persisted).

## Storage

- **Bucket:** `expert-profile-images` (private — experts are not public yet,
  so nothing in it is fetchable without an authorized request).
- **Allowed formats:** JPEG, PNG, WebP only (enforced by the bucket's
  `allowed_mime_types`, checked again in `uploadExpertPhotoAction`).
- **Size limit:** 3&nbsp;MB (enforced by the bucket's `file_size_limit`,
  checked again client-side before upload). Automatic resizing/compression
  is not implemented in Phase 2 — see "Known limitations" in the completion
  report.
- **Ownership:** each object's path is `<user_id>/profile-photo` (fixed,
  extension-less, `upsert: true` on every write, so re-uploading replaces
  the old file instead of accumulating copies). Storage RLS policies
  restrict select/insert/update/delete to objects whose path's first
  segment matches the caller's own `auth.uid()`.
- **Public delivery (Phase 3):** the bucket's `public` flag is still
  `false` — it is never made public. A published expert's photo is
  reachable through one additional, narrowly-scoped SELECT policy
  (`017_expert_photo_public_fix.sql`) that matches only objects whose path
  is the `profile_image_path` of a currently-`published` `expert_profiles`
  row; a draft/submitted/changes_requested/approved-but-unpublished/
  rejected/suspended applicant's photo is not matched and stays exactly as
  private as before. The app resolves this to a signed URL server-side
  (`getExpertPhotoUrl`, `lib/expert/data.ts`) for both the public profile
  page and the applicant's own private preview — the raw storage path
  (which encodes the owner's `user_id`) is never sent to a client
  component. A second policy (`018_expert_photo_admin_access.sql`) lets an
  admin view any applicant's photo during review, before publish.
- **Bucket (Phase 6):** `manual-payment-receipts` (private — a bank
  transfer receipt is sensitive financial evidence, spec-mandated to
  never have a public URL).
- **Allowed formats:** JPEG, PNG, WebP, PDF (bucket `allowed_mime_types`,
  checked again in `submitManualPaymentAction`).
- **Size limit:** 5&nbsp;MB (bucket `file_size_limit`, checked again
  client-/server-side before upload).
- **Ownership:** each object's path is
  `<customer_id>/<booking_id>/<random>-<filename>` — unlike the
  upsert-on-write expert-photo path, every submission attempt gets its
  own file, so a rejected attempt's receipt is preserved as evidence even
  after a resubmission uploads a new one. Storage RLS restricts
  select/insert/update to objects whose path's first segment matches the
  caller's own `auth.uid()`; a bucket-wide `SELECT` policy additionally
  lets an admin view any receipt (same `is_admin()` pattern as
  `expert_photo_select_admin`). The app resolves a receipt to a
  short-lived signed URL server-side (`getReceiptSignedUrl`,
  `lib/payment/data.ts`) for both the customer's own view and the admin
  payment-detail page — the raw path is never sent to a client component.

## Row Level Security

Every table added in Phase 2 follows the same three-layer approach as Phase 1:

1. **RLS policies** scope every row to its owner — directly on
   `expert_profiles` (`user_id = auth.uid()`), and via an `EXISTS` subquery
   through `expert_profiles` on the two child tables
   (`expert_profile_categories`, `expert_session_types`).
2. **Column-level `GRANT`/`REVOKE`** controls which columns are writable at
   all (order matters — see the comment at the top of
   `010_expert_rls.sql`: a table-level `REVOKE` strips column-level grants
   for that same privilege too, so `REVOKE` must always run before the
   narrower `GRANT`).
3. **`protect_expert_profile_privileged_fields()`** (a trigger) controls
   *which values* a client update may set: the only self-service
   `application_status` transition is `draft → submitted` (which also
   stamps `submitted_at`), and `profile_status` may only ever become
   `draft`/`ready`. `approved`, `rejected`, `published`, and `suspended`
   are unreachable from client code no matter what a request contains —
   confirmed live against PIVOTROOM-DEMO (see the Phase 2 completion
   report for every test).

`expert_categories` is read-only for applicants (active rows only), same as
`industries`. Storage policies (above) provide the same isolation for
profile photos.

**Phase 3 admin authorization** follows the same three layers, applied a
second time for the admin role:

1. **`is_admin()`** (`013_admin_authorization.sql`) — a `SECURITY DEFINER`
   SQL function that checks the *calling* user's own `profiles.role`,
   bypassing RLS on `profiles` for that one lookup (necessary: without
   `SECURITY DEFINER`, a policy that calls `is_admin()` from inside a
   policy *on* `profiles` would recurse into itself). There is no separate
   Postgres role for "admin" — every logged-in user authenticates as the
   same `authenticated` role, so admin-ness is purely data-driven.
2. **Additive RLS policies** — `expert_profiles_select_admin` /
   `expert_profiles_update_admin`, plus SELECT policies on
   `expert_profile_categories`, `expert_session_types`, and `profiles`,
   all scoped to `is_admin()`. These sit *alongside* the existing
   owner-only policies from `010_expert_rls.sql` (RLS policies are OR'd
   together for the same command), so applicant self-service access is
   completely unchanged.
3. **The rewritten trigger** — `protect_expert_profile_privileged_fields()`
   now branches on `is_admin()`. The admin branch is the small, explicit
   state machine below; the applicant branch is untouched except for the
   one added resubmission transition.

**`application_status` transitions** (self-service unless noted):
`draft → submitted`, `changes_requested → submitted` (resubmission) —
`submitted → changes_requested`, `submitted → rejected`,
`submitted → approved` (admin only). `rejected` is terminal for V1: no
transition leaves it. Nothing can reach `published` through
`application_status` — that value does not exist on this column;
publication is `profile_status` only.

**`profile_status` transitions:** applicant-writable only pre-review
(`draft`/`ready`, while `application_status` is
`draft`/`submitted`/`changes_requested`); admin-only from there —
`ready → published` (Publish, requires `application_status = 'approved'`
on both sides of the trigger check, not just `profile_status = 'ready'`,
which is ambiguous: submission itself also sets `profile_status =
'ready'`), `published → ready` (Unpublish), `ready`/`published →
suspended` (Suspend), `suspended → ready` (Restore — without this,
Suspend would be a one-way trap, not "minimal operational safety").
Approval (`application_status → approved`) always sets `profile_status =
'ready'` in the same statement — it can never set `published` in the same
step as approval; a second, separate admin action (Publish) is the only
way a profile becomes public. Confirmed live against PIVOTROOM-DEMO: an
admin update that tried to set `application_status = 'approved',
profile_status = 'published'` in one statement was entirely discarded by
the trigger, not partially applied.

**`profiles.role` is never written by anything in Phase 3.** Not on
submission, not on admin approval, not on publication, not by any RLS
policy or trigger branch added in `012`–`018`. An applicant's role stays
`customer` through every stage of the review lifecycle — expert capability
is represented entirely by `expert_profiles.application_status`/
`profile_status`, exactly as it was in Phase 2. There is no self-service
or API path to become an admin either (see "Promoting an admin" above).

**Optimistic concurrency:** every admin review/publish server action
(`lib/admin/actions.ts`) includes the expected *current* status in its
`UPDATE ... WHERE` clause (e.g. `.eq("application_status", "submitted")`)
and checks the affected-row count, not just whether the query errored. If
another admin already acted on the same application between page load and
this click, zero rows match and the caller gets a controlled "this
application's status changed" message — never a silent no-op, and never a
stale write.

**Public data exposure** goes exclusively through 3 `SECURITY DEFINER`
functions — `get_expert_directory_public()`, `get_expert_profile_public(slug)`,
`get_expert_session_types_public(slug)`, all in
`031_public_data_functions.sql` — never direct table access. `anon` has
zero grant on `expert_profiles`/`profiles`/`expert_profile_categories`/
`expert_session_types` (confirmed live: `select count(*)` against each,
as `anon`, returns 0 on every one; `select user_id from expert_profiles`
as `anon` also returns zero rows). Each function's declared return
columns are a hard allowlist with no `id`, `user_id`, email, phone,
`review_message`, `reviewed_*`/`approved_*`/`published_*`, or
`account_status`/`role`.

These functions replace the 3 views originally defined in
`016_public_expert_views.sql` (`expert_directory_public`,
`expert_profile_public`, `expert_session_types_public`, dropped by
`031_public_data_functions.sql`). The views worked identically —
`SECURITY DEFINER`-equivalent owner privileges bypassing RLS internally,
a hard column allowlist, and the same `profile_status = 'published'`
filter — but Supabase's Security Advisor flags any non-`security_invoker`
view as `security_definer_view` at CRITICAL/ERROR severity regardless of
intent. Converting the views to `security_invoker = true` instead (rather
than replacing them with functions) was evaluated and rejected:
`expert_directory_public`/`expert_profile_public` both join
`profiles ON profiles.id = expert_profiles.user_id`, and under invoker
semantics that join requires the querying role to hold `SELECT` on
`expert_profiles.user_id` — meaning `anon` would need a direct grant on
exactly the column this product explicitly forbids exposing to anonymous
users, with no alternate join key available without a schema change.
Functions sidestep this: Supabase's view-specific lint doesn't apply to
them at all (confirmed live: `security_definer_view` no longer appears in
the security advisor output after `031`), while `anon`/`authenticated`
still only ever get `EXECUTE` on the function, never any grant on the
underlying tables — the same "narrow allowlist, RLS bypassed internally
only within a trusted, reviewed boundary" property the views had,
verified unchanged. A service-role-based "server-only credential, filter
in application code" architecture was also considered and remains a
reasonable future path, but wasn't adopted now since
`SUPABASE_SERVICE_ROLE_KEY` isn't populated in this environment and this
codebase has never used it anywhere (see "Environment variables" above)
— see `031_public_data_functions.sql`'s own header comment for the full
comparison of all three options.

## Expert Availability (Phase 4 — final day-of-month model)

Answers only "WHEN is this expert generally available?" — separate from
session pricing (Phase 2: what/how much) and a future booking phase
(which exact appointment times are currently bookable, after subtracting
real bookings). `/expert/availability` is expert-only, not part of the
Phase 2/3 application flow — it does not appear in `ExpertApplicationNav`
and is not part of application completeness, submission, approval, or
publishing validation. It is reachable from the Overview page once an
expert is approved, published, or suspended (all three keep
`application_status = 'approved'`).

**Product model:** Pivotroom is not asking "what hours do you work every
week" — it's asking an expert to give Pivotroom roughly 1-5 hours a
month, on whatever cadence works for them: a recurring day-of-month slot
(e.g. "the 15th, 3-4 PM"), a one-time specific date, or both — plus the
ability to edit, skip, or add extra time for any single upcoming month
without changing the regular plan. The UI deliberately avoids "Working
Hours"/"Business Hours" language throughout.

**Authorization** (two layers, unchanged since the original Phase 4
design): `requireApprovedExpertPage()` (`lib/availability/data.ts`)
redirects an unauthenticated visitor to login and anyone whose own
`expert_profiles.application_status` isn't `'approved'` to
`/expert/application` — draft/submitted/changes_requested/rejected never
see any availability UI or error detail. RLS
(`029_expert_monthly_availability_final_rls.sql` for the two final
tables, `020_expert_availability_rls.sql` still governing the reused
settings table) holds even if that check had a bug: every row is
additionally scoped to `ep.user_id = auth.uid() and
ep.application_status = 'approved'` at the database level.

**Ownership without a client-supplied ID:** every write goes through a
`SECURITY DEFINER` RPC that resolves the caller's own approved
`expert_profile_id` from `auth.uid()` internally
(`resolve_own_approved_expert_profile_id()`, not itself exposed as a
callable RPC — kept unchanged since the original Phase 4). The client
never sends an `expert_profile_id` or `user_id` — there is nothing to
spoof. Confirmed live: an admin account with no expert profile of its own
gets "No approved expert profile found" from every write RPC, and an
arbitrary authenticated user with neither an expert profile nor the admin
role sees zero rows and every write rejected, even though the same admin
account has full read access to every expert's schedule via the admin RLS
policy.

**Day-of-month recurrence:** `day_of_month` (1-28, `expert_monthly_
availability_rules`) + local `start_time`/`end_time`. Every calendar
month has a 1st through 28th unambiguously, so a rule always has exactly
one natural occurrence per month with no "no such day" edge case to
design around (unlike the retired week-of-month model's fourth/last
ambiguity). One row represents the rule for *all* future months — never a
per-month or per-date row.

**Per-month overrides (edit/skip one occurrence):** `expert_availability_
overrides`, keyed uniquely by `(recurring_rule_id, original_date)` —
`original_date` is the rule's unmodified natural occurrence being
overridden for one month. `override_type = 'modified'` moves that one
occurrence to a different date/time (`set_expert_month_override()`,
which upserts — setting a new override for an occurrence that already
has one replaces it, never adds a second row); `override_type =
'skipped'` removes it for that month only, with no time fields. Either
way, **the base rule row is never rewritten** just because one month
differs, and changing the base rule later (`update_expert_monthly_rule()`)
never touches any existing override, even one whose `original_date` no
longer matches the rule's new `day_of_month`. "Restore Regular Time"
(`remove_expert_month_override()`) simply deletes the override row, which
reverts that occurrence back to the base rule's natural date/time.

**"Upcoming Months" — calculated, never stored:** the availability page
shows the next 6 calendar months' worth of occurrences, computed
on-the-fly by `getUpcomingMonths()` (`lib/availability/engine.ts`, a pure
function mirroring `expert_recurring_and_override_windows_for_date()`)
from the base rules plus any overrides — **no future-occurrence row is
ever generated or persisted for this**. Each occurrence is grouped under
the calendar month its base rule naturally places it in (the month
Edit/Skip/Restore operate on via `original_date`); a "modified" card
additionally shows the actual date/time it was moved to, even when that
lands in a different month than its natural one.

**One-off (specific-date) availability:** a single non-repeating
`available_date` + local time window (`expert_one_off_availability`,
unchanged table shape since the week-of-month model). Exists for an
expert who can't commit to the same day every month but can still offer
Pivotroom a couple of hours this month, or wants extra time on top of
their regular plan for one month — a first-class V1 method alongside
recurring rules, not a fallback.

**Two independent monthly caps**, both driven by one named function —
`max_expert_monthly_availability_minutes()` — rather than a hardcoded
number in a CHECK constraint, so the limit can later become per-expert
configurable without touching every call site:
- **Cap A — the regular monthly commitment:** the sum of every base
  rule's own duration, enforced only when a rule is added or updated
  (excluding the rule being edited, for updates). Live-tested at the
  exact boundary: exactly 300 minutes allowed, one more 15-minute rule on
  top of exactly 300 rejected.
- **Cap B — one real month's actual total:** natural (unoverridden)
  occurrences + modified overrides landing in that month + one-off
  availability in that month, enforced when a one-off is added/updated or
  an occurrence is modified for a specific month — the only writes that
  can push one real month above the limit without changing the regular
  plan itself. `expert_month_total_minutes()` correctly excludes both an
  override's own prior contribution (on an update) and the natural
  occurrence a brand-new override is about to replace, so a same-month
  move is never double-counted. Live-tested: a one-off addition that
  would push a month from 240 to 330 minutes is rejected; one that stays
  at exactly 300 succeeds.

**Overlap protection**, all live-tested, covering every combination:
- *Recurring vs. recurring*: same expert, same `day_of_month`,
  intersecting times → rejected (table trigger backstop plus an RPC-level
  check).
- *Recurring vs. modified-occurrence*: a new/updated rule is rejected if
  any **other** rule's modified override sits on a date whose
  day-of-month matches the new rule's `day_of_month` with an intersecting
  time — since that rule would recur onto the same calendar date the
  override already occupies.
- *Recurring vs. one-off*: a new/updated rule is rejected if any one-off
  availability's date shares its day-of-month with an intersecting time.
- *One-off vs. one-off*: same expert, same `available_date`, intersecting
  times → rejected (table trigger, unchanged since the week-of-month
  model).
- *One-off/modified-occurrence vs. everything on that date*: both
  `add/update_expert_one_off_availability()` and `set_expert_month_
  override()` check the candidate window against `expert_recurring_and_
  override_windows_for_date()` — natural rule occurrences on that date
  with no override, UNION any modified override landing on that date —
  plus one-off availability on that date, covering one-off vs. recurring,
  one-off vs. modified-occurrence, modified vs. recurring, and modified
  vs. modified all through the same reusable check.

**Timezone:** stored as a full IANA identifier (e.g.
`Africa/Addis_Ababa`), never a fixed UTC offset — offsets drift under
DST, IANA zones don't. Validated server-side by
`set_expert_availability_timezone()` (`026_expert_availability_timezone_
function.sql`, unchanged) and again by the table-level `validate_iana_
timezone()` trigger (`expert_availability_settings` itself has never
changed across any Phase 4 iteration). First-time UX tries
`Intl.DateTimeFormat().resolvedOptions().timeZone` in the browser, falling
back to `Africa/Addis_Ababa` if detection fails — never inferred from
country/city, no geocoding, and always changeable. Every stored time
(`start_time`/`end_time`, on rules, overrides, and one-offs) is local
wall-clock time in the expert's own timezone, never converted to or
stored as UTC — a fixed UTC instant would silently break a recurring rule
across a DST transition.

**Storage efficiency:** no future appointment-slot rows and no per-month
occurrence rows are ever generated or stored anywhere in this codebase —
not even for "Upcoming Months," which is entirely computed at render
time. Availability stays purely rule-based: a handful of rule, override,
and one-off rows per expert, regardless of how far into the future a
booking engine eventually needs to look.

**Future Google Calendar / booking compatibility (architectural only —
not built yet):** availability, booking, and calendar events are three
distinct concepts kept structurally separate so a future booking phase
can be added without redesigning any of the tables above.
Availability = an expert's general willingness to be booked (what this
phase stores). A booking = one actual confirmed appointment (a future
table, not built here). A Google Calendar event = an external
representation of an actual *booking* only — this phase never creates,
reads, or references a calendar event for raw availability, and none of
the tables above carry any calendar/meeting field (`calendar_event_id`,
`meeting_url`, sync status, etc.) — those belong on a future booking
table, keeping availability tables provider-independent. Pivotroom's own
database remains the source of truth in every future scenario; Google
Calendar would only ever be read from (to subtract an expert's existing
busy time) or written to (to reflect a confirmed booking), never treated
as authoritative. A future edit to availability must never silently
modify an already-confirmed booking — that booking's own record would be
what a future calendar sync and any customer/expert notification is
driven from, not this phase's rule/override tables. None of this is
implemented now; it is scoped here only to confirm the current schema
doesn't block it later.

## Development-only test routes

Two routes exist purely to manually verify RLS with a real logged-in
session, using the normal authenticated Supabase client (never
`SUPABASE_SERVICE_ROLE_KEY`, which would bypass RLS and make the test
meaningless). Both are hard-guarded to 404 when `NODE_ENV === "production"`
and should be deleted once no longer needed:

- `/dev/rls-test` — Phase 1 (profiles/customer_profiles isolation).
- `/dev/expert-rls-test` — Phase 2 (expert_profiles/categories/sessions
  isolation, storage isolation, and the self-approval/publish/role-escalation
  tests).

## Project structure

```
app/
  (public)/                                      route group (URL-transparent), auth-aware
                                                    via PublicHeader -- pre-next-phase repair
    layout.tsx                                     PublicHeader wrapper
    page.tsx                                       landing page, auth-aware hero CTAs
    experts/{page.tsx,[slug]/page.tsx}             public marketplace, Phase 3/5
    become-an-expert/page.tsx                      public expert entry point
  auth/{signup,login,forgot-password,reset-password,callback}/
  dashboard/                                     customer, Phase 1 + Phase 7
    layout.tsx                                     shared header for /dashboard/*
    page.tsx                                       overview -- next confirmed + one actionable pending (Phase 7)
    sessions/
      page.tsx                                     My Sessions -- Upcoming/Pending/Past tabs (Phase 7)
      [reference]/page.tsx                          session detail -- owner-only, derived state (Phase 7)
    payments/page.tsx                              payment history, reusable for a future Chapa method (Phase 7)
    profile/page.tsx                               customer profile (Phase 1)
  expert/
    layout.tsx                                  shared header for /expert/*
    application/
      page.tsx                                  status, checklist, submit
      profile/page.tsx                           identity + bio + photo
      expertise/page.tsx                         category picker
      sessions/page.tsx                          session offerings CRUD (pricing, not booked sessions)
      preview/page.tsx                           owner-only public-profile preview (Phase 3)
    dashboard/page.tsx                            expert overview -- next confirmed session only (Phase 7)
    sessions/
      page.tsx                                     confirmed/completed sessions list (Phase 7)
      [reference]/page.tsx                          session detail -- customer context via
                                                     get_customer_context_for_booking(), never
                                                     email/phone/payment info (Phase 7)
    availability/
      page.tsx                                     day-of-month availability + Upcoming Months (Phase 4, approved-expert-only)
      error.tsx                                     route-scoped fallback -- never renders a raw error
  admin/                                         admin-only, Phase 3
    layout.tsx                                   requireAdminPage() + AdminHeader
    page.tsx                                     redirects to /admin/experts
    experts/
      page.tsx                                   tabbed review queue + search
      [id]/page.tsx                               full application + review actions
    payments/                                     Phase 6
      page.tsx                                     tabbed payment queue (pending/verified/rejected)
      [id]/page.tsx                                 booking + payment detail, verify/reject actions
    bookings/                                      Phase 7, minimal support visibility
      page.tsx                                       tabbed booking list + reference search
      [reference]/page.tsx                           booking + intake + payment status, links to
                                                       /admin/payments for review (not rebuilt here)
  book/[slug]/page.tsx                            Phase 12: redirects to /experts/[slug] --
                                                     the inline booking rail is the sole booking
                                                     entry point now (see below)
  booking/[reference]/
    page.tsx                                       Phase 12: redirects to /experts/[slug]?
                                                     booking=<reference>, restoring the caller's
                                                     own rail state (ownership-checked, never a
                                                     blind 404)
    payment/page.tsx                                Phase 12: redirects the same way
    payment/chapa/return/page.tsx                   Phase 12: redirects the same way (only still
                                                     reachable via a pre-Phase-12 Chapa returnUrl)
  dev/{rls-test,expert-rls-test}/                temporary, local only
components/
  ui/          Button, TextField, TextareaField, SelectField, FormMessage,
               Modal (generic portal dialog), ConfirmDialog (Pivotroom's
               window.confirm() replacement for destructive actions --
               optional cancelLabel prop added in the pre-next-phase
               repair for "Keep Reservation" / "Release Time")
  auth/        signup/login/forgot/reset forms
  profile/     ProfileForm (customer)
  expert/      ExpertProfileForm, PhotoUpload, CategoryPicker,
               AddSessionForm, SessionOfferingRow, SubmitApplicationPanel,
               PublicProfileView (shared by /experts/[slug] and the preview page),
               AvailabilityManager (day-of-month rules, Upcoming Months +
               per-occurrence overrides, one-off dates, Phase 4),
               AddExtraTimeModal ("+ Add Time" on an Upcoming Months card,
               Phase 4 repair)
  admin/       AdminActionButton, AdminMessageForm (Phase 3 review actions),
               PaymentVerifyButton, PaymentRejectForm (Phase 6 review actions),
               AdminReleaseButton (pre-next-phase repair)
  booking/     BookingPicker (duration/format/date/time, public, Phase 5),
               BookingJourney (profile completion/intake/review/Continue
               to Payment, owner-only, Phase 5 -- no local step state,
               always derived from server props), ReleaseTimeButton,
               HoldCountdown (pre-next-phase repair)
  payment/     ManualPaymentForm (bank used/transaction reference/amount
               paid/optional receipt, Phase 6)
  session/     StatusPill (generic) + SessionStatusPill/BookingStatusPill/
               PaymentStatusPill wrappers, CustomerSessionCard,
               ExpertSessionCard, PendingActionCard (Phase 7 -- shared
               across customer/expert/admin session views)
  layout/      AuthShell, DashboardHeader, DashboardNav (Phase 7),
               ExpertApplicationNav, ExpertOperationsNav (Phase 7, kept
               separate from ExpertApplicationNav since that nav's own
               "Sessions" link already means session pricing), AdminHeader,
               PublicHeader, RouterRefreshOnMount (pre-next-phase repair)
lib/
  supabase/    browser client, server client, proxy session-refresh helper
  auth/        server actions (signUp/signIn/signOut/reset), error mapping
  profile/     server action to save personal + professional profile
  expert/      actions.ts (application flow), data.ts (reads + completion
               checklist, incl. the by-id loader admin/preview reuse), slug.ts,
               auth.ts (requireApprovedExpertPage -- generalized in Phase 7
               to take the current path instead of a hardcoded redirect),
               sessions.ts (confirmed/completed session reads +
               get_customer_context_for_booking wrapper, Phase 7 --
               explicitly filters expert_profile_id/booking_status in
               addition to RLS, browser-test repair migration 040),
               presentation.ts (expert-timezone-aware date formatting, Phase 7)
  dashboard/   presentation.ts (derived-state date formatting + the one
               next-action mapping), data.ts (requireCustomerPage, overview/
               My Sessions/session-detail/payment-history reads -- batches
               expert-name lookups per unique expert via get_expert_
               context_for_booking (040), never per booking; every query
               explicitly filters customer_id in addition to RLS, Phase 7)
  admin/       data.ts (requireAdminPage/requireAdminForAction, expert list/
               detail reads), actions.ts (review + publish server actions,
               plus adminReleaseBookingReservationAction, pre-next-phase repair)
  public/      data.ts (public directory/profile reads through the 3
               SECURITY DEFINER functions -- 031_public_data_functions.sql
               -- plus the owner-preview data converter)
  availability/  data.ts (reads, incl. overrides -- requireApprovedExpertPage
                  itself now lives in lib/expert/auth.ts, re-exported here
                  for backward compatibility), actions.ts (RPC wrappers for
                  the monthly rule/override/one-off/timezone RPCs),
                  engine.ts (pure calculation logic -- day-of-month
                  occurrence resolution, Upcoming Months, both monthly
                  caps, overlap checks, no I/O, no React)
  booking/     data.ts (get_bookable_slots/booking/intake reads, the
               owner-scoped expert-slug lookup, profile-completeness
               check, plus Phase 7's admin booking list/detail reads --
               reused is_admin()-gated RLS, no new policy needed),
               actions.ts (fetchBookableSlotsAction plus the
               create-hold/save-intake/save-profile/advance-to-payment
               server actions, Phase 5, plus releaseBookingReservationAction,
               pre-next-phase repair)
  payment/     bankConfig.ts (centralized bank-transfer details, read from
               PIVOTROOM_BANK_* env vars), data.ts (payment reads, admin
               queue/detail incl. duplicate-transaction-reference flag,
               signed receipt URLs), actions.ts (submitManualPaymentAction
               -- uploads the optional receipt then calls
               submit_manual_payment() --, verifyPaymentAction,
               rejectPaymentAction, Phase 6)
  validation/  shared field validators (profile.ts, expert.ts)
  utils/       phone normalization
types/
  database.ts  generated from the Supabase schema
  profile.ts   customer domain types
  expert.ts    expert domain types (experience ranges, session durations,
               application/profile status labels)
  availability.ts  day-of-month bounds, default timezone, the 1-5 hour cap
                    constant, rule/override/one-off input shapes, the
                    UpcomingMonth/UpcomingOccurrence UI-computation shapes
  booking.ts   booking policy constants (mirroring the SQL functions),
               session-format/booking-status labels, BookableSlot/
               BookingSelection/BookingIntakeInput shapes (Phase 5)
  payment.ts   manual-payment policy constant, payment-method/status
               labels, receipt validation constants, ManualPaymentInput
               shape (Phase 6), PAYMENT_REJECTION_GRACE_MINUTES
               (pre-next-phase repair)
  session.ts   derived, presentation-only DerivedSessionState + its label
               map, deriveSessionState() (pure -- booking_status + latest
               payment_status -> one customer-facing state, raw DB values
               never shown directly), SessionTab + sessionTabForState()
               (Phase 7)
supabase/
  migrations/  schema, in order (001-004 Phase 1, 005-011 Phase 2,
               012-018 Phase 3, 019-030 Phase 4 -- 019-021 the original
               weekly model, 022 retires it, 023-026 the week-of-month
               monthly model, 027 retires it, 028-030 the final
               day-of-month + overrides model, 031 the pre-Phase-5
               public-data-functions repair, 032-035 the Phase 5 booking
               engine, 036-038 the Phase 6 manual-payment engine, 039 the
               Phase 7 expert session-access RLS + customer-context
               function, 040 the Phase 7 browser-test repair --
               get_expert_context_for_booking() + the booked-customer
               photo storage policy, 041 the pre-next-phase repair --
               payment_rejection_grace_minutes(), the redefined
               reject_manual_payment(), and release_booking_reservation()/
               admin_release_booking_reservation())
  seed.sql     industries + expertise categories
proxy.ts       Next.js 16's renamed middleware convention (route protection
               + session refresh) — protects /dashboard, /expert, /dev,
               /admin, and /auth/reset-password using path-segment-boundary
               matching (`path === prefix || path.startsWith(prefix + "/")`,
               not a plain substring `startsWith` -- a plain prefix check
               would also match /experts and /experts/[slug], the public
               directory, against the /expert prefix; found and fixed in
               the pre-Phase-5 repair pass); additionally checks
               profiles.role for /admin (layer 1 of 3 -- see "Row Level
               Security")
```

## Application + review flow (Phase 3)

```
customer (existing or new) -> /become-an-expert -> Apply
    -> (signup/login if needed, returning to the application afterward)
    -> /expert/application  (draft auto-created, profiles.role stays customer)
    -> fill in profile / expertise / sessions, in any order, saved as you go
    -> Submit Application (blocked until every required item is complete)
    -> application_status = submitted, submitted_at set, profile_status = ready
    -> still profiles.role = customer

admin (/admin/experts, Submitted tab) -> open application -> /admin/experts/[id]
    -> Request Changes (message required)
         -> application_status = changes_requested
         -> applicant sees the message on Overview, edits, Resubmit
         -> application_status = submitted again (same row, same id)
    -> or Reject (reason required)
         -> application_status = rejected (terminal for V1)
         -> applicant sees a safe customer-facing message only
    -> or Approve (re-validates completeness server-side, not just the UI)
         -> application_status = approved, profile_status = ready
         -> still profiles.role = customer -- approval never auto-publishes

admin (/admin/experts, Approved tab) -> Publish (re-validates: approved,
complete, >=1 category, >=1 active duration, >=1 format, has a slug)
    -> profile_status = published
    -> still profiles.role = customer
    -> now visible at /experts (directory) and /experts/[slug] (profile)

admin -> Unpublish (published -> ready) / Suspend (ready or published ->
suspended) / Restore (suspended -> ready) -- minimal operational controls,
all reversible except Reject.
```

## Expert Availability engine + review flow (Phase 4 — final day-of-month model)

```
approved/published/suspended expert -> Overview -> "Set Availability" /
"Manage Availability" -> /expert/availability
    -> choose timezone (IANA identifier; browser-detected default,
       Africa/Addis_Ababa fallback) -> set_expert_availability_timezone()
    -> "+ Add Regular Availability" -> a day of the month (1-28) +
       start/end time, on a 15-minute grid -> add_expert_monthly_rule()
       (Cap A -- sum of every rule's own duration -- plus recurring vs.
       recurring/modified-occurrence/one-off overlap, checked before
       write)
    -> Edit/Remove a regular rule -> update/remove_expert_monthly_rule()
       -- editing updates the same row, never creates a duplicate;
       removing a rule cascades its overrides too
    -> Upcoming Months (next 6 months, computed on the fly, never stored):
       each month shows every rule's resolved occurrence --
         Edit -> a new date/time for that ONE month only ->
           set_expert_month_override(..., 'modified', ...) (checked
           against everything else already on that date, plus Cap B --
           the real month's actual total)
         Skip -> that occurrence doesn't happen this month ->
           set_expert_month_override(..., 'skipped') -- no time/cap
           checks, the recurring rule continues normally in other months
         Restore Regular Time (on a modified or skipped occurrence) ->
           remove_expert_month_override() -- deletes the override, the
           base rule is never touched
         + Add extra time (per month) -> opens the Specific Dates form,
           prefilled to that month
    -> Specific Dates -> a calendar date + start/end time ->
       add_expert_one_off_availability() (checked against other one-offs
       on that date, any natural or moved recurring occurrence on that
       date, and Cap B) -- Edit/Remove individually, same as regular
       rules
    -> Monthly Time summary: the regular plan's total/month (Cap A),
       plus this month's actual total if it differs (Cap B)
    -> everything persists across refresh/logout/login (it's just rows,
       read back through RLS-scoped SELECTs); Upcoming Months is
       recomputed from those same rows every time, never cached as rows
       of its own
    -> still profiles.role = customer, still application_status =
       approved, still profile_status whatever it already was --
       availability never touches any of the three
```

No pre-generated slot or per-month occurrence rows anywhere in this
codebase -- see "Booking Engine (Phase 5)" below for how bookable times
are derived on demand instead, and "Explicitly not implemented" for the
exact Phase 5 boundary.

## Booking Engine (Phase 5)

> The RPCs, policy constants, and security model below are unchanged and
> still the sole authority. The customer-facing UI that drives them was
> replaced by the inline booking rail in Phase 12 -- see "Inline Booking
> Rail (Phase 12)" further down for the current `/experts/[slug]`-based
> flow; `/book/[slug]` and `/booking/[reference]*` are now redirects.

**Core principle:** availability (Phase 4, untouched) answers "when is
the expert willing to receive a booking"; a booking answers "a customer
has selected a specific expert, duration, format, date, and time." A
booking is its own transactional record -- an availability edit never
rewrites a booking row, and a booking action never rewrites an
availability row.

**Slot derivation, not a slot table:** `get_bookable_slots()`
(`034_booking_functions.sql`) consumes Phase 4's final availability model
exactly as it stands -- day-of-month rules, per-occurrence overrides, and
one-off availability, merged into continuous windows -- and subtracts
active bookings (`confirmed`, or `held`/`awaiting_payment` with an
unexpired hold) entirely in memory, on request. Nothing about a future
bookable moment is ever persisted; database growth is proportional to
real booking *attempts* (one `bookings` row + one `booking_intake` row
per attempt), never to the 90-day horizon of possible slots.

**Booking policy** (one centralized source, `034`'s policy-constant
functions, mirrored in `types/booking.ts`): 15-minute slot-start
increment, 15-minute hold duration, 24-hour minimum notice, 90-day
horizon. Not yet per-expert configurable.

**Booking status model:** `held` (a fresh reservation) → `awaiting_
payment` (after "Continue to Payment," with a freshly extended hold) →
`expired` (a stale, never-advanced hold). The CHECK constraint also
allows `confirmed`/`completed`/`cancelled` so a future payment phase
needs no new migration to reach them, but no Phase 5 function ever writes
those three values -- a booking can never self-confirm.

**Temporary holds, no cron:** a hold's `hold_expires_at` is the sole
authority (never the client's own countdown display). There is
deliberately no scheduled job to expire stale holds -- `create_booking_
hold()` lazily flips the *current expert's* and *current customer's* own
stale `held`/`awaiting_payment` rows to `expired` immediately before
attempting its `INSERT`, so a hold whose time has passed but whose row
hasn't been touched yet never blocks a new attempt, while the exclusion
constraints below still guarantee no two *genuinely* concurrent attempts
can both succeed.

**Double-booking protection is database-level, not application-level:**
two GiST exclusion constraints (`032_bookings.sql`, requiring the
`btree_gist` extension) make it physically impossible for two active
bookings to hold overlapping time for the same expert, or for the same
customer across different experts -- verified live with two genuinely
concurrent `create_booking_hold()` calls for the identical slot: exactly
one succeeded, the other received the friendly "That time was just
taken" message (Postgres error `23P01`), and exactly one row existed in
the table afterward.

**Price snapshot:** `duration_minutes`/`base_price`/`currency` are copied
from `expert_session_types` once, at hold-creation time, and never
recalculated -- verified live by changing an expert's rate after a hold
existed and confirming the booking's stored price was unaffected.

**Auth timing:** a visitor can browse and select a time without logging
in; no hold is ever created for an anonymous visitor (experts have scarce
1-5 hour/month supply). The exact selection (expert/duration/format/
start) is carried through the login/signup round trip as query
parameters on `next`, and the server independently re-validates
everything about that selection the moment a hold is actually attempted
-- never trusting that it was still valid because the frontend displayed
it earlier.

**Customer professional profile / booking intake:** advancing a hold to
`awaiting_payment` requires the same four Phase 1 `customer_profiles`
fields (current role, employment type, industry, years of experience)
that stay optional on the regular profile page -- Phase 5 adds a
booking-specific completeness *gate*, not a schema or Phase 1 behavior
change. Booking intake (discussion topic, additional context, optional
materials to review) is its own table, one row per booking, never merged
into the permanent customer profile.

**Security model:** every mutation (`create_booking_hold`, `save_
booking_intake`, `advance_booking_to_awaiting_payment`) is `SECURITY
DEFINER`, `authenticated`-only (verified live: `anon` cannot execute any
of them, and cannot `SELECT` from `bookings`/`booking_intake` at all --
both privileges were explicitly revoked in `033`), and resolves the
caller's identity from `auth.uid()` internally -- never from a
client-supplied customer/expert ID. A non-owner's attempt to read,
advance, or add intake to another customer's booking returns the same
"Booking not found" either way (verified live), never revealing whether
the reference exists. `get_bookable_slots()` is the one new public
(`anon`-reachable) function, returning only `(start_at, end_at,
expert_timezone)` for a published expert -- the resulting Security
Advisor WARN-level findings for `get_bookable_slots` and the four
`authenticated`-only mutation functions are documented, audited
findings, exactly the same class already accepted for every other
`SECURITY DEFINER` function in this project (see the completion report
delivered with this milestone for the full per-function audit) -- not
something a future phase needs to "fix."

## Manual Payment (Phase 6)

**The only path to `confirmed`:** Phase 5 ends every booking at
`awaiting_payment`. Phase 6 adds exactly one way forward from there —
manual bank transfer, admin-verified — and `booking_status = 'confirmed'`
is unreachable through any other code path in this codebase. A customer
can never self-confirm; an admin's `verify_manual_payment()` call is the
only write.

**Payment method policy:** Phase 6 does not hard-wire manual payment to a
price threshold (e.g. "only above 300,000 ETB") — that is a future,
server-side policy decision, not yet implemented. For this milestone,
manual bank transfer is simply the one available method for every
`awaiting_payment` booking.

**Reusing the Phase 5 hold column, not a second one:** a bank transfer
can take far longer than Phase 5's 15-minute short hold. Rather than add
a competing `manual_payment_expires_at` column, `submit_manual_payment()`
extends the *same* `bookings.hold_expires_at` Phase 5 already uses to
`now() + manual_payment_verification_hold_hours()` (24 hours). Every
slot-blocking mechanism from Phase 5 — the two GiST exclusion constraints
and `get_bookable_slots()`'s active-booking subtraction — already
respects that column for `awaiting_payment` bookings, so the reserved
slot correctly stays blocked for the whole verification window with zero
changes to Phase 5's schema or slot-derivation logic. Nothing is extended
merely by *visiting* the payment page — only an actual successful
submission reaches that `UPDATE`. On admin verification,
`hold_expires_at` is cleared to `null`: a confirmed booking is a real
appointment, not a hold, though the exclusion constraints continue to
block overlapping time for it regardless (they key on `booking_status`,
not `hold_expires_at`).

**One `payments` row per submission attempt, not one per booking:**
`payments` is a history table. A rejected attempt is never deleted or
overwritten — a resubmission creates a *new* row — so admin/support/audit
context from every attempt survives. Exactly one `pending_verification`
row may exist per booking at a time, enforced by a partial unique index
(`payments_one_pending_per_booking`); a double-clicked submit resolves to
the same existing pending row instead of erroring or duplicating (live
concurrency-tested: two near-simultaneous `submit_manual_payment()` calls
for the same booking, both returned the identical payment id, exactly one
row existed afterward).

**Amount mismatch is flagged, never auto-resolved:** `expected_amount`
(server snapshot of `bookings.base_price` at submission time) and
`amount_paid` (customer-entered) are stored as two separate columns.
Submission always succeeds regardless of whether they match — the admin
payment-detail page visibly flags a mismatch; nothing here ever
auto-confirms or auto-rejects based on the numbers alone.

**Bank details:** centralized in `lib/payment/bankConfig.ts`, read from
`PIVOTROOM_BANK_*` environment variables (server-only, no
`NEXT_PUBLIC_` prefix) with clearly-labeled demo fallbacks so the app
works out of the box in this demo project — never hard-coded in a React
component.

**Security, live-tested:** `anon` can execute none of
`submit_manual_payment`/`verify_manual_payment`/`reject_manual_payment`
and cannot `SELECT` `payments` at all. A non-owner cannot read another
customer's payment or submit against their booking (`Booking not found`
either way). A non-admin authenticated user calling
`verify_manual_payment`/`reject_manual_payment` gets `Not authorized`. A
second admin action against a payment that already moved on (verified or
rejected) fails cleanly with "This payment is no longer pending
verification" rather than silently re-applying — verified live by
attempting `reject_manual_payment` and a duplicate `verify_manual_payment`
against an already-verified payment. An expired booking (`hold_expires_at`
already passed, verified against a real stale booking left over from
manual browser testing) cannot receive a payment submission at all.
Storage RLS for `manual-payment-receipts` was verified live across all
four roles (owner, a different customer, admin, anon) with the expected
result in every case.

## Customer & Expert Session Dashboards (Phase 7)

**No new tables, one additive migration:** Phase 7 reads exclusively from
`bookings`/`booking_intake`/`payments`/`profiles`/`customer_profiles`/
`expert_profiles`, all already in place. The only database change is
`039_expert_session_access.sql` — see "Database" above for exactly what
it adds. Migrations `001`-`038` are untouched.

**Customer routes** (`/dashboard`, `/dashboard/sessions`,
`/dashboard/sessions/[reference]`, `/dashboard/payments`; `/dashboard/
profile` already existed and now carries the same nav): a customer sees
every one of their own bookings, in every state — `bookings_select_own`
(`033`) already granted this, Phase 7 adds no new customer-facing RLS at
all. The overview fetches only the next confirmed session and the single
most relevant actionable pending booking (`getDashboardOverview`,
`lib/dashboard/data.ts`), never the full history. My Sessions groups into
Upcoming/Pending/Past, computed entirely from a derived, presentation-only
state (`types/session.ts`'s `deriveSessionState`) that combines
`booking_status` with the latest payment's `payment_status` into one of:
Time Reserved, Awaiting Payment, Payment Verification Pending, Payment
Needs Attention, Confirmed, Completed, Cancelled, Expired — the raw
`booking_status`/`payment_status` values are never shown to a customer.
A held/awaiting_payment booking whose `hold_expires_at` has already
passed (there is no cron — see Phase 5/6) is treated as Expired for
display even before the next real mutation flips the stored value,
matching the same effective-expiry check the booking journey already
used. Session detail never invents a meeting URL or address — Phase 7
builds no Calendar/Meet/Zoom integration and no in-person location field,
so it shows a plain "will be provided before your session" note instead.

**Expert routes** (`/expert/dashboard`, `/expert/sessions`, `/expert/
sessions/[reference]` — new, and distinct from `/expert/application/*`,
which is applying to become an expert, not viewing booked sessions; a
separate `ExpertOperationsNav` component exists specifically because
`ExpertApplicationNav`'s own "Sessions" link already means something else
entirely, session *pricing*): an expert sees ONLY their own `confirmed`/
`completed` bookings — enforced by `bookings_select_own_expert` (`039`)
in the RLS predicate itself, not by filtering in application code, so a
held/awaiting_payment/expired booking with this expert is invisible at
the database level even to a direct query. Eligibility for these routes
is `requireApprovedExpertPage()` (moved to `lib/expert/auth.ts` and
generalized to take the current path, so the login/become-an-expert
redirect always points back at whichever operational page was requested,
not a value hardcoded to `/expert/availability`) — gated on
`expert_profiles.application_status = 'approved'`, never
`profiles.role`, which stays `'customer'` even for a published expert
(unchanged since Phase 2). The one new customer-data read an expert gets
— name, role, employment type, company, industry, years of experience,
LinkedIn, for session preparation — goes exclusively through
`get_customer_context_for_booking()` (`039`); there is still no broad
`SELECT` grant on `customer_profiles`/`profiles` for any expert, and this
function never returns email, phone, payment info, receipt, or
transaction reference. `/expert/availability` (Phase 4) now renders the
same `ExpertOperationsNav` for a consistent operational area, with no
behavior change.

**Dual identity:** the same `auth.users`/`profiles` row can be a customer
(their own bookings) and a published expert (bookings made with them) at
once, with zero role-switching UI — `/dashboard/sessions` and `/expert/
sessions` are simply two independent queries against the same table,
each scoped by its own RLS policy (`bookings_select_own` vs. `bookings_
select_own_expert`); both apply to the same row set whenever both are
true for a given booking, with no conflict. Verified live: temporarily
pointing a real confirmed/awaiting_payment booking's `customer_id` at a
second account (the demo project's only two real users otherwise share
one identity for both roles) confirmed the expert-side policy shows
exactly the confirmed booking and nothing else, `get_customer_context_
for_booking` returns data only for that same confirmed booking and empty
rows for the awaiting_payment one, `booking_intake_select_expert` follows
the identical gate, and a genuine stranger UUID (no `profiles`/`expert_
profiles` row at all) gets zero rows from every one of these paths. Data
was restored to its original state immediately after testing.

**Timezone display:** booking timestamps stay UTC in the database,
unchanged (Phase 5). Every customer-facing display now passes
`booking.customer_timezone` (falling back to UTC for the rare
pre-Phase-5-capture null) and every expert-facing display passes
`booking.expert_timezone` explicitly to `Intl`/`toLocaleString`
(`lib/dashboard/presentation.ts`'s `formatSessionDateTime` and `lib/
expert/presentation.ts`'s `formatExpertSessionDateTime`) — a Server
Component that omits an explicit `timeZone` renders in the *server's*
runtime zone, not the visiting browser's, unlike a `"use client"`
component. This was also a latent bug in the already-shipped Phase 6
confirmed-booking display (`app/booking/[reference]/payment/page.tsx`),
fixed here while touching the same concern.

**Admin routes** (`/admin/bookings`, `/admin/bookings/[reference]` —
new): a minimal support view over every booking, reusing the existing
`is_admin()`-gated `bookings_select_admin`/`booking_intake_select_admin`
policies from `033` — no new RLS was needed for admin. Deliberately kept
separate from `/admin/payments` (Phase 6), connected only by navigation
and a per-row link into the payment detail page — this phase does not
rebuild or merge the two.

**Ownership failures are 404s, not 403s,** everywhere in Phase 7,
matching every earlier phase's posture: a session reference belonging to
someone else, or a booking that doesn't exist at all, are indistinguishable
responses.

**Browser-test repair (migration 040):** three real bugs, all around
dual-identity accounts (one person who is both a customer and a published
expert), found by actually clicking through the shipped Phase 7 UI rather
than only live SQL testing:

1. *"Unknown Expert" on the customer dashboard.* The original expert
   resolution went through the PUBLIC directory RPC pair (`get_expert_
   slug_for_booking` + `get_expert_profile_public`), which intentionally
   returns nothing for a non-published expert -- correct for `/experts`,
   wrong for an existing booking, which must keep showing its expert
   regardless of that expert's current publish state. Fixed with a new
   booking-ownership-gated function, `get_expert_context_for_booking()`
   (040), plus a matching storage policy for the photo.
2. *Expert dashboard showing the wrong identity* and 3. *an
   awaiting_payment booking visible to the expert* were the same root
   cause, not two bugs: `lib/expert/sessions.ts`'s three reads
   (`getExpertSessions`/`getExpertNextSession`/`getExpertSessionDetail`)
   ran a bare `select *` against `bookings`, trusting `bookings_select_
   own_expert` (039) alone to scope the result. Permissive RLS policies
   are OR'd together, and `bookings_select_own` (033, no status filter at
   all) is *also* permissive for the same caller whenever they happen to
   be the CUSTOMER on some other booking -- exactly the dual-identity
   case. Fixed by adding explicit `expert_profile_id = <this expert's own
   id>` and `booking_status IN ('confirmed','completed')` filters in
   application code, in addition to (never instead of) RLS; the detail
   read additionally re-verifies both conditions again after the fetch,
   returning `notFound()` on any mismatch rather than trusting the row
   RLS let through. The identical defense-in-depth filter was added to
   the customer-side reads in `lib/dashboard/data.ts` (explicit
   `customer_id = userId` everywhere) and, as the same vulnerability
   class, to the Phase 5/6 `/booking/[reference]` and `/booking/
   [reference]/payment` pages (an explicit `booking.customer_id ===
   user.id` re-check after the RLS-scoped fetch).

Live-tested against PIVOTROOM-DEMO with two genuinely distinct real
accounts (not a temporarily-edited single dual-identity row this time):
an awaiting_payment booking is visible on its owner's customer dashboard
and absent from every expert query; a confirmed booking is visible on its
expert's `/expert/sessions` and correctly resolves the actual customer's
name, never the expert's own; a customer's booking with a *different*
expert_profile_id is absent from the first expert's session list; and
`get_expert_context_for_booking()` keeps resolving the correct expert
even after that expert was temporarily suspended, confirmed via both the
function directly and the storage photo policy. All temporary test data
was restored to its original state immediately after.

## Pre-Next-Phase Repair (auth nav + payment reservation lifecycle + availability caching)

Three unrelated real browser-test bugs, fixed before starting any further
phase. One new migration (`041_reservation_release_and_grace.sql`);
`001`-`040` untouched.

**1. Logged-in home page still showed Login/Sign Up.** Root cause: `/`
(and `/experts`, `/experts/[slug]`, `/become-an-expert`) had ZERO
server-side auth awareness and, because nothing in their render path read
`cookies()`/`headers()`/any Request-time API, Next.js fully **statically
prerendered** them at build time -- confirmed by the build output itself
(`○ /` before this fix). A statically prerendered page renders once, ever;
it cannot reflect a visitor's session no matter what client-side auth
state exists. This was never a "stale client state" bug. Fixed by moving
these four routes into a new `app/(public)/` route group (a route group's
parens are stripped from the URL, so none of these paths changed) wrapped
in a new `PublicHeader` Server Component that calls
`supabase.auth.getUser()` -- reading cookies() there opts the whole group
out of static rendering (confirmed: these routes are now `ƒ` /
server-rendered in the build output), so every request genuinely
reflects that request's session. `PublicHeader` shows Log In/Sign Up when
logged out; Dashboard (+ Expert Dashboard, only if
`expert_profiles.application_status = 'approved'` for that account) + Log
Out when logged in -- no role-switching UI, since a dual-identity account
gets both links at once. The home page's own hero CTAs are equally
auth-aware (Browse Experts/Go to Dashboard instead of Sign Up/Log In).
Being a pure Server Component with no client-rendered placeholder, there
is no hydration mismatch to cause flicker.

**2 & 3. Rejected payment held its slot indefinitely.** Previously,
`reject_manual_payment()` (038) flipped the payment to `rejected` but
never touched `bookings.hold_expires_at` -- the booking kept whatever was
left of the *original* 24-hour submission-time verification window (set
by `submit_manual_payment()`), with no visible countdown and no release
path. Fixed with a new named policy constant,
`payment_rejection_grace_minutes()` (120 minutes for V1, mirrored as
`PAYMENT_REJECTION_GRACE_MINUTES` in `types/payment.ts`), and
`reject_manual_payment()` redefined (`create or replace`, 038's own file
untouched) to additionally set a **fresh** `hold_expires_at = now() +
120 minutes` at the moment of rejection -- replacing whatever was left of
the original window, never extending it. `booking_status` still stays
`awaiting_payment` so the customer can resubmit (unchanged spec section
24 behavior).

No changes were needed to `submit_manual_payment()`, `create_booking_hold()`,
or `get_bookable_slots()`: all three already operate generically on
`hold_expires_at`/`booking_status` regardless of *why* a hold exists, so
the rejection-grace window already got the exact same lazy-expiry
treatment (a stale row is flipped to `expired` the next time
`create_booking_hold`/`submit_manual_payment` touches that expert or
customer -- no cron) and the exact same "resubmission extends the hold to
the full manual-verification window" behavior the original Phase 5/6
holds already had, for free.

**Customer release** (`release_booking_reservation()`, 041): self-service
abandonment of the caller's own `held`/`awaiting_payment` (never
`confirmed`) booking. Re-derives `customer_id` from `auth.uid()` every
call; a booking that isn't the caller's own resolves to the same "Booking
not found" as one that doesn't exist. Sets `booking_status = 'expired'`
and `hold_expires_at = now()` immediately -- the slot is bookable again
right away, not after waiting out any hold. Surfaced as a "Release This
Time" button (`components/booking/ReleaseTimeButton.tsx`) on
`/booking/[reference]` (held) and every `awaiting_payment` state of
`/booking/[reference]/payment` (submitted/pending, no payment yet, and
rejected) -- confirmed via Pivotroom's own `ConfirmDialog` (extended with
an optional `cancelLabel` prop so this flow can say "Keep Reservation" /
"Release Time" instead of the generic "Cancel"), never
`window.confirm()`.

**Admin release** (`admin_release_booking_reservation()`, 041): same
effect, gated on `is_admin()` instead of ownership, for a stuck/rejected
reservation an admin knows shouldn't be retried. Surfaced as a "Release
Reservation" button on `/admin/bookings/[reference]`, shown only for
`held`/`awaiting_payment` bookings, never a confirmed one. Neither
release function touches payment history.

**Rejection countdown** (`components/booking/HoldCountdown.tsx`): a
client-side ticker computed from the booking's real `hold_expires_at`,
purely decorative -- the countdown reaching zero grants nothing by
itself; only the database's own `hold_expires_at` check (inside
`submit_manual_payment`/`create_booking_hold`) is authoritative.

**Resubmission** (spec section 8, no code change needed -- see above):
resubmitting before the grace window closes calls the same, unmodified
`submit_manual_payment()`, which unconditionally sets `hold_expires_at =
now() + manual_payment_verification_hold_hours()` (24h) on success --
correctly replacing the 120-minute rejection-grace deadline with the
full verification window, exactly as spec section 8 requires. Live-
verified against a real reject -> resubmit cycle that happened during
this repair's own testing window (payment history timestamps + the
booking's resulting `hold_expires_at` matched exactly).

**No infinite reservation** (spec section 11): every unconfirmed state
(`held`, `awaiting_payment` with no payment / pending_verification /
rejected) now has a finite `hold_expires_at` that every relevant function
already respects, or an explicit customer/admin release path. Only
`confirmed` blocks without an hold expiry, by design.

**Live-tested against PIVOTROOM-DEMO:**
- Security (spec section 23): a customer could not release another
  customer's booking (`release_booking_reservation` on a booking they
  don't own -> "Booking not found"); could not release their own
  *confirmed* booking (-> "This booking can no longer be released"); a
  non-admin could not call `admin_release_booking_reservation` (-> "Not
  authorized"). `anon` has no execute grant on any of the three new/
  redefined functions (confirmed via `pg_proc`/`has_function_privilege`).
- A real customer successfully released their own `held` booking via
  `release_booking_reservation` -- `booking_status` flipped to `expired`
  and `hold_expires_at` to the release moment, confirmed by re-querying
  the row afterward.
- `payment_rejection_grace_minutes()` returns `120` live.

**Availability disappearing after navigating into the booking flow and
back.** Diagnosed, not guessed, per the explicit repro steps: a live
before/after database trace against a real expert's one-off availability
(2 rows) and monthly rules (1 row) confirmed **zero rows changed** after
calling `get_bookable_slots()` exactly as the public booking flow does
(the same call `/book/[slug]` makes) -- both the availability tables and
the count of new `bookings` rows were byte-for-byte identical before and
after. Reading every function in the call chain
(`get_bookable_slots`/`expert_merged_windows_for_date`/
`expert_all_raw_windows_for_date`) confirms there is no `insert`/`update`/
`delete` statement anywhere in it -- viewing the booking route cannot
mutate availability or create a hold at the database level, full stop.

The actual cause was the browser's **Client Cache** (Next.js App Router
glossary: "Pages are not cached by default but are reused during browser
back/forward navigation") -- confirmed directly from this project's own
bundled docs (`node_modules/next/dist/docs`, since this Next.js version
carries real breaking changes from training-data Next.js, per this
repo's own `AGENTS.md`). `staleTimes` explicitly does not change this
behavior ("This doesn't change back/forward caching behavior"), so
neither that config knob nor `export const dynamic = "force-dynamic"` (a
server rendering-mode directive, irrelevant to a client-side cache) can
fix it on their own. This project does not enable `cacheComponents`
(unset in `next.config.ts`), so the App Router does not preserve mounted
component instances via React's `<Activity>` the way it would with Cache
Components enabled (`preserving-ui-state.md`: "This guide assumes Cache
Components is enabled... Before Cache Components, preserving page-level
state across navigations required workarounds") -- meaning a
back-navigation in this project's mode genuinely remounts the page's
client component tree from the (possibly stale) cached RSC payload,
rather than resuming a frozen one. That's what makes the fix reliable:
`router.refresh()` -- documented as one of the few operations that
"clears the Client Cache for the current route" -- mounted as a tiny,
always-present Client Component (`components/layout/
RouterRefreshOnMount.tsx`) on `/expert/availability` and `/book/[slug]`,
whose effect genuinely fires on every mount in this project's rendering
mode, including one restored via the browser's back button. `export const
dynamic = "force-dynamic"` was also added to both routes for explicit
documentation of intent, though it is not itself what fixes this
particular bug.

**Availability vs. bookable slots (spec sections 16-17):** already
correctly separate, by construction, not a new fix -- confirmed by
re-reading the two data paths. `/expert/availability`'s editor
(`lib/availability/data.ts`) reads `expert_monthly_availability_rules`/
`expert_availability_overrides`/`expert_one_off_availability` directly,
with zero booking-subtraction logic anywhere in that file.
`get_bookable_slots()` is a fully separate function that derives raw
availability and THEN subtracts active bookings/holds -- the editor can
never show reduced availability because of an active hold; there is no
code path connecting the two. The "show Reserved rather than a
misleading No availability" copy nuance (also spec section 17) is left
as a deliberately deferred, explained future UX enhancement: it would
need a new signal ("does this month have ANY raw availability at all,
independent of bookings") that no current function returns, and building
one was judged unnecessary scope for what the spec itself flagged as
"where useful," not a defect.

## E2E Test Suite (Playwright)

Full-system browser E2E automation lives in `e2e/` (Playwright). See
`e2e/README.md` for the complete guide -- environment variables, npm
scripts (`test:e2e`, `test:e2e:headed`, `test:e2e:auth`,
`test:e2e:availability`, `test:e2e:booking`, `test:e2e:payments`,
`test:e2e:dashboards`, `test:e2e:security`), the fixture-account model
(`test_customer_a/b`, `test_expert_a/b`, `test_admin`,
`test_dual_identity` -- deterministic, idempotently provisioned via the
Supabase service-role client, never hardcoded passwords), and the
time-based testing strategy (deterministic backdating of
`hold_expires_at` via the service-role client instead of adding
env-configurable short durations to production SQL policy-constant
functions -- see that file for the full rationale).

8 spec files, 69 test cases across desktop/tablet/mobile viewports,
covering: auth-aware public nav + route protection (`auth-nav.spec.ts`),
the full expert application wizard through admin approve/publish
(`expert-application.spec.ts`), availability persistence including the
back-navigation regression (`availability.spec.ts`), the booking hold
lifecycle including double-booking concurrency
(`booking.spec.ts`), manual payment verify/reject/grace-expiry
(`payments.spec.ts`), dashboard visibility and the
RLS-OR-combination-leak regression across customer/expert/admin/
dual-identity roles (`dashboards.spec.ts`), direct-object-reference and
raw-error-leakage checks (`security.spec.ts`), and structural
mobile/tablet/desktop layout checks (`responsive.spec.ts`).

**Execution note:** this suite was authored against this project's real
routes, component labels, and server actions, and `npx playwright test
--list` confirms all 69 tests parse correctly against a real
`next build`, but it has not yet been run end-to-end against a live
Supabase connection (see `e2e/README.md`'s "Execution status" for why,
in the environment where it was written). Treat it as real, ready
infrastructure for CI or a developer machine with normal network access,
not yet a substitute for the live SQL-based verification documented
elsewhere in this README for each phase.

## Full System Regression + Security + E2E Audit (Phase 1 → Pre-Next-Phase Repair)

A complete re-verification pass across every phase above, run against
PIVOTROOM-DEMO via live SQL impersonation (`SET ROLE authenticated` +
`request.jwt.claims`) rather than assuming prior phases' own
at-the-time testing still holds. Covered: full SECURITY DEFINER audit
(30 functions), full RLS policy audit (14 tables + both storage
buckets), and live regression of the auth/role-escalation boundary, the
Phase 2/3 application+review state machine (including a live
demonstration that self-approval is blocked), Phase 4 availability
limits, Phase 5 booking hold/overlap/price-snapshot, Phase 6 payment
submission/verify/reject/grace-expiry, and Phase 7 dashboard visibility
-- including a live, first-principles demonstration of the exact
RLS-OR-combination leak class the Phase 7 browser-test repair fixed
(a bare, unfiltered query as a dual-identity account provably leaks
customer-side bookings into an "expert view" through RLS alone; the
app's explicit `expert_profile_id` + `booking_status` filters correctly
close it). Also set up this project's first Playwright E2E suite (see
above). One MEDIUM-severity, non-security finding surfaced (admin
booking list doesn't apply the same hold-expiry-aware status correction
`lib/dashboard/data.ts` already has) and one LOW-severity bug in the new
E2E fixture code itself (invalid enum values, fixed same-session). No
CRITICAL or HIGH findings anywhere in the system. Full matrix and
verdict delivered as this task's completion report rather than
duplicated here.

**Final Phase 7 polish fix (post-audit):** `getAdminBookingList()`
(`lib/booking/data.ts`) now uses the same hold-expiry-aware effective
status the customer/expert dashboards already apply, instead of the raw
`booking_status` column. A new `effectiveBookingStatus()` helper reuses
the existing `isHoldExpired()` check (now widened to accept a minimal
`Pick<Booking, "booking_status" | "hold_expires_at">` rather than a full
row) -- there is still exactly one definition of "expired" in the
codebase, not a second one. A held/awaiting_payment reservation whose
`hold_expires_at` has already passed now correctly shows under
"Expired" in `/admin/bookings`, in both its tab filter and its displayed
status pill, instead of lingering under "Held"/"Awaiting Payment" until
some unrelated action happens to flip the row. Confirmed/completed/
cancelled bookings are unaffected. Covered by 4 new Playwright cases in
`e2e/specs/dashboards.spec.ts` ("Admin booking list: hold-expiry-aware
status") and verified live against PIVOTROOM-DEMO with a purpose-built
fixture set. No migration needed -- read-side query fix only.

## Chapa Payment Integration (Phase 8)

A second payment method alongside Phase 6's manual bank transfer --
manual is unchanged and still fully supported; Chapa is additive, not a
replacement. Both methods write into the same generic `payments` table
(migration 036's own comments already anticipated this); there is no
parallel `chapa_*` schema.

**Flow:** booking `awaiting_payment` -> customer picks "Pay with Chapa"
-> `create_chapa_payment_attempt()` (042) resolves the customer/amount/
currency server-side from the booking itself (never trusts a client-
supplied amount), generates a unique `PR-CH-XXXXXXXX` tx_ref
(`generate_chapa_tx_ref()`), inserts a `payment_method='chapa'` row with
`payment_status='initiated'` **before** any HTTP call to Chapa, and
extends `hold_expires_at` to `now() + chapa_checkout_hold_minutes()` (30
min V1 default, policy-constant function, same no-cron lazy-expiry
pattern as every other hold in this codebase) -> the server action calls
Chapa's initialize API and redirects the browser to Chapa's own returned
`checkout_url` (never a URL the app constructs) -> customer pays -> both
Chapa's webhook (`/api/payments/chapa/webhook`) and the return route
(`/booking/[reference]/payment/chapa/return`) call the exact same shared
`verifyAndFinalizeChapaTransaction()` (`lib/chapa/verify.ts`), which
always calls Chapa's own Verify Transaction API itself -- a webhook/
callback/return payload's own `status` field is **never** treated as
proof -- then hands the freshly-verified facts to `finalize_chapa_payment()`
(042/043, `service_role`-only) for the actual atomic state transition.

**Safety properties, all live-verified against PIVOTROOM-DEMO:**
- **Idempotent + race-safe:** `finalize_chapa_payment()` locks the payment
  row (`FOR UPDATE`) and short-circuits on an already-terminal state
  (`verified`/`failed`/`requires_review`) -- the same successful webhook
  delivered 1 or 10 times, or a callback/webhook race, converges on
  exactly one transition. Verified live: repeated finalize calls for the
  same tx_ref after a successful confirm return `newly_finalized: false`
  with no further mutation.
- **Never trusts partial matches:** amount is compared as `numeric`, not
  floating point; currency must match exactly; and (added in migration
  043, after live testing showed the gap) Chapa's own reported tx_ref, if
  present in the verify response, is compared against the local row's
  `provider_tx_ref` -- any mismatch (amount, currency, or tx_ref) routes
  to `requires_review`, never a silent confirm. Live-verified for all
  three mismatch types independently.
- **Critical edge case -- late success after hold expiry:** if a Chapa
  checkout's 30-minute hold has already elapsed (customer abandoned
  checkout, slot may since be available to someone else) and Chapa THEN
  reports a genuinely successful, amount/currency-matched payment,
  `finalize_chapa_payment()` re-checks booking eligibility
  (`booking_status = 'awaiting_payment'` AND hold still valid) inside the
  same locked transaction immediately before confirming. If no longer
  eligible, it moves the payment to `requires_review` with `verified_at`
  set -- never silently confirms (no double booking) and never discards
  the evidence that Chapa took the customer's money. Live-verified: a
  backdated hold + a later `success` verification produced
  `requires_review`, booking stayed `awaiting_payment`, and
  `verified_at`/`provider_reference` were both preserved.
- **RLS/grants (live-verified):** a customer sees only their own Chapa
  payment rows (never another customer's, by id or by tx_ref); no
  `UPDATE` grant on `payments` exists for `authenticated` at all, so a
  customer cannot self-verify, forge `expected_amount`, or rewrite
  `provider_tx_ref` directly; `finalize_chapa_payment()` is granted to
  `service_role` only and returns `permission denied` for `authenticated`
  and `anon`; `chapa_checkout_hold_minutes()`/`generate_chapa_tx_ref()`
  are similarly locked to internal use.
- **Retry/method-switching:** a failed/abandoned Chapa attempt never
  blocks a retry -- a fresh `create_chapa_payment_attempt()` call
  generates a brand-new tx_ref (the old one is kept, untouched, for
  audit); a partial unique index (`payments_one_active_chapa_per_booking`)
  makes "at most one active Chapa attempt per booking" a database-level
  guarantee, not just an application check, so a double-clicked "Pay with
  Chapa" reuses the existing attempt instead of creating a second one.

**Key files:** `supabase/migrations/042_chapa_payments.sql` (schema +
`create_chapa_payment_attempt`/`mark_own_chapa_payment_failed`/
`finalize_chapa_payment`), `043_chapa_verified_tx_ref_check.sql` (adds the
tx_ref-mismatch check to `finalize_chapa_payment`), `lib/chapa/*`
(provider abstraction: `client.ts` interface, `real.ts` the actual HTTP
client, `mock.ts`/`mockControl.ts` the test double, `factory.ts` the
`CHAPA_MODE`-driven switch, `config.ts`, `signature.ts` webhook HMAC
verification, `verify.ts` the shared verify+finalize path),
`lib/supabase/service.ts` (first use of `SUPABASE_SERVICE_ROLE_KEY` by
app code -- webhook/return-route code has no user session to authenticate
as), `lib/payment/chapaActions.ts`, `components/payment/ChapaPayButton.tsx`,
`app/booking/[reference]/payment/chapa/return/page.tsx`,
`app/api/payments/chapa/webhook/route.ts`,
`app/api/test/chapa-mock/*` (404 outside `CHAPA_MODE=mock`, never
reachable in production).

**Testing:** `e2e/specs/chapa.spec.ts` covers the mock success/failed/
pending/amount-mismatch/currency-mismatch/wrong-tx_ref paths, webhook
signature rejection, webhook idempotency, a callback/webhook race, and
the abandoned-checkout + late-success-after-expiry edge case, all against
`MockChapaClient` (`CHAPA_MODE=mock`, see `npm run test:e2e:chapa` and
`e2e/README.md`) -- like the rest of this suite, written but not executed
in this environment (no network access to run `next dev`/Supabase from
this sandbox). The substantive verification came from live SQL testing
against PIVOTROOM-DEMO (the same `SET ROLE authenticated` +
`request.jwt.claims` technique used throughout this project), covering
every scenario above plus a manual-payment regression pass (submit,
duplicate-submission idempotency, verify, atomic booking confirmation,
manual-required-fields constraint) confirming migrations 042/043 did not
disturb Phase 6. Security Advisor after both migrations shows only
pre-existing WARN-level findings (no CRITICAL/HIGH); `finalize_chapa_payment`
correctly does not appear in either "callable by anon/authenticated"
finding. `tsc --noEmit`, `eslint .`, and `next build` all pass.

**PENDING (not executed, reported honestly):** a real Chapa test-mode
smoke check (an actual test-mode API key, a real initialize + checkout +
webhook delivery against `api.chapa.co`) was not run -- this project has
no real Chapa credential, and this sandbox's network egress to
`developer.chapa.co` is policy-blocked (its own API host, `api.chapa.co`,
was not independently confirmed reachable either). The webhook signature
scheme (`x-chapa-signature`, HMAC-SHA256 over the raw body) was
cross-referenced via a third-party community SDK's documentation, not
Chapa's own current docs directly, for the same reason -- re-verify
against the current official docs before enabling live mode.

**Before going live, configure in the Chapa merchant dashboard:**
webhook URL (`https://<your-domain>/api/payments/chapa/webhook`) and its
signing secret (matching `CHAPA_WEBHOOK_SECRET`), the live secret key
(`CHAPA_SECRET_KEY`, no `CHASECK_TEST-` prefix), and confirm the
return/callback domain matches `NEXT_PUBLIC_APP_URL`. None of this
happens automatically -- see `.env.example` for every Chapa-related
variable.

**Explicitly out of scope for Phase 8** (per this phase's own spec, not
carried into it): refunds, Chapa payouts, expert payouts, platform
commission/settlement, an expert earnings dashboard, VAT/tax calculation,
referral payouts, Google Calendar/Meet, email/WhatsApp notifications,
rescheduling, cancellation, reviews, ratings, and any admin "mark Chapa
paid manually" action (Chapa success is only ever established via the
provider's own Verify Transaction API; an exceptional manual-resolution
action for a `requires_review` payment was deliberately not built).

## Transactional Notifications + Google Calendar + Google Meet (Phase 9)

Notifications and Calendar/Meet are **side effects** of booking
confirmation, never a dependency of it: payment success -> booking
`confirmed` is unchanged and succeeds independently of email/Calendar/Meet
delivery; a Calendar or email failure never rolls back a confirmed
booking, only marks that one side effect failed and retries it. Booking,
payment, and availability remain the sole source of truth, exactly as
before.

**Architecture -- a durable outbox, not a bigger transaction.** The
moment a booking is confirmed (inside `verify_manual_payment()` or
`finalize_chapa_payment()`, both already one atomic transaction each),
that same transaction also inserts rows into a new `integration_jobs`
table via `register_booking_confirmation_jobs()` -- a plain `INSERT`, not
an external call, so it's safe to run inside the existing transaction.
The actual external calls (Resend, Google) happen afterward, from a
separate worker invoked over HTTP, never inside a DB transaction. Both
confirmation paths call the exact same registration function -- one
booking-confirmation lifecycle, not two parallel integrations; live-
verified that `finalize_chapa_payment()` (Chapa) and `verify_manual_payment()`
(manual) each register the identical 7-job set (3 immediate + 2 reminder
offsets x customer/expert) for a booking whose session is far enough out
for both reminder windows to still be in the future.

**Idempotency -- one mechanism, everywhere.** `integration_jobs.dedupe_key`
carries a single unique index; every registration insert uses
`ON CONFLICT (dedupe_key) DO NOTHING`. Running confirmation twice, or
re-running the worker after everything already completed, produces zero
duplicate rows, calendar events, Meet rooms, or emails -- live-verified:
calling `register_booking_confirmation_jobs()` twice for the same booking
left exactly 7 rows, not 14. The Google Calendar handler adds a second,
independent layer on top: it checks `bookings.calendar_event_id` before
calling Google at all, so an already-synced booking short-circuits
without a network call; Google's own Calendar API additionally receives a
stable `conferenceData.createRequest.requestId` (the booking reference)
so a retried request after a timeout can't create a second event/Meet on
Google's side either.

**Job types (all in one `integration_jobs` table, deliberately not a
family of `email_logs`/`notification_jobs`/`calendar_jobs` tables):**
`booking_confirmation_email_customer`, `booking_confirmation_email_expert`,
`calendar_create`, `session_reminder_customer`, `session_reminder_expert`,
`payment_rejected_email`. Each row tracks `status`
(`pending`/`processing`/`completed`/`failed`), `attempt_count`,
`scheduled_for`, and a sanitized `last_error` (never a raw provider
error, access token, or auth header).

**Reminders -- computed once, not scanned for.** `session_reminder_offsets_minutes()`
(policy-constant function, `{1440, 60}` = 24h/1h) is read at confirmation
time; each offset's fire time is `booking.start_at - offset`. Any offset
whose fire time has already passed is skipped entirely -- a booking
confirmed 3 hours before its start gets only the 1h reminder, never a
nonsensical immediate "24h" one; a booking confirmed 20 minutes before
its start gets no reminders at all. Live-verified both edge cases exactly
as described. The same generic worker later picks up reminder jobs when
their (future) `scheduled_for` arrives -- no second "scan for due
reminders" job type.

**Retry policy:** capped backoff (`BACKOFF_MINUTES = [1, 5, 30, 120]`
indexed by `attempt_count`), `integration_max_attempts()` = 5. After
exhaustion a job becomes permanently `failed` and is visible (with its
sanitized error) on `/admin/bookings/[reference]`, where an admin can
retry it via `admin_retry_integration_job()` -- admin-only
(`is_admin()`-checked, live-verified: rejected for a non-admin caller
with `42501`), and only ever moves a genuinely `failed` job back to
`pending` (a `pending`/`processing`/`completed` job is never touched, so
retry can't force a second email/event for a job that already succeeded).

**Google Calendar strategy -- one Pivotroom-owned organizer account, not
per-expert OAuth.** A single Google account, authorized once via a
one-time OAuth consent flow (`GOOGLE_REFRESH_TOKEN`), creates every
booking's Calendar event and invites both the customer and the expert as
attendees. Rejected alternatives: a service account + Workspace
domain-wide delegation (needs Workspace admin access and only matters
when impersonating *other* users -- Phase 9 never does, since there's
exactly one organizer) and per-expert OAuth (needs a whole in-app
"Connect your Google Calendar" flow + callback security work for zero V1
benefit when nobody's own calendar is actually being read). Online
sessions request a Google Meet link via
`conferenceData.createRequest`/`conferenceDataVersion=1`; in-person
bookings omit that parameter entirely, so there is no code path that
could ever produce a Meet link for one. `calendar_event_id`,
`calendar_meeting_url`, `calendar_sync_status`
(`not_synced`/`pending`/`synced`/`failed`), and `calendar_synced_at` live
directly on `bookings` (migration 044) -- read access rides the existing
`bookings` RLS policies, no new table or new RLS needed for the
dashboards.

**Booking confirmation emails:** customer gets expert name, date/time in
*their own* timezone, duration, format, booking reference, the Meet link
if already synced (else "Meeting details are being prepared."), and a
"View Session" link to their dashboard. Expert gets the mirror (customer
name, date/time in the expert's timezone, duration, format, booking
reference, discussion topic) -- **never** payment details, amount, or
transaction reference. Payment rejection produces exactly one email
(booking reference, the admin's rejection reason, the correction grace
deadline, a CTA back to the payment page) -- manual-payment "verified"
and "booking confirmed" are deliberately folded into one confirmation
email rather than sent as two near-duplicates.

**Email/Calendar addresses are always resolved server-side.**
`get_booking_notification_context()` (migration 044) reads both parties'
emails from `auth.users` (the same pattern `handle_new_user()` has used
since migration 001 -- email is deliberately never duplicated into
`public.profiles`) and is granted to `service_role` only; live-verified
`permission denied` for `authenticated` (even as the admin fixture) and
implicitly for `anon`. No job's recipient or attendee list is ever
client-supplied.

**Scheduler:** `pg_cron` + `pg_net` (both enabled by migration 044,
confirmed available on this Supabase project beforehand) call the
protected worker endpoint (`POST /api/jobs/process`) on a schedule --
decoupled from wherever the Next.js app happens to be hosted. The actual
`cron.schedule(...)` call needs this deployment's real public URL and
worker secret, neither of which exist yet in this sandbox; see "What
still needs configuring" below for the exact command. The worker route
itself requires a shared secret (`INTEGRATION_WORKER_SECRET`, header
`x-worker-secret`, compared via `crypto.timingSafeEqual`) -- there is no
unauthenticated public job-runner endpoint.

**Provider abstraction, test doubles, mock mode (`INTEGRATIONS_MODE=mock`,
mirrors `CHAPA_MODE=mock` exactly):** `lib/email/` (`EmailProvider`
interface, `ResendEmailProvider`, `FakeEmailProvider`, `factory.ts`) and
`lib/calendar/` (`CalendarProvider` interface, `GoogleCalendarProvider`,
`FakeCalendarProvider`, `factory.ts`). `app/api/test/integrations-mock/*`
(scenario/state/reset) are 404 outside mock mode, never reachable in
production -- the same discipline as `/api/test/chapa-mock/*`.

**Key files:** `supabase/migrations/044_phase9_integration_jobs.sql`
(`integration_jobs` table + `bookings.calendar_*` columns +
`register_booking_confirmation_jobs`/`register_payment_rejected_job`/
`get_booking_notification_context`/`admin_retry_integration_job`/
`admin_backfill_booking_integrations`, plus `CREATE OR REPLACE` of
`verify_manual_payment`/`reject_manual_payment`/`finalize_chapa_payment`
to call the new registration functions), `lib/email/*`, `lib/calendar/*`,
`lib/jobs/*` (`config.ts` retry policy, `data.ts` claim/complete/fail
helpers, `emailTemplates.ts`, `handlers.ts` per-job-type logic,
`worker.ts` the poll-claim-execute loop), `app/api/jobs/process/route.ts`,
`components/admin/AdminRetryJobButton.tsx`,
`components/admin/AdminBackfillIntegrationsButton.tsx`, dashboard changes
to `app/dashboard/sessions/[reference]/page.tsx` and
`app/expert/sessions/[reference]/page.tsx` (Meet link once synced,
"being prepared" before), and `app/admin/bookings/[reference]/page.tsx`
(Calendar/Meet/email status + retry + one-booking-at-a-time backfill for
bookings confirmed before this phase existed).

**Testing:** `e2e/specs/phase9.spec.ts` covers job registration + worker
idempotency, online-gets-Meet/in-person-does-not, calendar-failure
behavior (booking stays confirmed, admin sees Failed + Retry), and
Resend-failure behavior (booking stays confirmed, jobs retry-pending) --
against `FakeEmailProvider`/`FakeCalendarProvider`
(`INTEGRATIONS_MODE=mock`, `npm run test:e2e:phase9`); like the rest of
this suite, written and `tsc`/`eslint`-checked but not executed in this
sandbox (no network access to run `next dev`/Supabase from here). The
substantive verification came from live SQL testing against
PIVOTROOM-DEMO: idempotent double-registration, the past-reminder-window
skip logic (both the "3 hours before" and "20 minutes before" edge
cases), RLS on `integration_jobs` (admin-only `SELECT` -- live-verified 0
rows for both the owning customer and the owning expert, 7 for admin),
`admin_retry_integration_job`/`admin_backfill_booking_integrations`
admin-only authorization, `get_booking_notification_context` being
genuinely unreachable by `authenticated`, and full live regression passes
through the real `verify_manual_payment()`, `reject_manual_payment()`,
and `finalize_chapa_payment()` (including its idempotent-retry branch)
confirming all three still correctly confirm/reject/finalize *and*
register the right Phase 9 jobs. Security Advisor shows no new
CRITICAL/HIGH findings (only the same class of pre-existing WARNs from
every earlier phase, plus one platform-level WARN -- `pg_net`'s extension
registration living in `public` rather than a dedicated schema -- which
is not fixable at the application layer since `pg_net` does not support
`ALTER EXTENSION ... SET SCHEMA` on this Postgres image; its actual
callable surface, `net.http_post`/`http_get`/etc., was already in its own
`net` schema regardless). `tsc --noEmit`, `eslint .`, and `next build`
all pass.

**PENDING (not executed, reported honestly):** a real Resend send and a
real Google Calendar + Meet creation (an actual test online booking,
confirming the event exists with the correct time, both parties invited,
and the Meet link works) were not run -- this project has no real Resend
API key or Google OAuth refresh token configured yet, and this sandbox's
network egress to `resend.com`/`developers.google.com` is policy-blocked
(the same limitation as Chapa in Phase 8). The Calendar API's Meet-creation
mechanics (`conferenceData.createRequest` + `conferenceDataVersion=1`)
were cross-referenced via web search across multiple independent sources,
not fetched directly from Google's own current docs, for the same reason
-- re-verify against the current official docs before enabling live mode.

**What still needs configuring before this goes live:** a Resend account
+ verified sending domain (`RESEND_API_KEY`, `PIVOTROOM_EMAIL_FROM`,
optionally `PIVOTROOM_REPLY_TO`); a Google Cloud project with the
Calendar API enabled, an OAuth client (`GOOGLE_CLIENT_ID`/
`GOOGLE_CLIENT_SECRET`), and a one-time OAuth consent flow for the single
Pivotroom-owned organizer account to obtain `GOOGLE_REFRESH_TOKEN` (scope
`https://www.googleapis.com/auth/calendar.events` only -- never
Gmail/Drive); a strong random `INTEGRATION_WORKER_SECRET`; and, once a
real production URL exists, running (once, from the SQL editor or a
migration) something equivalent to:

```sql
select cron.schedule(
  'process-integration-jobs',
  '* * * * *', -- every minute
  $$
  select net.http_post(
    url := 'https://<your-domain>/api/jobs/process',
    headers := jsonb_build_object('x-worker-secret', '<INTEGRATION_WORKER_SECRET value>'),
    body := '{}'::jsonb
  );
  $$
);
```

See `.env.example`'s Phase 9 section for every variable and what each one
does.

**Explicitly out of scope for Phase 9** (per this phase's own spec):
rescheduling, customer/expert cancellation, refunds, expert payouts,
commission settlement, referral payouts, ratings, reviews, chat, SMS,
WhatsApp, Telegram, and push notifications. No RSVP sync -- a booking's
status never depends on Google Calendar attendee accept/decline state,
and deleting the calendar invite from a personal calendar never cancels
the Pivotroom booking. No read access to an expert's full Google Calendar
(no busy/free or history integration) -- Phase 4's own availability
engine remains the sole availability source.

## Rescheduling + Cancellation (Phase 10)

Customer self-service rescheduling and cancellation of a **confirmed**
booking, an expert's own request-only reschedule + outright cancel, and an
admin override/fallback for both -- built entirely on the same
architecture Phase 5-9 already established: the Phase 5 exclusion
constraints for double-booking protection, the Phase 4/5 slot-finding
engine for availability, and the Phase 9 outbox/dedupe-key pattern for
calendar/email side effects. No new mechanism was introduced for any of
these; each Phase 10 capability reuses the existing one.

**24-hour cutoff, enforced against server time only.** A customer can
reschedule or cancel their own confirmed booking up to
`customer_reschedule_cutoff_hours()`/`customer_cancel_cutoff_hours()` (both
24) before `start_at` -- checked with `now()` inside the `SECURITY
DEFINER` function itself, never trusted from a client-supplied timestamp
or the browser's clock. `isReschedulableByCustomer()`/
`isCancellableByCustomer()` (`lib/booking/data.ts`) mirror the same 24-hour
constant purely so the UI can show/hide the buttons without a wasted round
trip -- live-verified this is display-only: a direct RPC call from inside
the cutoff window is rejected server-side regardless of what the UI would
have shown.

**Expert can REQUEST, never force, a reschedule; expert CAN cancel
outright.** `request_expert_reschedule()` only ever inserts into a new
`booking_change_requests` table (`status` starts `pending`) -- there is no
code path from an expert action to a `bookings` row changing. At most one
pending request per booking (a partial unique index), live-verified: a
second request while one is pending is rejected. The booking only actually
moves through the customer's own `reschedule_booking()` (or admin's
`admin_reschedule_booking()`), which opportunistically flips any pending
request to `accepted` the moment it succeeds -- live-verified end to end:
expert requests, customer picks a new time via the normal reschedule flow,
the request row flips to `accepted` automatically, with no separate
"accept" action anywhere. `decline_expert_reschedule_request()` is the
customer-only alternative when they'd rather keep the current time --
live-verified declining flips the request to `declined` and leaves the
booking untouched. An expert's cancellation
(`cancel_expert_booking()`), unlike their reschedule, bypasses the
customer's own 24-hour cutoff outright (a mandatory reason is required) --
the expert genuinely cannot provide the session, so there is nothing for a
cutoff to protect; live-verified against a booking 6 hours out.

**Admin override/fallback.** `admin_reschedule_booking()`/
`admin_cancel_booking()` bypass the customer's cutoff with a mandatory
reason (`admin_override = true` recorded on the audit row), but **can
never bypass double-booking protection** -- live-verified: an admin
reschedule into a slot another confirmed booking already occupies for the
same expert is rejected with the same friendly `"That time is not
available."`/exclusion-violation error a customer would get, even though
the cutoff bypass itself succeeded moments earlier in the same test
session.

**Reschedule payload is fixed, not client-configurable.** Same booking
reference, same expert, same duration, same format, same price -- none of
these are parameters to `reschedule_booking()`/`admin_reschedule_booking()`
at all, so there is no code path that could ever accept a client override
for any of them. Live-verified: after a successful reschedule,
`expert_profile_id`/`duration_minutes`/`session_format`/`base_price` on
the booking row are byte-for-byte identical to before, only `start_at`/
`end_at` changed.

**Double-booking protection reuses the existing Phase 5 exclusion
constraints, unchanged.** `bookings_no_overlapping_customer_time`/
`bookings_no_overlapping_expert_time` are `EXCLUDE USING gist` constraints
that already re-validate on `UPDATE` and automatically exclude the row
being updated from its own comparison -- so wrapping
`reschedule_booking()`'s `UPDATE bookings SET start_at = ...` in the same
`BEGIN ... EXCEPTION WHEN exclusion_violation THEN raise` pattern
`create_booking_hold()`'s `INSERT` already uses gives reschedule real,
concurrency-safe double-booking protection for free. Live-verified: a
reschedule attempt into a slot another confirmed booking already occupies
for the same expert fails cleanly with a customer-facing "That time was
just taken." message, and the original booking is left completely
unchanged (no partial `booking_reschedules` row, no partial `start_at`
update) -- atomicity confirmed by re-reading the row after the failure.

**`get_bookable_slots()` gained one optional parameter,
`p_exclude_booking_id`,** so a booking being rescheduled doesn't block its
own candidate slots out of its own search, while every OTHER booking still
blocks time exactly as before. The original 6-parameter call (used by the
Phase 5 booking flow) is untouched and still works -- live-verified
unchanged. Adding a parameter required `DROP FUNCTION` + `CREATE FUNCTION`
rather than `CREATE OR REPLACE` (Postgres error `42P13` otherwise), same
fix applied to `get_booking_notification_context()` (which gained a
`booking_status` output column for the Phase 9 reminder-handler defense-in
-depth below).

**Financial boundary -- explicitly, deliberately, no exceptions: Phase 10
implements NO refund of any kind.** No Chapa refund API call, no manual
bank refund workflow, no payout adjustment, no refund amount calculation.
A cancelled paid booking gets only an objective
`financial_followup_required` boolean
(`exists(select 1 from payments where booking_id = ... and payment_status
= 'verified')`, computed once at cancellation time) for a future Phase 11
to act on -- never interpreted, displayed as a dollar amount, or acted on
further here. `payments.payment_status` is **never written** by any Phase
10 function; live-verified across every cancellation scenario tested
(with and without a verified payment, customer/expert/admin actor) that
`payment_status` reads identically before and after.

**Append-only audit trail, immutable by construction.** `booking_reschedules`
and `booking_cancellations` (plus `booking_change_requests` for expert
requests) get exactly one RLS policy each -- `SELECT`, scoped to
`is_admin()` or the booking's own customer/expert -- and no `INSERT`/
`UPDATE`/`DELETE` policy at all. Table-level `GRANT`s to `authenticated`/
`anon` exist (Supabase's own schema-wide default privileges, applied to
every new table), but that is irrelevant here: with RLS enabled and zero
permissive policies for those operations, Postgres denies them outright
regardless of the grant. Live-verified directly: as the row's own owning
customer, a raw `INSERT` into `booking_reschedules` fails with `new row
violates row-level security policy`, a raw `UPDATE` matches and changes
zero rows, and a raw `DELETE` matches and removes zero rows -- the only
way any row in these three tables is ever written is through the
`SECURITY DEFINER` RPCs themselves.

**Calendar continuity.** Reschedule calls `updateEvent()` (Google Calendar
`PATCH .../events/{eventId}?sendUpdates=all`, only `start`/`end` in the
body -- attendees and `conferenceData` are never touched, so the existing
Meet link survives unchanged) against the SAME event id already stored on
the booking; cancellation calls `cancelEvent()` (`DELETE
.../events/{eventId}?sendUpdates=all`, treating HTTP 404/410 as success so
a retried cancellation against an already-deleted event can't get stuck
failing). Both handlers check `bookings.calendar_event_id` first and no-op
safely (`{ok: true, providerId: null}`) if no event exists yet -- never an
error, and the reschedule/cancellation itself has already succeeded in the
DB regardless of calendar outcome, same never-roll-back posture as Phase
9.

**Reminders rebuilt correctly across possibly-repeated reschedules, and
suppressed entirely on cancellation.** `register_booking_reschedule_jobs()`
reuses the exact same `dedupe_key` per (offset, booking) forever
(`'reminder_customer_1440:' || booking_id`, etc.) and
`ON CONFLICT (dedupe_key) DO UPDATE`s it back to `pending` at the new fire
time whenever that offset is still in the future for the new `start_at` --
even resurrecting an already-`completed` row, live-verified: a reminder
job manually marked `completed` before a reschedule came back exactly
`pending` with the correct new `scheduled_for` and a reset `attempt_count`
after the reschedule succeeded. If the new fire time has already passed,
the row is deleted outright instead. `register_booking_cancellation_jobs()`
deletes every pending `session_reminder_customer`/`session_reminder_expert`
row for the booking outright -- live-verified zero pending reminder rows
remain immediately after cancellation. A second layer of defense-in-depth
lives in the handlers themselves: `get_booking_notification_context()` now
returns `booking_status`, and both reminder handlers short-circuit
(`{ok: true, providerId: null}`) if it isn't `'confirmed'`, covering the
race where a reminder job was already claimed/in-flight the instant a
cancellation lands.

**Per-event job resolution via the dedupe_key, not "most recent."** A
booking can be rescheduled or cancelled more than once, so each
`calendar_update`/`reschedule_email_*`/`calendar_cancel`/
`cancellation_email_*` job encodes the specific `booking_reschedules`/
`booking_cancellations` row's own id into its `dedupe_key`
(`'calendar_update:' || reschedule_id`, etc.) -- `parseEventIdFromDedupeKey()`
(`lib/jobs/handlers.ts`) parses it back out at execution time, and
`getRescheduleContext()`/`getCancellationContext()` (`lib/jobs/data.ts`)
fetch the exact historical row by that id, never just "whatever is most
recent for this booking." Live-verified: after a successful reschedule,
`calendar_update`/`reschedule_email_customer`/`reschedule_email_expert`
jobs were registered with `dedupe_key`s correctly suffixed by that
specific `booking_reschedules` row's own id.

**Authorization, live-verified from every angle:** a customer cannot
reschedule, cancel, or decline a request on another customer's booking
(`reschedule_booking`/`cancel_customer_booking`/
`decline_expert_reschedule_request` all resolve to the same generic
`"Booking not found."` a nonexistent reference would, never leaking
existence); an expert cannot cancel or request-reschedule another expert's
booking (same `"Booking not found."`); a non-admin caller of
`admin_reschedule_booking`/`admin_cancel_booking` gets `"Not authorized."`;
and a dual-identity test account (simultaneously a customer AND an
approved, published expert on different bookings) was live-verified
blocked from `cancel_expert_booking()` on a booking where it is neither
party -- scoped strictly by the actual booking relationship, never by
role alone.

**Key files:** `supabase/migrations/045_phase10_reschedule_cancellation.sql`
(`booking_reschedules`/`booking_cancellations`/`booking_change_requests`
tables + RLS + the one-pending-request partial unique index,
`customer_reschedule_cutoff_hours()`/`customer_cancel_cutoff_hours()`,
`reschedule_booking()`/`admin_reschedule_booking()`/
`cancel_customer_booking()`/`cancel_expert_booking()`/
`admin_cancel_booking()`/`request_expert_reschedule()`/
`decline_expert_reschedule_request()`, `register_booking_reschedule_jobs()`/
`register_booking_cancellation_jobs()`, plus the `DROP`+`CREATE` of
`get_bookable_slots()`/`get_booking_notification_context()`);
`lib/booking/reschedule.ts` (`fetchRescheduleSlotsAction`,
`rescheduleBookingAction`, `declineExpertRescheduleRequestAction`),
`lib/booking/cancellation.ts` (`cancelCustomerBookingAction`, cancellation
reason categories), `isReschedulableByCustomer`/`isCancellableByCustomer`
(`lib/booking/data.ts`), new actions in `lib/expert/actions.ts`
(`requestExpertRescheduleAction`, `cancelExpertBookingAction`) and
`lib/admin/actions.ts` (`adminRescheduleBookingAction`,
`adminCancelBookingAction`); calendar `updateEvent()`/`cancelEvent()`
(`lib/calendar/google.ts`, `lib/calendar/fake.ts`,
`lib/calendar/provider.ts`), 5 new email templates
(`lib/jobs/emailTemplates.ts`), 6 new job handlers + the reminder
defense-in-depth check (`lib/jobs/handlers.ts`); UI --
`components/booking/RescheduleModal.tsx`,
`components/booking/CancelBookingModal.tsx`,
`components/booking/SessionActionsPanel.tsx` (customer),
`components/expert/ExpertSessionActionsPanel.tsx` (expert),
`components/admin/AdminRescheduleModal.tsx`,
`components/admin/AdminRescheduleButton.tsx`,
`components/admin/AdminCancelBookingButton.tsx` (admin), wired into
`app/dashboard/sessions/[reference]/page.tsx`,
`app/expert/sessions/[reference]/page.tsx`, and
`app/admin/bookings/[reference]/page.tsx` (reschedule history + current
cancellation + any pending expert request, on all three).

**Testing:** `e2e/specs/phase10.spec.ts` covers a full customer reschedule
(expert/duration/format/price preserved), the 24-hour cutoff hiding the
buttons, a paid cancellation's `financial_followup_required`/untouched
`payment_status`, reminder-job cleanup on cancellation, expert
request-only behavior, expert cancellation bypassing the cutoff, and
cross-customer authorization -- against the real Supabase project (`npm
run test:e2e:phase10`); like the rest of this suite, written and
`tsc`/`eslint`-checked but not executed in this sandbox (no network access
to run `next dev` from here). The substantive verification came from
extensive live SQL testing directly against PIVOTROOM-DEMO, summarized in
every bullet above -- cutoff enforcement, successful reschedule with
payload-integrity checks, reminder resurrection-and-reschedule, the
exclusion-constraint conflict path (both customer- and admin-initiated,
proving admin genuinely cannot bypass it), atomicity on a failed
reschedule, cancellation with and without a verified payment, reminder
suppression, the full expert-request -> customer-reschedule
auto-accept -> decline-alternative flow, expert-cancel-bypasses-cutoff,
non-admin-blocked-from-admin-functions, admin-bypasses-cutoff-but-not-
double-booking, RLS `SELECT` scoping (owner sees, non-owner sees 0 rows),
structural immutability of all three audit tables (`INSERT`/`UPDATE`/
`DELETE` all denied by RLS), dual-identity role-vs-relationship scoping,
and a Phase 1-9 regression spot-check (the original 6-parameter
`get_bookable_slots()` call, `get_booking_notification_context()` against
a real pre-existing confirmed booking) confirming nothing upstream broke.
Security Advisor shows no new CRITICAL/HIGH findings -- only the same
class of pre-existing WARNs already accepted in Phase 9 (every
`SECURITY DEFINER` RPC being callable by `authenticated`/`anon`, which is
the intentional, audited pattern this entire project uses; the `pg_net`
public-schema WARN; leaked-password-protection). `tsc --noEmit`,
`eslint .`, and `next build` all pass.

**Explicitly out of scope for Phase 10** (per this phase's own spec, and
per the financial boundary above): any refund of any kind (Chapa API
call, manual bank refund, payout adjustment, or refund amount
calculation -- reserved for Phase 11), expert payouts, commission
settlement, referral payouts, ratings, reviews, a reschedule/cancellation
policy admin can configure per-expert (the 24-hour cutoffs are global
policy constants, same posture as the Phase 5 booking-policy constants),
a "reschedule limit" (a booking can be rescheduled any number of times),
SMS/WhatsApp/Telegram/push notifications for any Phase 10 event, and a
customer- or expert-facing history/audit UI beyond the simple reschedule-
history list and current-cancellation display already built into the
three session-detail pages.

## Inline Booking Rail (Phase 12 — critical architecture change)

**What changed:** the customer booking journey was rebuilt from four
separate pages (`/book/[slug]` picker → `/booking/[reference]` journey →
`/booking/[reference]/payment` → `/booking/[reference]/payment/chapa/
return`) into one persistent, stateful booking rail
(`components/booking/BookingRail.tsx` + `components/booking/rail/*`)
mounted directly on the expert's own public profile
(`app/(public)/experts/[slug]/page.tsx`). SESSION → TIME →
AUTH_OR_PROFILE → HOLD → INTAKE → REVIEW → PAYMENT → PAYMENT_STATUS →
CONFIRMED all render in place, on the same route, with zero navigation
for any internal step. Every underlying RPC, Server Action, and security
rule from Phases 5–10 is reused exactly as-is -- this is a presentation
and state-management change, never a business-logic change.

**URL model:** the expert profile route stays canonical. An in-progress
booking is represented by `?booking=<reference>` on that SAME URL
(`booking_reference` is already a public-safe identifier used everywhere
else in the app) -- never a route change. Duration/format/slot selection
*before* a hold exists lives in local component state only (nothing
server-authoritative exists yet to restore). Creating a hold pushes one
new browser-history entry (`router.push`, not `replace`), so Back returns
to a clean pre-hold profile view without ever cancelling the hold itself
-- only an explicit "Release This Time" does that. Every later transition
(intake, review, payment, payment status) calls `router.refresh()` on the
same URL, re-deriving state from fresh server data -- the same "no local
step state" discipline `BookingJourney.tsx` originally established,
extended across the whole journey.

**Inline auth/profile gate:** if a visitor isn't logged in, or is logged
in but hasn't completed the booking-specific `customer_profiles` fields,
the rail renders sign-in/sign-up/profile-completion forms *in place*
(`signInForRailAction`/`signUpForRailAction`, new non-redirecting
variants of the existing auth actions) rather than navigating to a
separate-looking login page. Because there is no navigation, the
customer's in-progress duration/format/slot selection survives
authentication automatically -- there's nothing to encode into a `next`
URL. "Reserve This Time" is still always an explicit, separate form
submission after the gate clears (never an implicit hold on
auth/profile success).

**Chapa's external checkout is the one allowed exception** to "never
leave the profile": `lib/payment/chapaActions.ts`'s `returnUrl` now
points at `/experts/[slug]?booking=<reference>&chapa_return=1&tx_ref=
<txRef>` instead of a standalone return page. The profile page detects
that combination server-side, independently re-verifies via Chapa's own
Verify API (`verifyAndFinalizeChapaTransaction()`, unchanged, still never
trusts the redirect itself), and the rail then renders whatever the
booking's own fresh status says -- confirmed, requires_review, or still
processing with a "Check payment status" retry.

**Mobile architecture:** below the `lg` breakpoint the rail is never a
compressed sidebar. The profile stays normal full-width content with a
sticky bottom bar (starting price + a stage-aware CTA label); tapping it
opens a full-height bottom sheet running the *exact same* state machine,
props, and server actions as the desktop rail (one mounted component
instance, two chrome wrappers -- see `BookingRail.tsx`). The sheet has a
basic focus trap, Escape-to-close, focus restoration to the trigger
button on close, and closing it never touches server-side booking state
(an active hold survives a close/reopen cycle untouched).

**Old routes redirect, never 404:** `/book/[slug]` redirects to
`/experts/[slug]`; `/booking/[reference]`, `/booking/[reference]/
payment`, and `/booking/[reference]/payment/chapa/return` all resolve
the caller's own booking (ownership-checked the same way the original
pages were) and redirect to `/experts/[slug]?booking=<reference>`,
restoring the exact right rail state rather than starting over. A
reference that doesn't exist, or belongs to another customer, falls back
to `/experts` -- the same "confirm nothing" posture the original pages
had. `getRailBookingSnapshot()` (`lib/booking/railData.ts`) is the one
place this ownership check happens for the rail itself: a mismatch
returns `null`, and the rail falls back to a fresh SESSION state exactly
as if `?booking=` were never present -- never a 404, never a leak of
whether the reference exists.

**Superseded components removed:** `components/booking/BookingPicker.tsx`
and `components/booking/BookingJourney.tsx` are deleted (fully replaced
by `RailSelect.tsx` and `RailIntakeReview.tsx`); every server action and
RPC they called remains, reused by the rail's own sub-components.

**Testing:** `e2e/fixtures/booking.ts` was rewritten to drive the rail
directly (`reserveFirstAvailableSlot` now navigates to `/experts/[slug]`,
opens the mobile sheet first when it's below the `lg` breakpoint, and
returns the reference read from `?booking=`); every spec that reuses it
(`booking.spec.ts`, `chapa.spec.ts`, `payments.spec.ts`, `phase9.spec.ts`,
`phase10.spec.ts`, `responsive.spec.ts`) was updated for the new
sentence-case copy and URL shape. `e2e/specs/booking-rail.spec.ts` is new
-- architecture-specific coverage that the other files don't duplicate:
in-place transitions (no route change for an internal step),
enabled-format-only selection, refresh-after-hold recovery, browser Back
never cancelling an active hold, cross-customer isolation via a
manipulated `?booking=` reference, the public profile staying reachable
with a foreign/invalid reference present, mobile-sheet close/reopen
recovery, and no horizontal overflow at 360/390/412px. Like every other
spec in this suite, written and `tsc`/`eslint`-checked but not executed
live in this sandbox (no network access to run `next dev`/Supabase from
here) -- see `e2e/README.md`.

## Explicitly not implemented (future phases)

**Availability (Phase 4) items, still standing:** raw recurrence text
("the 15th of every month") shown on the public profile, per-expert
minimum notice or booking-horizon settings (the Phase 5 policy constants
are global, not per-expert), buffer times, a generic RRULE/cron
recurrence system or arbitrary intervals (V1 is exactly a day-of-month
1-28 + time), overnight availability windows, an "accepting bookings"
toggle, a hard cap on one-off availability beyond the real-month
actual-total cap it already contributes to (Cap B), a review-events/
history table, an "Unsuspend" step distinct from Restore, and an internal
admin-notes system separate from the one applicant-visible review
message.

**Booking (Phase 5) items, still standing:** an admin booking CRM beyond
the simple payment queue and the Phase 7 read-only bookings list, Outlook/
Calendly/Cal.com integration, WhatsApp/SMS/Telegram/push booking
notifications (PostHog analytics events are wired conceptually but not
active in this codebase), reviews, ratings, session/booking counts. (A
customer/expert booking dashboard and a "My Sessions" list, previously
listed here as not yet built, now exist -- see "Customer & Expert Session
Dashboards (Phase 7)" above. Booking-confirmation email and Google
Calendar/Meet event creation, previously listed here as not yet built,
now exist -- see "Transactional Notifications + Google Calendar + Google
Meet (Phase 9)" above. Booking cancellation and rescheduling, previously
listed here as not yet built, now exist -- see "Rescheduling + Cancellation
(Phase 10)" below.)

**Payment (Phase 6) boundary -- Phase 6 stops at `confirmed`,
explicitly:** (Chapa integration is no longer out of scope -- see
"Chapa Payment Integration (Phase 8)" above; the items below remained
true for Phase 6 alone.) Card payment, mobile wallet payment, any other
payment provider integration or API call of any kind, automatic bank
verification/scraping/reconciliation (every submission is reviewed by a
human admin, always), tax/VAT calculation (the existing tax-notice text
is shown unchanged; no percentage is hard-coded anywhere; `payments`
stores `expected_amount`/`amount_paid` only, no tax/fee columns),
platform commission, transaction fees, expert payouts/earnings, a
per-price payment-method policy (e.g. "manual only above 300,000 ETB" --
manual transfer is simply available for every booking in this
milestone), refunds (a rejected/mistaken verification has no undo path
in this codebase), WhatsApp/SMS/Telegram payment notifications (a
booking-confirmation and payment-rejection email now exist -- see
"Transactional Notifications + Google Calendar + Google Meet (Phase 9)"
above), a customer/expert payment dashboard beyond the booking-reference
payment page and the simple admin queue, and a self-service or automatic
path to `booking_status =
'confirmed'` or `payment_status = 'verified'` from anywhere but
`verify_manual_payment()`. A booking can only ever reach `held`,
`awaiting_payment`, `confirmed`, or `expired`; a payment can only ever
reach `pending_verification`, `verified`, or `rejected` -- through Phase
6 code.

**Session dashboard (Phase 7) boundary, explicitly:** refunds, payouts,
expert earnings/commission reporting, referral payouts, ratings, reviews,
chat/direct messaging, support tickets, and any WhatsApp/SMS/Telegram
notification remain entirely unbuilt. (Email confirmation/reminder
notifications and Google Calendar/Meet event creation, previously listed
here as not yet built, now exist -- see "Transactional Notifications +
Google Calendar + Google Meet (Phase 9)" above. Zoom integration remains
out of scope entirely -- Phase 9 builds Google Meet only. Rescheduling and
cancellation, previously listed here as not yet built, now exist -- see
"Rescheduling + Cancellation (Phase 10)" below.)

**Still standing from earlier phases regardless:** WhatsApp/SMS/Telegram/
push notifications, testimonials, badges, referrals, gift-a-session,
AI matching/generation/recommendations/search/chatbot, community/
messaging, analytics dashboards, CV/certificate uploads. Do not assume
any of this exists.
