# AI search for experts and companies

Migration `087_ai_search.sql` (needs 080, 083–086). Not applied anywhere yet —
apply it with 078–086 when Pivotroom's Supabase project is reconnected.

## What people see

- **Home box** (`/app`): describe the need in plain words (English or
  Amharic). **Standard** or **Deep**.
- **Results** (`/app/search/[id]`): verified companies (with why they match and
  **Reach out** / **Open conversation**) and experts (bookable as before).
- **Recent requests** in the sidebar: the person's own last 8 searches. Opening
  one shows the saved result; no AI is used again.
- **Ask Pivotroom to look for us** (paid plans): the request goes to
  **Admin → Search requests**. The team looks outside the app, invites
  companies, then closes the request with a note the person sees.

## Who gets what

| Company | Search |
|---|---|
| Free, no trial | Expert search by name/field (no AI, no companies) |
| Free, trial in progress | Standard |
| Starter | Standard |
| Growth, Scale | Standard and Deep |

## How it works

1. **Standard:** one AI call turns the request into a summary, search terms and
   regions. Experts are ranked by those terms in the app; companies are found
   by `search_companies()` (full-text on the company profile + region bonus).
2. **Deep:** a second AI call re-ranks the top 15 experts and 15 companies and
   writes one sentence on why each fits. Only ids it was given are accepted.
3. **No AI** (no key, monthly allowance used up, or an AI error): the same
   search runs on the request's own words ("Keyword search").

Companies in results are only verified ones with a complete enough profile,
never the searching company, never one that blocked it, and free companies
only while they may appear. They don't learn they were searched.

## Fair use

Monthly AI allowance = yearly plan allowance / 12 (Starter 2,000, Growth 5,000,
Scale 10,000 ETB of estimated AI cost per year; trial = Starter). AI searches
and AI-written outreach messages count (`interest_ai_requests` outcomes
`search`, `search_deep`, `outreach_ai`); weekly matching and interest set-up
never do. Plus at most 60 searches per person per day, and 20 AI-written
outreach drafts per company per day.

## Reaching out from a search

`start_direct_outreach(org, company, body)` starts the same conversation as
outreach from an opportunity (086), with no opportunity behind it. Same limits:
10 new conversations a day per company, one open conversation per pair, no new
request for 30 days after a decline, blocks respected. Free companies without
a trial can't reach out.
