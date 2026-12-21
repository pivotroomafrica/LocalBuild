-- 084: in-app notifications + push/SMS delivery (owner decision 2026-12-21).
--
-- The database writes one row per person per event; the app's job loop
-- (lib/notify/dispatch.ts, every minute) sends the push message once the
-- row is due, and an SMS where the row has one. People see their rows on
-- /app/notifications.
--
--   opportunities  Monday 08:00, to each interest owner whose interests got
--                  new or updated opportunities in the released run.
--   matching_ready Saturday when the run is prepared, to Pivotroom admins.
--   plan_expiry    30, 7 and 1 days before a paid plan ends, to the owner and
--                  admins; the 1-day one also by SMS to a confirmed phone.
--
-- Push respects quiet hours 21:00-07:00 Addis (sent at 07:00 instead).
-- dedupe_key makes every event idempotent (a re-run never notifies twice).

create table if not exists public.app_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  org_id uuid references public.organizations (id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null,
  url text not null default '/app',
  deliver_at timestamptz not null default now(),
  read_at timestamptz,
  push_sent_at timestamptz,
  sms_to text,
  sms_text text,
  sms_sent_at timestamptz,
  dedupe_key text not null unique,
  created_at timestamptz not null default now(),
  constraint app_notifications_kind_check check (kind in ('opportunities', 'matching_ready', 'plan_expiry'))
);
create index if not exists app_notifications_user_idx on public.app_notifications (user_id, deliver_at desc);
create index if not exists app_notifications_push_due_idx on public.app_notifications (deliver_at) where push_sent_at is null;
create index if not exists app_notifications_sms_due_idx on public.app_notifications (deliver_at) where sms_text is not null and sms_sent_at is null;

alter table public.app_notifications enable row level security;
revoke all on public.app_notifications from anon, authenticated;
grant select on public.app_notifications to authenticated;
drop policy if exists app_notifications_own on public.app_notifications;
create policy app_notifications_own on public.app_notifications for select to authenticated
  using (user_id = (select auth.uid()) and deliver_at <= now());

create or replace function public.mark_my_notifications_read()
returns integer language plpgsql security definer set search_path = public as $$
declare
  v integer;
begin
  if auth.uid() is null then raise exception 'not authorized' using errcode = '42501'; end if;
  update public.app_notifications set read_at = now()
    where user_id = auth.uid() and read_at is null and deliver_at <= now();
  get diagnostics v = row_count;
  return v;
end;
$$;

create or replace function public.my_unread_notifications()
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.app_notifications
  where user_id = auth.uid() and read_at is null and deliver_at <= now();
$$;

-- ---------------------------------------------------------------------
-- Monday opportunities: when a run is released (by an admin or by 082's
-- auto-release), one row per interest owner and company.
-- ---------------------------------------------------------------------
create or replace function public.weekly_runs_notify()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_at timestamptz;
  r record;
begin
  if tg_op = 'INSERT' then
    -- Prepared: tell Pivotroom admins.
    insert into public.app_notifications (user_id, kind, title, body, url, dedupe_key)
    select p.id, 'matching_ready', 'This week''s matching is ready',
           'Check the preview and click Start matching. If nobody starts it, it starts by itself on Sunday at 18:00.',
           '/admin/weekly', 'ready:' || new.id || ':' || p.id
    from public.profiles p where p.role = 'admin'
    on conflict (dedupe_key) do nothing;
    return new;
  end if;

  if new.status = 'released' and old.status is distinct from 'released' then
    v_at := greatest(now(), ((new.week_start + 2)::timestamp + time '08:00') at time zone 'Africa/Addis_Ababa');
    for r in
      select i.owner_user_id as user_id, i.org_id,
             count(*) filter (where op.run_id = new.id and not op.locked) as fresh,
             count(*) filter (where op.resurface_run_id = new.id) as updated,
             count(*) filter (where op.run_id = new.id and op.locked) as locked,
             count(distinct i.id) as interests,
             (array_agg(distinct i.title))[1:3] as titles
      from public.opportunities op
      join public.interests i on i.id = op.interest_id
      where op.run_id = new.id or op.resurface_run_id = new.id
      group by i.owner_user_id, i.org_id
    loop
      insert into public.app_notifications (user_id, org_id, kind, title, body, url, deliver_at, dedupe_key)
      values (
        r.user_id, r.org_id, 'opportunities',
        case
          when r.fresh > 0 then format('%s new %s', r.fresh, case when r.fresh = 1 then 'opportunity' else 'opportunities' end)
          when r.updated > 0 then format('%s %s updated', r.updated, case when r.updated = 1 then 'opportunity' else 'opportunities' end)
          else format('%s more %s fit', r.locked, case when r.locked = 1 then 'company' else 'companies' end)
        end,
        case
          when r.fresh = 0 and r.updated = 0 then 'Choose a plan to see them.'
          when r.interests = 1 then format('For "%s".', r.titles[1])
          else format('For %s of your interests, including "%s".', r.interests, array_to_string(r.titles, '", "'))
        end || case when r.updated > 0 and r.fresh > 0
                    then format(' %s shown again with news.', r.updated) else '' end,
        case when r.fresh = 0 and r.updated = 0 then '/app/billing' else '/app/opportunities' end,
        v_at,
        'opp:' || new.id || ':' || r.user_id || ':' || r.org_id)
      on conflict (dedupe_key) do nothing;
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists weekly_runs_notify_insert on public.weekly_runs;
create trigger weekly_runs_notify_insert after insert on public.weekly_runs
  for each row execute function public.weekly_runs_notify();
