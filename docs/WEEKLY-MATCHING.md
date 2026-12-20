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
| Monday 08:00 | Released results become visible in each company's **Opportunities** page. If released later, they show at once. | automatic |

If nobody starts the run, nothing is delivered that week until someone
does (owner decision: delay, no auto-start). **Skip this week** records a
reason instead.

## Scheduling the Saturday prepare (once, after migration 080)

Run in the Supabase SQL editor of the **Pivotroom** project (pg_cron must be
enabled under Database → Extensions). 17:00 UTC = 20:00 Addis.

```sql
select cron.schedule('pivotroom-weekly-prepare', '0 17 * * 6', $$select public.weekly_prepare()$$);
```

To remove it: `select cron.unschedule('pivotroom-weekly-prepare');`

## Matching rules (database only, no AI)

- Only companies that are **verified**, not suspended and at least **60%
  complete** are matched (`org_is_matchable`).
- Score = 0.45 keyword/needs coverage + 0.25 structured fit (region, type,
  industry) + 0.15 mutual fit (only when already relevant) + 0.10 profile
  quality + 0.05 freshness; ×0.6 when the regions don't overlap, ×0.7 when the
  company type doesn't fit. Shown only at **0.45 or more**, at most 5 per
  interest per week; the same company is never shown twice for an interest.
- Reasons come from a template; **Write AI explanations** (optional) rewrites
  them with one short AI call per interest and records the cost on the run.

## Plans

Free: no interests. Starter 2, Growth 5, Scale 10 new interests per company
per month (Addis calendar month). Reactivating a paused interest doesn't use
allowance. Until billing exists, an admin sets the plan in Admin → Companies.
