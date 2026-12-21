# Weekly matching (Interests & Weekly Opportunities)

Database: `supabase/migrations/080_interests_weekly_opportunities.sql`.
Admin page: **Admin → Weekly matching** (`/admin/weekly`). Plans and
verification: **Admin → Companies** (`/admin/companies`).

## The week (Africa/Addis_Ababa)

| When | What | Who |
|---|---|---|
| Saturday 20:00 | Run is **prepared** with a preview (counts, pairs, estimated AI cost). Interests with no activity for 90 days are paused. Nothing is matched yet. | pg_cron (below) or the **Prepare** button |
| Any time after | **Start matching** (optionally only paid plans). Batches of 50 interests run while the page is open; it resumes if reloaded. A second start is refused. | Pivotroom admin |
| Sunday | Check the random sample, optionally **Write AI explanations**, then **Release**. | Pivotroom admin |
| Sunday 18:00 | **If nobody has started it**, the run starts by itself (paid plans only, template reasons, no AI) and every batch runs in the database. A run an admin started but left half-way is finished. | pg_cron (`weekly_auto_run`) |
| Monday 07:55 | A finished run **nobody released** is released, so results still show at 08:00. | pg_cron (`weekly_auto_run(true)`) |
| Monday 08:00 | Released results become visible in each company's **Opportunities** page. If released later, they show at once. | automatic |

Owner decision (2026-12-21): if nobody starts the run by Sunday 18:00 it
starts by itself; Admin → Weekly matching shows "started automatically".
**Skip this week** records a reason instead, and a skipped week is never
started or released automatically.

## Notifications (migration 084)

- **Saturday, when the run is prepared:** every Pivotroom admin gets "This
  week's matching is ready" (in the app and on their phone).
- **Monday 08:00, after release:** each employee whose interests got new or
  updated opportunities gets one notification, e.g. "5 new opportunities —
  for 2 of your interests". A free trial with only locked matches gets "2
  more companies fit — choose a plan to see them".
- Shown under **Notifications** in the company app (badge with the unread
  count); push follows the person's phone setting and quiet hours.

## No match? Never force one

An interest with no match at all after a run goes to **Admin → Unmet
interests** (the menu shows how many are new). Once that week is released, the
employee sees: "No match in Pivotroom yet. We've taken note of this need, and
our team is now looking for potential matches outside the app. Please wait —
we'll let you know."

The team sets the status (New → Searching → Closed) and keeps notes. When a
company that was found joins Pivotroom and is verified, **Add as match**
delivers it to the employee at once with the team's reason, and the interest
moves to Matched. If a later weekly run finds a match on its own, it moves to
Matched automatically.

## When an interest runs out (narrow interests)

A narrow interest (e.g. juice distributors in one region) can see every
company that fits within a few Mondays, because a company is never shown
twice for the same interest. After each run the database counts how many
companies that fit are still left to show (`interests.remaining_count`).

- **0 left → "ran out".** The interest goes to Admin → Unmet interests,
  marked "ran out" (same promise as no match: the team looks outside the
  app). A follow-up the team closed stays closed.
- **The employee is told honestly** on Interests and Opportunities: "You've
  seen all N companies that fit so far", with one-tap ways to find more on
  the interest's page — add a region, also accept another company type,
  look in every region, or drop one need — each showing the real number of
  extra companies (`interest_widen_options`). Widening is an edit: it
  doesn't use the monthly allowance. New companies arrive the next Monday.
- **Companies that change come back once.** A company already shown that
  adds a region or product the interest asks for is shown again, marked
  "Updated: Now also works in Amhara." Not if the employee marked it "Not
  relevant" or is already working with it (contacted and later).
- We never lower the quality bar to fill an empty Monday.

## Scheduling the Saturday prepare (once, after migration 080)

Run in the Supabase SQL editor of the **Pivotroom** project (pg_cron must be
enabled under Database → Extensions). 17:00 UTC = 20:00 Addis.

