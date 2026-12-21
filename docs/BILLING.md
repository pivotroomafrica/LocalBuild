# Company plans: paying with Chapa

Migration `081_plan_billing.sql` (needs 080). Not applied anywhere yet — apply
it with 078–080 when Pivotroom's Supabase project is reconnected.

## Prices (ETB, owner decision 2026-12-20; VAT-inclusive, decided 2026-12-21)

| Plan    | 12 months | 6 months (half + 10%) |
|---------|-----------|-----------------------|
| Starter | 15,000    | 8,250                 |
| Growth  | 60,000    | 33,000                |
| Scale   | 120,000   | 66,000                |

All prices **include 15% VAT** (e.g. 60,000 ETB = 52,173.91 + 7,826.09 VAT).
The app shows the VAT part on checkout and in the payment history.
The prices live in `plan_price()` (SQL) and `lib/billing/plans.ts` (app);
keep them the same. Landing copy is in `lib/i18n/landing.ts`.

## Free-trial reward

Paying during the free trial or within 7 days after it ends adds
**1 month** to a 12-month plan or **14 days** to a 6-month plan.

## How it works

- Company owners/admins pay on **Plan & billing** (`/app/billing`).
- **Chapa:** `create_plan_order` makes an order with a `PR-PL-XXXXXXXX`
  reference; the app starts the Chapa checkout with it. When the customer
  returns, and when Chapa calls `/api/payments/chapa/webhook`, the server asks
  Chapa's Verify API and calls `finalize_plan_order` (service role only). The
  plan starts only if amount, currency (ETB) and reference all match;
  otherwise the order waits in **Admin → Plan payments** as "Being checked".
- **Chapa only (owner decision 2026-12-21):** there is no bank-transfer
  option for plans. Chapa covers telebirr, CBE Birr and bank cards. If Chapa
  isn't configured, the Pay button is disabled with a short notice.
  (Expert bookings above the manual-verification threshold still use the
  separate booking bank-transfer flow; that is unchanged.)
- **Renewing the same plan** adds the time to the current end date.
  **Switching plan** starts the new plan now; the unused days of the old one
  are converted into days of the new one by value.
- Plans set by hand in Admin → Companies have no end date.
- No automatic renewals.

## Daily expiry (pg_cron)

Run once in the Supabase SQL editor of the **Pivotroom** project, after the
migration is applied:

```sql
select cron.schedule('pivotroom-expire-plans', '5 21 * * *', $$select public.expire_plans()$$);
```

(21:05 UTC = 00:05 Addis Ababa.) Expired plans go back to the free profile.

## Before taking real money

- Chapa stays on **test keys** until the owner says to go live.
- VAT receipts are sent by email on request for now (hello@pivotroom.africa).

## Seats (migration 083)

Free 1 · Starter 3 · Growth 15 · Scale 40. A seat is an active member or a
pending invite. When every seat is used, Team hides the add form and says
why; the database refuses `org_add_or_invite` too. Nobody is removed after
a downgrade or an expired plan: the company keeps its people, can't add
more until it is under the limit, and pending invites wait for a free seat
(`claim_my_org_invites` skips them until then).

## Plan expiry reminders (migration 084)

30, 7 and 1 days before a paid plan ends, the owner and admins get a
notification (in the app under Notifications, and on their phone if they
turned notifications on). The 1-day reminder is also sent by SMS to a
confirmed Ethiopian phone number (SMSEthiopia, Pivotroom pays). Run daily at
09:00 Addis (06:00 UTC) in the Pivotroom project's SQL editor, once:

```sql
select cron.schedule('pivotroom-plan-reminders', '0 6 * * *', $$select public.plan_expiry_reminders()$$);
```

Push and SMS are sent by the app's job loop every minute (and by
`/api/jobs/process`), never between 21:00 and 07:00 Addis (SMS from 08:00).
Each reminder is sent once, however often the job runs.
