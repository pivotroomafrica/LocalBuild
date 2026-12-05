-- 074: Visitor analytics for the admin Analytics page.
--
-- One row per page view, written by the server (/api/analytics, service
-- role). No IP address or personal data: a visitor is a random id the
-- browser keeps, so "visitors" means distinct browsers. Admins and bots
-- are not counted. Only admins can read the numbers, through
-- admin_analytics(); nobody reads or writes the table directly.

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  visitor_id text not null,
  path text not null,
  referrer_host text,
  device text not null default 'desktop',
  signed_in boolean not null default false,
  constraint page_views_path_len check (char_length(path) <= 300),
  constraint page_views_visitor_len check (char_length(visitor_id) <= 64),
  constraint page_views_ref_len check (referrer_host is null or char_length(referrer_host) <= 200),
  constraint page_views_device check (device in ('mobile', 'tablet', 'desktop'))
);
create index if not exists page_views_created_idx on public.page_views (created_at desc);

alter table public.page_views enable row level security;
revoke all on public.page_views from anon, authenticated;

-- Totals, a daily series and top lists for the last p_days days
-- (East Africa time for day boundaries).
create or replace function public.admin_analytics(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 30), 1), 365);
  v_since timestamptz := date_trunc('day', now() at time zone 'Africa/Addis_Ababa') at time zone 'Africa/Addis_Ababa'
                         - make_interval(days => v_days - 1);
  v_today timestamptz := date_trunc('day', now() at time zone 'Africa/Addis_Ababa') at time zone 'Africa/Addis_Ababa';
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  with v as (
    select * from public.page_views where created_at >= v_since
  ),
  days as (
    select generate_series(0, v_days - 1) as n
  )
  select jsonb_build_object(
    'days', v_days,
    'visitors', (select count(distinct visitor_id) from v),
    'views', (select count(*) from v),
    'today_visitors', (select count(distinct visitor_id) from v where created_at >= v_today),
    'today_views', (select count(*) from v where created_at >= v_today),
    'signed_in_share', (select coalesce(round(100.0 * count(*) filter (where signed_in) / nullif(count(*), 0)), 0) from v),
    'live_visitors', (select count(distinct visitor_id) from public.page_views where created_at >= now() - interval '5 minutes'),
    'daily', (
      select jsonb_agg(jsonb_build_object('day', d.day, 'visitors', coalesce(x.visitors, 0), 'views', coalesce(x.views, 0)) order by d.day)
      from (
        select ((v_since at time zone 'Africa/Addis_Ababa')::date + n) as day from days
      ) d
      left join (
        select (created_at at time zone 'Africa/Addis_Ababa')::date as day,
               count(distinct visitor_id) as visitors, count(*) as views
        from v group by 1
      ) x on x.day = d.day
    ),
    'pages', (
      select coalesce(jsonb_agg(t order by t.views desc), '[]'::jsonb) from (
        select path, count(*) as views, count(distinct visitor_id) as visitors
        from v group by path order by count(*) desc limit 12
      ) t
    ),
    'referrers', (
      select coalesce(jsonb_agg(t order by t.visitors desc), '[]'::jsonb) from (
        select coalesce(referrer_host, 'Direct / unknown') as source, count(distinct visitor_id) as visitors
        from v group by 1 order by count(distinct visitor_id) desc limit 8
      ) t
    ),
    'devices', (
      select coalesce(jsonb_agg(t order by t.visitors desc), '[]'::jsonb) from (
        select device, count(distinct visitor_id) as visitors from v group by device
      ) t
    )
  ) into v_result;

  return v_result;
end;
$$;

revoke execute on function public.admin_analytics(integer) from public, anon;
grant execute on function public.admin_analytics(integer) to authenticated;