```sql
select cron.schedule('pivotroom-weekly-prepare', '0 17 * * 6', $$select public.weekly_prepare()$$);
```

After migration 082, also add the Sunday auto-start (15:00 UTC = 18:00
Addis) and the Monday auto-release (04:55 UTC = 07:55 Addis):

```sql
select cron.schedule('pivotroom-weekly-autostart', '0 15 * * 0', $$select public.weekly_auto_run(false)$$);
select cron.schedule('pivotroom-weekly-autorelease', '55 4 * * 1', $$select public.weekly_auto_run(true)$$);
```

To remove them: `select cron.unschedule('pivotroom-weekly-prepare');` (and
the same for `pivotroom-weekly-autostart` and `pivotroom-weekly-autorelease`).
The result of each run is in `cron.job_run_details` (e.g. "started,
matched 42 interests" or "nothing to do (released)").

## Matching rules (database only, no AI)

- Only companies that are **verified**, not suspended and at least **60%
  complete** are matched (`org_is_matchable`).
- **Free companies** appear in other companies' results at most **3 times a
  calendar month** (Addis time; admin-added matches don't count), starting
  **6 months after launch** (`org_can_appear`). Before that there is no
  limit, so early subscribers get real results. Launch =
  `platform_settings.launched_at`: set when migration 080 runs on a site
  that is already open, otherwise when the waitlist is switched off; an
  admin can correct it under Admin → Weekly matching. Companies on a paid
  plan never have a limit; a free company sees its count in Company settings.
- Score = 0.45 keyword/needs coverage + 0.25 structured fit (region, type,
  industry) + 0.15 mutual fit (only when already relevant) + 0.10 profile
  quality + 0.05 freshness; ×0.6 when the regions don't overlap, ×0.7 when the
  company type doesn't fit. Shown only at **0.45 or more**, at most 5 per
  interest per week; the same company is never shown twice for an interest.
- Reasons come from a template; **Write AI explanations** (optional) rewrites
  them with one short AI call per interest and records the cost on the run.

## Plans

Free: no interests. Starter 2, Growth 8, Scale 16 new interests per company
per month (Addis calendar month). Reactivating a paused interest doesn't use
allowance. Until billing exists, an admin sets the plan in Admin → Companies.

## Free trial (owner decision 2026-12-20)

A company on the free plan can try interests once:

- **One interest.** Approving it starts the trial and shows up to **3
  matching companies straight away** (no AI; the reason comes from the
  match itself).
- **First Monday:** up to **3 more** (never more than 6 visible in the whole
  trial).
- **Following Monday:** up to 5 more are found but **locked**. The company
  sees only the count ("5 more companies fit … choose a plan to see them").
- **14 days from the first match.** If nothing fits yet, the clock doesn't
  start and the interest keeps being matched weekly.
- **One rewrite**, which looks for new matches straight away.
- **One trial per person**, whichever company they start it for.
- **No manual search** for trial interests (they never go on the Unmet list).
- **At most 5 AI structuring calls** per trial company, then the rule-based
  brief.
- **Conversion:** when an admin sets a paid plan in Admin → Companies, the
  locked matches unlock straight away. If that happens during the trial or
  within 7 days after it ends, the company has earned the **13th month**
  (shown on Admin → Companies; add it when invoicing). The trial interest
  doesn't count against the plan's monthly interests.

The weekly run includes trial interests even when it is started for paid
plans only, until their Monday matches and the locked teaser are done.

## Company verification (migration 085)

A company's owner or admin sends its **TIN** (10 digits, unique on
Pivotroom) and a **photo or PDF of its business licence** from Company
settings → Verification. The licence is stored in the private
`company-licences` bucket by the server (service role); no user can read or
list it. Pivotroom admins see the request under **Admin → Verification**
(badge with the count), open the licence through a 30-minute link and
**Approve** or **Decline with a reason**. The company's owner and admins are
notified either way and can resend after a decline. No outside registries
are queried; the admin checks the document.
