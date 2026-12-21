-- 087: AI search for experts and companies (owner decision 2026-12-21).
--
-- An employee describes what the company needs in plain words. The app asks
-- the AI to understand it (Standard), searches experts and verified
-- companies, and on Growth and Scale can ask the AI to re-rank and explain
-- the best results (Deep). Every search is saved so the person can open it
-- again from "Recent requests" without paying for the AI a second time.
--
-- Who can use it:
--   * Starter, Growth, Scale: Standard. Growth and Scale: also Deep.
--   * Free companies during an active free trial: Standard.
--   * Other free companies: the plain name/field search for experts only.
--
-- Fair use: the plan's yearly AI allowance (Starter 2,000, Growth 5,000,
-- Scale 10,000 ETB of AI cost; see docs/AI-SEARCH.md) is split by month.
-- AI searches and AI-written outreach messages count; weekly matching and
-- interest set-up never do. Each person can also run at most 60 searches a
-- day. When the month's allowance is used up, search keeps working without
-- AI (keyword matching) until the 1st.
--
-- Companies in results: only verified companies with a complete enough
-- profile (org_is_matchable), never the searching company itself, never a
-- company that blocked the searcher, and free companies only while they may
-- appear (org_can_appear). They don't learn that they were searched.
--
-- From a company result an employee can reach out directly
-- (start_direct_outreach); the conversation is the same as in 086 but has
-- no opportunity behind it. When nothing fits, a paid company can ask the
-- Pivotroom team to look outside the app (request_search_followup).

-- ---------------------------------------------------------------------
-- 1. Allowance
-- ---------------------------------------------------------------------
create or replace function public.ai_month_start()
returns timestamptz language sql stable set search_path = public as $$
  select date_trunc('month', now() at time zone 'Africa/Addis_Ababa') at time zone 'Africa/Addis_Ababa';
$$;

-- Monthly AI allowance in ETB for a plan (yearly allowance / 12).
create or replace function public.plan_ai_month_etb(p_plan text)
returns numeric language sql immutable set search_path = public as $$
  select case p_plan when 'starter' then round(2000 / 12.0, 2)
                     when 'growth' then round(5000 / 12.0, 2)
                     when 'scale' then round(10000 / 12.0, 2)
                     else 0 end;
$$;

