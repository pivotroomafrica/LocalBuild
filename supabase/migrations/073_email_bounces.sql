-- 073: emails that couldn't be delivered, reported by Resend's webhook
-- (app/api/webhooks/resend). Lets the site tell someone "we couldn't
-- deliver to this address, is it spelt right?" and shows admins a list.
-- Written and read by the server only (service role); no user access.

create table if not exists public.email_bounces (
  id bigint generated always as identity primary key,
  -- Stored lower-case.
  email text not null,
  -- bounced | failed | suppressed | complained
  event text not null,
  -- Resend's bounce type (e.g. Permanent, Transient) and detail.
  bounce_type text,
  bounce_subtype text,
  reason text,
  subject text,
  resend_email_id text,
  created_at timestamptz not null default now(),
  -- Set when a later email to the same address was delivered.
  resolved_at timestamptz,
  constraint email_bounces_event_check check (event in ('bounced', 'failed', 'suppressed', 'complained')),
  constraint email_bounces_unique_event unique (resend_email_id, event, email)
);

create index if not exists email_bounces_email_idx on public.email_bounces (email, created_at desc);

alter table public.email_bounces enable row level security;
revoke all on public.email_bounces from anon, authenticated;