drop trigger if exists weekly_runs_notify_release on public.weekly_runs;
create trigger weekly_runs_notify_release after update of status on public.weekly_runs
  for each row execute function public.weekly_runs_notify();

-- ---------------------------------------------------------------------
-- Plan expiry reminders (pg_cron daily, see docs/BILLING.md).
-- ---------------------------------------------------------------------
create or replace function public.plan_expiry_reminders()
returns integer language plpgsql security definer set search_path = public, auth as $$
declare
  v_count integer := 0;
  v integer;
begin
  if auth.uid() is not null then raise exception 'not authorized' using errcode = '42501'; end if;
  insert into public.app_notifications (user_id, org_id, kind, title, body, url, sms_to, sms_text, dedupe_key)
  select m.user_id, o.id, 'plan_expiry',
         case x.days when 1 then 'Your plan ends tomorrow'
                     else format('Your plan ends in %s days', x.days) end,
         format('%s''s %s plan ends on %s. Renew to keep Monday opportunities and your team seats.',
                o.name, initcap(o.plan), to_char(o.plan_expires_at at time zone 'Africa/Addis_Ababa', 'FMDD Mon YYYY')),
         '/app/billing',
         case when x.days = 1 and u.phone_confirmed_at is not null then u.phone end,
         case when x.days = 1 and u.phone_confirmed_at is not null
              then format('Pivotroom: %s''s %s plan ends tomorrow. Renew at pivotroom.africa/app/billing', o.name, initcap(o.plan)) end,
         'expiry:' || o.id || ':' || (o.plan_expires_at at time zone 'Africa/Addis_Ababa')::date || ':' || x.days || ':' || m.user_id
  from public.organizations o
  cross join lateral (
    select ((o.plan_expires_at at time zone 'Africa/Addis_Ababa')::date
            - (now() at time zone 'Africa/Addis_Ababa')::date) as days) x
  join public.organization_members m on m.org_id = o.id and m.status = 'active' and m.role in ('owner', 'admin')
  join auth.users u on u.id = m.user_id
  where o.plan <> 'free' and o.plan_expires_at is not null and o.suspended_at is null
    and x.days in (30, 7, 1)
  on conflict (dedupe_key) do nothing;
  get diagnostics v = row_count;
  v_count := v_count + v;
  return v_count;
end;
$$;

-- ---------------------------------------------------------------------
-- Delivery claims for lib/notify/dispatch.ts (service role). Each row is
-- claimed once, however many app processes run the loop.
-- ---------------------------------------------------------------------
create or replace function public.claim_due_pushes(p_limit integer default 100)
returns table (id uuid, user_id uuid, title text, body text, url text, kind text)
language plpgsql security definer set search_path = public as $$
declare
  v_hour integer := extract(hour from now() at time zone 'Africa/Addis_Ababa')::int;
begin
  if auth.uid() is not null then raise exception 'not authorized' using errcode = '42501'; end if;
  if v_hour >= 21 or v_hour < 7 then return; end if;  -- quiet hours
  return query
  update public.app_notifications n set push_sent_at = now()
  where n.id in (
    select a.id from public.app_notifications a
    where a.push_sent_at is null and a.deliver_at <= now() and a.deliver_at > now() - interval '3 days'
    order by a.deliver_at limit p_limit
    for update skip locked)
  returning n.id, n.user_id, n.title, n.body, n.url, n.kind;
end;
$$;

create or replace function public.claim_due_sms(p_limit integer default 50)
returns table (id uuid, sms_to text, sms_text text)
language plpgsql security definer set search_path = public as $$
declare
  v_hour integer := extract(hour from now() at time zone 'Africa/Addis_Ababa')::int;
begin
  if auth.uid() is not null then raise exception 'not authorized' using errcode = '42501'; end if;
  if v_hour >= 21 or v_hour < 8 then return; end if;
  return query
  update public.app_notifications n set sms_sent_at = now()
  where n.id in (
    select a.id from public.app_notifications a
    where a.sms_text is not null and a.sms_to is not null and a.sms_sent_at is null
      and a.deliver_at <= now() and a.deliver_at > now() - interval '2 days'
    order by a.deliver_at limit p_limit
    for update skip locked)
  returning n.id, n.sms_to, n.sms_text;
end;
$$;

revoke execute on function public.mark_my_notifications_read() from public, anon;
grant execute on function public.mark_my_notifications_read() to authenticated, service_role;
revoke execute on function public.my_unread_notifications() from public, anon;
grant execute on function public.my_unread_notifications() to authenticated, service_role;
revoke execute on function public.weekly_runs_notify() from public, anon, authenticated;
revoke execute on function public.plan_expiry_reminders() from public, anon, authenticated;
grant execute on function public.plan_expiry_reminders() to service_role;
revoke execute on function public.claim_due_pushes(integer) from public, anon, authenticated;
grant execute on function public.claim_due_pushes(integer) to service_role;
revoke execute on function public.claim_due_sms(integer) from public, anon, authenticated;
grant execute on function public.claim_due_sms(integer) to service_role;