-- What the company may do with AI search this month. ETB per USD is the
-- same rate the cost estimates use elsewhere (195).
create or replace function public.org_ai_allowance(p_org uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  o public.organizations;
  v_trial boolean;
  v_budget numeric;
  v_used numeric;
  v_searches integer;
begin
  if not (public.is_org_member(p_org) or public.is_admin()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select * into o from public.organizations where id = p_org;
  if o.id is null then raise exception 'not authorized' using errcode = '42501'; end if;
  v_trial := o.plan = 'free' and public.org_trial_state(o) = 'active';
  v_budget := public.plan_ai_month_etb(case when v_trial then 'starter' else o.plan end);
  select coalesce(sum(r.estimated_cost_usd), 0) * 195,
         count(*) filter (where r.outcome in ('search', 'search_deep'))
    into v_used, v_searches
    from public.interest_ai_requests r
   where r.org_id = p_org and r.created_at >= public.ai_month_start()
     and r.outcome in ('search', 'search_deep', 'outreach_ai');
  return jsonb_build_object(
    'plan', o.plan,
    'trial', v_trial,
    'ai', (o.plan <> 'free' or v_trial) and o.suspended_at is null,
    'deep', o.plan in ('growth', 'scale') and o.suspended_at is null,
    'budget_etb', v_budget,
    'used_etb', round(v_used, 2),
    'left', v_used < v_budget,
    'searches', v_searches
  );
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Saved searches ("Recent requests")
-- ---------------------------------------------------------------------
create table if not exists public.app_searches (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  query text not null,
  mode text not null default 'standard',
  used_ai boolean not null default false,
  summary text,
  result jsonb not null default '{}'::jsonb,
  followup_status text not null default 'none',
  followup_note text,
  followup_at timestamptz,
  followup_closed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint app_searches_query_length check (char_length(query) between 2 and 500),
  constraint app_searches_mode_check check (mode in ('keyword', 'standard', 'deep')),
  constraint app_searches_summary_length check (summary is null or char_length(summary) <= 400),
  constraint app_searches_followup_check check (followup_status in ('none', 'open', 'done')),
  constraint app_searches_note_length check (followup_note is null or char_length(followup_note) <= 1000)
);
create index if not exists app_searches_user_idx on public.app_searches (user_id, org_id, created_at desc);
create index if not exists app_searches_followup_idx on public.app_searches (followup_at) where followup_status = 'open';

alter table public.app_searches enable row level security;
revoke all on public.app_searches from anon, authenticated;
grant select on public.app_searches to authenticated;
drop policy if exists app_searches_select on public.app_searches;
-- A search is private to the person who ran it (and Pivotroom admins).
create policy app_searches_select on public.app_searches for select to authenticated
  using ((user_id = (select auth.uid()) and (select public.is_org_member(org_id))) or (select public.is_admin()));

-- The app saves the search it just ran. 60 per person per day.
create or replace function public.save_app_search(p_org uuid, p_query text, p_mode text, p_used_ai boolean,
                                                  p_summary text, p_result jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_query text := left(trim(coalesce(p_query, '')), 500);
begin
  if auth.uid() is null or not public.is_org_member(p_org) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if char_length(v_query) < 2 then
    raise exception 'Write a few words about what you need.' using errcode = '22023';
  end if;
  if (select count(*) from public.app_searches
      where user_id = auth.uid() and created_at > now() - interval '1 day') >= 60 then
    raise exception 'You''ve run 60 searches today. Please try again tomorrow.' using errcode = '22023';
  end if;
  if p_mode not in ('keyword', 'standard', 'deep') then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  -- The app saves at most 9 companies and 9 experts with short reasons;
  -- anything much bigger didn't come from the app.
  if pg_column_size(coalesce(p_result, '{}'::jsonb)) > 32768 or jsonb_typeof(coalesce(p_result, '{}'::jsonb)) <> 'object' then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_mode = 'deep' and not exists (select 1 from public.organizations where id = p_org and plan in ('growth', 'scale')) then
    raise exception 'Deep mode comes with the Growth and Scale plans.' using errcode = '22023';
  end if;
  insert into public.app_searches (org_id, user_id, query, mode, used_ai, summary, result)
  values (p_org, auth.uid(), v_query, p_mode, coalesce(p_used_ai, false),
          left(nullif(trim(coalesce(p_summary, '')), ''), 400),
          coalesce(p_result, '{}'::jsonb))
  returning id into v_id;
  return v_id;
end;
$$;

-- How many searches the person may still run today (for the composer).
create or replace function public.my_searches_today()
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.app_searches where user_id = auth.uid() and created_at > now() - interval '1 day';
$$;

-- "Nothing fits — please look for us." Paid plans only.
create or replace function public.request_search_followup(p_search uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  s public.app_searches;
begin
  select * into s from public.app_searches where id = p_search for update;
  if s.id is null or s.user_id <> auth.uid() or not public.is_org_member(s.org_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.organizations where id = s.org_id and plan <> 'free') then
    raise exception 'Asking our team to look for you comes with a paid plan.' using errcode = '22023';
  end if;
  if s.followup_status = 'open' then return; end if;
  if (select count(*) from public.app_searches
      where org_id = s.org_id and followup_status = 'open') >= 10 then
    raise exception 'Your company already has 10 requests with our team. We''ll get back to you on those first.' using errcode = '22023';
  end if;
  update public.app_searches set followup_status = 'open', followup_at = now(), followup_note = null where id = p_search;
end;
$$;

-- Pivotroom admins: the open "look for us" requests, oldest first.
create or replace function public.admin_search_followups()
returns table (id uuid, org_id uuid, org_name text, org_plan text, user_name text, query text, summary text,
               followup_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  return query
    select s.id, s.org_id, o.name, o.plan, coalesce(p.full_name, 'Someone'), s.query, s.summary, s.followup_at
      from public.app_searches s
      join public.organizations o on o.id = s.org_id
      left join public.profiles p on p.id = s.user_id
     where s.followup_status = 'open'
     order by s.followup_at;
end;
$$;

-- Pivotroom admins close a request with a short note the person sees.
create or replace function public.admin_close_search_followup(p_search uuid, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_note text := left(trim(coalesce(p_note, '')), 1000);
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  if char_length(v_note) < 5 then
    raise exception 'Write a short note for the company.' using errcode = '22023';
  end if;
  update public.app_searches
     set followup_status = 'done', followup_note = v_note, followup_closed_by = auth.uid()
   where id = p_search and followup_status = 'open';
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Company search
-- ---------------------------------------------------------------------
-- p_terms: words and short phrases (from the AI's understanding, or the
-- query's own words). Any term may match; more and better matches rank
-- higher, and a match on a region the company serves adds a little.
create or replace function public.search_companies(p_org uuid, p_terms text[], p_regions text[] default '{}',
                                                   p_limit integer default 20)
returns table (id uuid, name text, industry text, company_type text, city text, regions_served text[],
               offers text[], products_services text[], description text, size_range text, rank real)
language plpgsql stable security definer set search_path = public as $$
declare
  v_terms text[];
  v_q tsquery;
begin
  if not public.is_org_member(p_org) then raise exception 'not authorized' using errcode = '42501'; end if;
  select array_agg(t) into v_terms from (
    select distinct left(trim(regexp_replace(x, '[^[:alnum:][:space:]-]', ' ', 'g')), 60) as t
      from unnest(coalesce(p_terms, '{}')) as x
  ) s where char_length(t) >= 2;
  if v_terms is null then return; end if;
  v_terms := v_terms[1:20];
  -- Each term is an AND of its words; terms are OR-ed together.
  select string_agg('(' || q::text || ')', ' | ')::tsquery into v_q
    from (select plainto_tsquery('english', t) as q from unnest(v_terms) t) s
   where q::text <> '';
  if v_q is null then return; end if;
  return query
    select o.id, o.name, o.industry, o.company_type, o.city, o.regions_served, o.offers, o.products_services,
           left(o.description, 400), o.size_range,
           (ts_rank(o.search_doc, v_q)
            + case when coalesce(cardinality(p_regions), 0) > 0
                        and exists (select 1 from unnest(o.regions_served || coalesce(o.city, '')) r, unnest(p_regions) w
                                    where lower(r) = lower(w))
                   then 0.2 else 0 end)::real as rank
      from public.organizations o
     where o.id <> p_org
       and public.org_is_matchable(o)
       and public.org_can_appear(o.id, o.plan)
       and o.search_doc @@ v_q
       and not exists (select 1 from public.outreach_blocks b where b.org_id = o.id and b.blocked_org_id = p_org)
     order by rank desc, o.name
     limit least(greatest(coalesce(p_limit, 20), 1), 40);
end;
$$;

-- One company's public card, for the reach-out page.
create or replace function public.company_card(p_org uuid, p_company uuid)
returns table (id uuid, name text, industry text, company_type text, city text, regions_served text[],
               offers text[], description text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_org_member(p_org) then raise exception 'not authorized' using errcode = '42501'; end if;
  return query
    select o.id, o.name, o.industry, o.company_type, o.city, o.regions_served, o.offers, left(o.description, 400)
      from public.organizations o
     where o.id = p_company and o.id <> p_org and public.org_is_matchable(o)
       and not exists (select 1 from public.outreach_blocks b where b.org_id = o.id and b.blocked_org_id = p_org);
end;
$$;

-- ---------------------------------------------------------------------
-- 4. Reaching out from a search (no opportunity behind it)
-- ---------------------------------------------------------------------
create or replace function public.start_direct_outreach(p_org uuid, p_company uuid, p_body text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_body text := trim(coalesce(p_body, ''));
  v_from public.organizations;
  v_to public.organizations;
  v_thread public.outreach_threads;
begin
  if auth.uid() is null or not public.is_org_member(p_org) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select * into v_from from public.organizations where id = p_org;
  select * into v_to from public.organizations where id = p_company;
  if v_to.id is null or v_to.id = v_from.id or not public.org_is_matchable(v_to) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if v_from.plan = 'free' and public.org_trial_state(v_from) <> 'active' then
    raise exception 'Reaching out to companies comes with a plan.' using errcode = '22023';
  end if;
  if v_from.suspended_at is not null then
    raise exception 'This company isn''t taking new requests right now.' using errcode = '22023';
  end if;
  if char_length(v_body) < 20 then
    raise exception 'Write a little more (at least 20 characters) so they know why you''re reaching out.' using errcode = '22023';
  end if;
  if char_length(v_body) > 2000 then
    raise exception 'Keep the first message under 2,000 characters.' using errcode = '22023';
  end if;
  if exists (select 1 from public.outreach_blocks where org_id = v_to.id and blocked_org_id = v_from.id) then
    raise exception 'This company isn''t taking new requests right now.' using errcode = '22023';
  end if;
  if exists (select 1 from public.outreach_threads
             where least(from_org, to_org) = least(v_from.id, v_to.id)
               and greatest(from_org, to_org) = greatest(v_from.id, v_to.id)
               and status in ('pending', 'accepted')) then
    raise exception 'You already have a conversation with %. Open it under Messages.', v_to.name using errcode = '22023';
  end if;
  if exists (select 1 from public.outreach_threads
             where from_org = v_from.id and to_org = v_to.id and status = 'declined'
               and responded_at > now() - interval '30 days') then
    raise exception '% declined a request from your company in the last 30 days.', v_to.name using errcode = '22023';
  end if;
  if (select count(*) from public.outreach_threads where from_org = v_from.id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Your company can start 10 new conversations a day. Please try again tomorrow.' using errcode = '22023';
  end if;

  insert into public.outreach_threads (from_org, to_org, opportunity_id, created_by)
  values (v_from.id, v_to.id, null, auth.uid()) returning * into v_thread;
  insert into public.outreach_messages (thread_id, sender_org, sender_user, body)
  values (v_thread.id, v_from.id, auth.uid(), v_body);
  insert into public.outreach_reads (thread_id, user_id, read_at) values (v_thread.id, auth.uid(), clock_timestamp())
    on conflict (thread_id, user_id) do update set read_at = clock_timestamp();
  perform public.outreach_notify(v_thread, 'to', format('New request from %s', v_from.name), v_body);
  return v_thread.id;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Grants
-- ---------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'org_ai_allowance(uuid)',
    'save_app_search(uuid, text, text, boolean, text, jsonb)',
    'my_searches_today()',
    'request_search_followup(uuid)',
    'admin_search_followups()',
    'admin_close_search_followup(uuid, text)',
    'search_companies(uuid, text[], text[], integer)',
    'company_card(uuid, uuid)',
    'start_direct_outreach(uuid, uuid, text)'
  ]
  loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated, service_role', f);
  end loop;
  foreach f in array array['ai_month_start()', 'plan_ai_month_etb(text)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated, service_role', f);
  end loop;
end $$;
