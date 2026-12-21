-- 080: Interests & Weekly Opportunities (Pivotroom v3, plan v2 §4).
--
-- Employees save what their company is looking for ("interests"). Every
-- Saturday 20:00 (Addis) a weekly run is PREPARED with a preview; it only
-- starts when a Pivotroom admin clicks "Start matching". Each active
-- interest is matched against VERIFIED, sufficiently complete company
-- profiles, database-first (full-text + structured overlap + mutual fit; no
-- AI needed). Admins release the run and employees see the results from
-- Monday 08:00 (or straight away if released later). Opportunities then
-- move through a simple pipeline with notes.
--
-- Plans: free (no interests), starter 2 / growth 8 / scale 16 new interests
-- per company per month; interests pause after 90 days without activity.
-- Free trial (owner decision 2026-12-20, section 2b): a free company gets
-- ONE interest: up to 3 matches straight away, up to 3 more on the next
-- Monday, then the following Monday's matches are found but LOCKED (count
-- only) until the company picks a plan. 14 days from the first match; one
-- rewrite; one trial per person; no manual search for trial interests.
-- Requires 079. Non-destructive: new columns, tables and functions only.

-- ---------------------------------------------------------------------
-- 1. Company profile fields used for matching, plan, completeness
-- ---------------------------------------------------------------------
alter table public.organizations
  add column if not exists plan text not null default 'free',
  add column if not exists company_type text,
  add column if not exists products_services text[] not null default '{}',
  add column if not exists regions_served text[] not null default '{}',
  add column if not exists search_doc tsvector,
  add column if not exists matching_updated_at timestamptz not null default now(),
  -- Free trial (section 2b)
  add column if not exists trial_started_at timestamptz,
  add column if not exists trial_first_match_at timestamptz,
  add column if not exists trial_ends_at timestamptz,
  add column if not exists trial_weekly_done boolean not null default false,
  add column if not exists trial_teaser_done boolean not null default false,
  add column if not exists trial_rewrites integer not null default 0,
  add column if not exists trial_converted_at timestamptz,
  -- Chose a plan during the trial or within 7 days after: 13 months for 12.
  add column if not exists bonus_month boolean not null default false;

alter table public.organizations drop constraint if exists organizations_plan_check;
alter table public.organizations
  add constraint organizations_plan_check check (plan in ('free', 'starter', 'growth', 'scale'));

grant update (company_type, products_services, regions_served) on public.organizations to authenticated;

-- 0-100: how much of the profile matching relies on is filled in.
create or replace function public.org_profile_completeness(o public.organizations)
returns integer language sql immutable set search_path = public as $$
  select
    (case when char_length(coalesce(o.name, '')) >= 2 then 10 else 0 end)
  + (case when nullif(trim(coalesce(o.industry, '')), '') is not null then 15 else 0 end)
  + (case when nullif(trim(coalesce(o.company_type, '')), '') is not null then 15 else 0 end)
  + (case when char_length(coalesce(o.description, '')) >= 40 then 15 else 0 end)
  + least(25, 8 * (coalesce(cardinality(o.offers), 0) + coalesce(cardinality(o.products_services), 0)))
  + (case when coalesce(cardinality(o.regions_served), 0) > 0 then 20
          when nullif(trim(coalesce(o.city, '')), '') is not null then 10 else 0 end);
$$;

-- Keep the search document and "matching changed" time up to date.
create or replace function public.organizations_search_doc()
returns trigger language plpgsql set search_path = public as $$
begin
  new.search_doc :=
    setweight(to_tsvector('english', coalesce(new.name, '')), 'B')
    || setweight(to_tsvector('english', coalesce(new.industry, '') || ' ' || coalesce(new.company_type, '')), 'A')
    || setweight(to_tsvector('english', array_to_string(new.offers, ' ') || ' ' || array_to_string(new.products_services, ' ')), 'A')
    || setweight(to_tsvector('english', coalesce(new.description, '')), 'C')
    || setweight(to_tsvector('english', array_to_string(new.regions_served, ' ') || ' ' || coalesce(new.city, '')), 'D');
  if tg_op = 'INSERT'
     or new.name is distinct from old.name or new.industry is distinct from old.industry
     or new.company_type is distinct from old.company_type or new.offers is distinct from old.offers
     or new.needs is distinct from old.needs or new.products_services is distinct from old.products_services
     or new.regions_served is distinct from old.regions_served or new.description is distinct from old.description
     or new.city is distinct from old.city or new.verification_status is distinct from old.verification_status then
    new.matching_updated_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists organizations_search_doc on public.organizations;
create trigger organizations_search_doc before insert or update on public.organizations
  for each row execute function public.organizations_search_doc();
update public.organizations set name = name;  -- fill search_doc for existing rows
create index if not exists organizations_search_doc_idx on public.organizations using gin (search_doc);

-- A company can be recommended only when verified, active and complete enough.
create or replace function public.org_is_matchable(o public.organizations)
returns boolean language sql immutable set search_path = public as $$
  select o.verification_status = 'verified' and o.suspended_at is null
         and public.org_profile_completeness(o) >= 60;
$$;

-- Pivotroom admins set a company's plan and verification (billing and the
-- verification queue come later; this is the switch they will use).
-- Choosing a paid plan after a free trial unlocks the locked matches and,
-- within 7 days of the trial's end, earns the 13th month.
create or replace function public.admin_set_org_plan(p_org uuid, p_plan text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  update public.organizations set
    plan = p_plan,
    bonus_month = bonus_month or (p_plan <> 'free' and trial_started_at is not null and trial_converted_at is null
                                  and (trial_ends_at is null or now() <= trial_ends_at + interval '7 days')),
    trial_converted_at = case when p_plan <> 'free' and trial_started_at is not null and trial_converted_at is null
                              then now() else trial_converted_at end
  where id = p_org;
  if p_plan <> 'free' then
    update public.opportunities set locked = false, updated_at = now() where org_id = p_org and locked;
  end if;
end;
$$;
create or replace function public.admin_set_org_verification(p_org uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  update public.organizations
    set verification_status = p_status,
        verified_at = case when p_status = 'verified' then now() else verified_at end
    where id = p_org;
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Interests
-- ---------------------------------------------------------------------
create table if not exists public.interests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  raw_text text not null,
  objective text,
  category text not null default 'other',
  industries text[] not null default '{}',
  company_types text[] not null default '{}',
  needs text[] not null default '{}',
  regions text[] not null default '{}',
  commercial_terms text,
  qualifications text,
  timeframe text,
  constraints_text text,
  status text not null default 'draft',
  visibility text not null default 'admins',
  trial boolean not null default false,           -- the free-trial interest
  query_doc tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  activated_at timestamptz,
  last_activity_at timestamptz not null default now(),
  matching_updated_at timestamptz not null default now(),
  last_run_id uuid,
  -- Companies that still fit and haven't been shown (after the last run);
  -- 0 = the interest has run out of matches for now. Null = not known yet.
  remaining_count integer,
  ran_out_at timestamptz,
  constraint interests_status_check check (status in ('draft', 'active', 'paused', 'archived')),
  constraint interests_visibility_check check (visibility in ('me', 'admins', 'company')),
  constraint interests_category_check check (category in (
    'distributors', 'suppliers', 'clients', 'partners', 'sponsors', 'financing',
    'service_providers', 'trade', 'other')),
  constraint interests_text_lengths check (
    char_length(title) between 3 and 120 and char_length(raw_text) between 10 and 2000
    and (objective is null or char_length(objective) <= 400)
    and (commercial_terms is null or char_length(commercial_terms) <= 400)
    and (qualifications is null or char_length(qualifications) <= 400)
    and (timeframe is null or char_length(timeframe) <= 100)
    and (constraints_text is null or char_length(constraints_text) <= 400)
  )
);
create index if not exists interests_org_idx on public.interests (org_id, status);
create index if not exists interests_owner_idx on public.interests (owner_user_id);

create or replace function public.interests_query_doc()
returns trigger language plpgsql set search_path = public as $$
begin
  new.query_doc :=
    setweight(to_tsvector('english', array_to_string(new.needs, ' ') || ' ' || array_to_string(new.company_types, ' ')), 'A')
    || setweight(to_tsvector('english', array_to_string(new.industries, ' ') || ' ' || coalesce(new.title, '')), 'B')
    || setweight(to_tsvector('english', coalesce(new.objective, '') || ' ' || coalesce(new.raw_text, '')), 'C');
  new.updated_at := now();
  if tg_op = 'INSERT' or new.needs is distinct from old.needs or new.company_types is distinct from old.company_types
     or new.industries is distinct from old.industries or new.regions is distinct from old.regions
     or new.raw_text is distinct from old.raw_text or new.category is distinct from old.category then
    new.matching_updated_at := now();
    new.remaining_count := null;
    new.ran_out_at := null;
  end if;
  return new;
end;
$$;
drop trigger if exists interests_query_doc on public.interests;
create trigger interests_query_doc before insert or update on public.interests
  for each row execute function public.interests_query_doc();

-- Who may see an interest (and its opportunities and notes).
create or replace function public.can_see_interest(p_interest uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.interests i
    where i.id = p_interest and (
      i.owner_user_id = auth.uid()
      or (i.visibility in ('admins', 'company') and public.is_org_admin(i.org_id))
      or (i.visibility = 'company' and public.is_org_member(i.org_id))
    )
  ) or public.is_admin();
$$;

alter table public.interests enable row level security;
revoke all on public.interests from anon, authenticated;
grant select on public.interests to authenticated;
drop policy if exists interests_select on public.interests;
create policy interests_select on public.interests for select to authenticated
  using ((select public.can_see_interest(id)));

-- New interests per company per calendar month (Addis time).
create or replace function public.interest_monthly_limit(p_plan text)
returns integer language sql immutable as $$
  select case p_plan when 'starter' then 2 when 'growth' then 8 when 'scale' then 16 else 0 end;
$$;

create or replace function public.interest_allowance(p_org uuid)
returns table (plan text, monthly_limit integer, used_this_month integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.is_org_member(p_org) or public.is_admin()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return query
    select o.plan, public.interest_monthly_limit(o.plan),
      (select count(*)::integer from public.interests i
        where i.org_id = p_org and i.activated_at is not null and not i.trial
          and date_trunc('month', i.activated_at at time zone 'Africa/Addis_Ababa')
            = date_trunc('month', now() at time zone 'Africa/Addis_Ababa'))
    from public.organizations o where o.id = p_org;
end;
$$;

-- ---------------------------------------------------------------------
-- 2b. Free trial
-- ---------------------------------------------------------------------
-- One free trial per person, whichever company they start it for.
create table if not exists public.trial_claims (
  user_id uuid primary key references auth.users (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete cascade,
  claimed_at timestamptz not null default now()
);
alter table public.trial_claims enable row level security;
revoke all on public.trial_claims from anon, authenticated;

-- available: free, never tried. waiting: trial interest approved, no match
-- yet (the 14 days haven't started). active: in the 14 days. ended: over,
-- no plan. converted: chose a plan after a trial. none: paid, no trial.
create or replace function public.org_trial_state(o public.organizations)
returns text language sql stable as $$
  select case
    when o.plan <> 'free' then case when o.trial_started_at is not null then 'converted' else 'none' end
    when o.trial_started_at is null then 'available'
    when o.trial_first_match_at is null then 'waiting'
    when now() < o.trial_ends_at then 'active'
    else 'ended' end;
$$;

-- Clean one free-text list from the app: trimmed, non-empty, max 12 x 80.
create or replace function public.clean_text_list(p jsonb)
returns text[] language sql immutable as $$
  select coalesce(array_agg(left(trim(v), 80)), '{}')
  from (select value as v from jsonb_array_elements_text(coalesce(p, '[]'::jsonb)) limit 12) s
  where trim(v) <> '';
$$;

-- Creates (draft) or creates-and-activates an interest. p jsonb keys:
-- title, raw_text, objective, category, industries[], company_types[],
-- needs[], regions[], commercial_terms, qualifications, timeframe,
-- constraints_text, visibility.
create or replace function public.save_interest(p_org uuid, p jsonb, p_activate boolean default false, p_id uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_org public.organizations;
  v_id uuid := p_id;
  v_existing public.interests;
  v_used integer;
  v_state text;
  v_trial boolean := false;
begin
  if v_user is null or not public.is_org_member(p_org) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select * into v_org from public.organizations where id = p_org for update;
  v_state := public.org_trial_state(v_org);
  if v_id is not null then
    select * into v_existing from public.interests where id = v_id;
    if v_existing.id is null or v_existing.owner_user_id <> v_user or v_existing.org_id <> p_org then
      raise exception 'not authorized' using errcode = '42501';
    end if;
  end if;

  if public.interest_monthly_limit(v_org.plan) = 0 then
    -- Free plan: only the one free-trial interest (section 2b).
    if v_state = 'available' then
      if v_existing.id is not null and not v_existing.trial then
        raise exception 'not authorized' using errcode = '42501';
      end if;
      if exists (select 1 from public.trial_claims c where c.user_id = v_user and c.org_id <> p_org) then
        raise exception 'You have already used a free trial with another company. Choose a plan to continue.'
          using errcode = '22023';
      end if;
      if v_id is null and exists (select 1 from public.interests i
                                  where i.org_id = p_org and i.trial and i.status <> 'archived') then
        raise exception 'Your free trial includes one interest. Open the one your company already started.'
          using errcode = '22023';
      end if;
      v_trial := true;
    elsif v_state in ('waiting', 'active') and v_existing.trial and v_existing.activated_at is not null then
      if v_org.trial_rewrites >= 1 then
        raise exception 'Your free trial lets you rewrite your interest once. Choose a plan to add or change interests.'
          using errcode = '22023';
      end if;
      v_trial := true;
    elsif v_state in ('waiting', 'active') then
      raise exception 'Your free trial includes one interest. Choose a plan to add more.' using errcode = '22023';
    elsif v_state = 'ended' then
      raise exception 'Your free trial has ended. Choose a plan to keep getting opportunities.' using errcode = '22023';
    else
      raise exception 'Interests are part of the Starter, Growth and Scale plans.' using errcode = '22023';
    end if;
  -- Approving a never-active interest uses one of this month's allowance.
  elsif p_activate and (v_existing.id is null or v_existing.activated_at is null) then
    select used_this_month into v_used from public.interest_allowance(p_org);
    if v_used >= public.interest_monthly_limit(v_org.plan) then
      raise exception 'Your company has used this month''s % new interests. You can add more on the 1st, or pause/edit an existing one.',
        public.interest_monthly_limit(v_org.plan) using errcode = '22023';
    end if;
  end if;

  if v_id is null then
    insert into public.interests (org_id, owner_user_id, title, raw_text, trial)
    values (p_org, v_user, left(trim(coalesce(p->>'title', '')), 120), left(trim(coalesce(p->>'raw_text', '')), 2000), v_trial)
    returning id into v_id;
  end if;

  update public.interests set
    title = left(trim(coalesce(p->>'title', title)), 120),
    raw_text = left(trim(coalesce(p->>'raw_text', raw_text)), 2000),
    objective = nullif(left(trim(coalesce(p->>'objective', '')), 400), ''),
    category = case when p->>'category' in ('distributors', 'suppliers', 'clients', 'partners', 'sponsors',
                 'financing', 'service_providers', 'trade', 'other') then p->>'category' else category end,
    industries = public.clean_text_list(p->'industries'),
    company_types = public.clean_text_list(p->'company_types'),
    needs = public.clean_text_list(p->'needs'),
    regions = public.clean_text_list(p->'regions'),
    commercial_terms = nullif(left(trim(coalesce(p->>'commercial_terms', '')), 400), ''),
    qualifications = nullif(left(trim(coalesce(p->>'qualifications', '')), 400), ''),
    timeframe = nullif(left(trim(coalesce(p->>'timeframe', '')), 100), ''),
    constraints_text = nullif(left(trim(coalesce(p->>'constraints_text', '')), 400), ''),
    visibility = case when p->>'visibility' in ('me', 'admins', 'company') then p->>'visibility' else visibility end,
    status = case when p_activate then 'active' else status end,
    activated_at = case when p_activate and activated_at is null then now() else activated_at end,
    last_activity_at = now()
  where id = v_id;

  -- Free trial: starting it (first approval) or its one rewrite shows the
  -- first matches straight away.
  if v_trial and p_activate and v_existing.activated_at is null then
    update public.organizations set trial_started_at = now() where id = p_org;
    insert into public.trial_claims (user_id, org_id) values (v_user, p_org) on conflict (user_id) do nothing;
    perform public.trial_first_look(v_id);
  elsif v_trial and v_existing.activated_at is not null then
    update public.organizations set trial_rewrites = trial_rewrites + 1 where id = p_org;
    perform public.trial_first_look(v_id);
  end if;
  return v_id;
end;
$$;

-- Pause / reactivate / archive (delete) by the owner. Reactivating doesn't
-- use allowance; a draft must be approved through save_interest.
create or replace function public.set_interest_status(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v public.interests;
begin
  select * into v from public.interests where id = p_id;
  if v.id is null or v.owner_user_id <> auth.uid() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_status not in ('active', 'paused', 'archived') then
    raise exception 'invalid status' using errcode = '22023';
  end if;
  if p_status = 'active' and v.activated_at is null then
    raise exception 'Approve the interest first.' using errcode = '22023';
  end if;
  update public.interests set status = p_status, last_activity_at = now() where id = p_id;
end;
$$;

-- Weekly housekeeping: pause interests with no activity for 90 days.
create or replace function public.pause_stale_interests()
returns integer language sql security definer set search_path = public as $$
  with u as (
    update public.interests set status = 'paused'
    where status = 'active' and last_activity_at < now() - interval '90 days'
    returning 1
  )
  select count(*)::integer from u;
$$;

-- AI structuring calls (daily cap per person and cost tracking). Written
-- by the server with the service role only.
create table if not exists public.interest_ai_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  org_id uuid references public.organizations (id) on delete set null,
  outcome text not null,
  model text,
  input_tokens integer,
  output_tokens integer,
  estimated_cost_usd numeric(10, 6),
  created_at timestamptz not null default now()
);
create index if not exists interest_ai_requests_user_idx on public.interest_ai_requests (user_id, created_at);
alter table public.interest_ai_requests enable row level security;
revoke all on public.interest_ai_requests from anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. Weekly runs, opportunities, notes, history
-- ---------------------------------------------------------------------
create table if not exists public.weekly_runs (
  id uuid primary key default gen_random_uuid(),
  week_start date not null unique,              -- the Saturday
  status text not null default 'prepared',
  paid_only boolean not null default true,
  preview jsonb not null default '{}'::jsonb,
  prepared_at timestamptz not null default now(),
  started_at timestamptz,
  started_by uuid references auth.users (id),
  finished_at timestamptz,
  released_at timestamptz,
  released_by uuid references auth.users (id),
  skip_reason text,
  interests_total integer not null default 0,
  interests_done integer not null default 0,
  pairs_scored integer not null default 0,
  opportunities_created integer not null default 0,
  explanations integer not null default 0,
  unmet_interests integer not null default 0,
  ran_out_interests integer not null default 0,
  resurfaced integer not null default 0,
  cost_etb numeric(10, 2) not null default 0,
  constraint weekly_runs_status_check check (status in ('prepared', 'running', 'done', 'released', 'skipped'))
);
alter table public.weekly_runs enable row level security;
revoke all on public.weekly_runs from anon, authenticated;
grant select on public.weekly_runs to authenticated;
drop policy if exists weekly_runs_admin on public.weekly_runs;
create policy weekly_runs_admin on public.weekly_runs for select to authenticated using ((select public.is_admin()));

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  interest_id uuid not null references public.interests (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete cascade,
  company_org_id uuid not null references public.organizations (id) on delete cascade,
  run_id uuid references public.weekly_runs (id) on delete set null,
  source text not null default 'weekly',
  score numeric(5, 4) not null,
  score_parts jsonb not null default '{}'::jsonb,
  reason text,
  reason_by_ai boolean not null default false,
  locked boolean not null default false,          -- free trial: found, shown only as a count
  status text not null default 'new',
  visible_from timestamptz,
  seen_at timestamptz,
  -- Shown again because the company changed in a way that matters to this
  -- interest (a new region or product). Set in a run, shown at release.
  resurface_run_id uuid references public.weekly_runs (id) on delete set null,
  resurfaced_at timestamptz,
  update_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint opportunities_status_check check (status in (
    'new', 'saved', 'reviewing', 'contacted', 'interested', 'meeting', 'negotiation', 'won', 'lost', 'dismissed')),
  constraint opportunities_source_check check (source in ('weekly', 'instant', 'chat', 'manual', 'trial')),
  unique (interest_id, company_org_id)
);
create index if not exists opportunities_org_idx on public.opportunities (org_id, visible_from);
create index if not exists opportunities_run_idx on public.opportunities (run_id);

create table if not exists public.opportunity_notes (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now(),
  constraint opportunity_notes_length check (char_length(body) between 1 and 2000)
);
create table if not exists public.opportunity_events (
  id bigint generated always as identity primary key,
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  from_status text,
  to_status text not null,
  actor_id uuid references auth.users (id) on delete set null,
  at timestamptz not null default now()
);

alter table public.opportunities enable row level security;
alter table public.opportunity_notes enable row level security;
alter table public.opportunity_events enable row level security;
revoke all on public.opportunities, public.opportunity_notes, public.opportunity_events from anon, authenticated;
grant select on public.opportunities, public.opportunity_notes, public.opportunity_events to authenticated;
drop policy if exists opportunities_select on public.opportunities;
create policy opportunities_select on public.opportunities for select to authenticated
  using ((visible_from is not null and visible_from <= now() and not locked
          and (select public.can_see_interest(interest_id)))
         or (select public.is_admin()));
drop policy if exists opportunity_notes_select on public.opportunity_notes;
create policy opportunity_notes_select on public.opportunity_notes for select to authenticated
  using (exists (select 1 from public.opportunities o where o.id = opportunity_id
                 and (select public.can_see_interest(o.interest_id))));
drop policy if exists opportunity_events_select on public.opportunity_events;
create policy opportunity_events_select on public.opportunity_events for select to authenticated
  using (exists (select 1 from public.opportunities o where o.id = opportunity_id
                 and (select public.can_see_interest(o.interest_id))));

-- Free trial: up to 3 matches straight away (never more than 6 visible in
-- the whole trial). Starts the 14 days at the first match. Internal only.
create or replace function public.trial_first_look(p_interest uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_int public.interests;
  v_org public.organizations;
  v_visible integer;
  v_n integer := 0;
  c record;
begin
  select * into v_int from public.interests where id = p_interest;
  select * into v_org from public.organizations where id = v_int.org_id for update;
  if v_int.id is null or not v_int.trial or public.org_trial_state(v_org) not in ('waiting', 'active') then
    return 0;
  end if;
  select count(*) into v_visible from public.opportunities where interest_id = p_interest and not locked;
  for c in select * from public.interest_candidates(p_interest, least(3, greatest(0, 6 - v_visible)), 0.45) loop
    insert into public.opportunities (interest_id, org_id, company_org_id, source, score, score_parts, reason, visible_from)
    values (p_interest, v_int.org_id, c.company_org_id, 'trial', c.score,
            jsonb_build_object('keyword', c.keyword, 'structured', c.structured, 'mutual', c.mutual,
                               'quality', c.quality, 'freshness', c.freshness,
                               'regions', c.matched_regions, 'terms', c.matched_terms),
            public.opportunity_reason_template(c.matched_regions, c.matched_terms, c.mutual), now())
    on conflict (interest_id, company_org_id) do nothing;
    if found then v_n := v_n + 1; end if;
  end loop;
  if v_n > 0 and v_org.trial_first_match_at is null then
    update public.organizations set trial_first_match_at = now(), trial_ends_at = now() + interval '14 days'
    where id = v_org.id;
  end if;
  return v_n;
end;
$$;

-- What the app shows about the trial (members of the company).
create or replace function public.trial_info(p_org uuid)
returns table (state text, started_at timestamptz, first_match_at timestamptz, ends_at timestamptz,
               visible_count integer, locked_count integer, rewrites_left integer, bonus_until timestamptz,
               bonus_month boolean, used_elsewhere boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.is_org_member(p_org) or public.is_admin()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return query
    select public.org_trial_state(o), o.trial_started_at, o.trial_first_match_at, o.trial_ends_at,
      (select count(*)::integer from public.opportunities op join public.interests i on i.id = op.interest_id
        where op.org_id = o.id and i.trial and not op.locked and op.visible_from <= now()),
      (select count(*)::integer from public.opportunities op
        where op.org_id = o.id and op.locked and op.visible_from <= now()),
      greatest(0, 1 - o.trial_rewrites),
      o.trial_ends_at + interval '7 days',
      o.bonus_month,
      exists (select 1 from public.trial_claims c where c.user_id = auth.uid() and c.org_id <> o.id)
    from public.organizations o where o.id = p_org;
end;
$$;

-- Interests with no match in Pivotroom yet: the team looks for companies
-- outside the app by hand. One row per interest.
create table if not exists public.interest_followups (
  interest_id uuid primary key references public.interests (id) on delete cascade,
  run_id uuid references public.weekly_runs (id) on delete set null,
  status text not null default 'open',
  -- no_match: never had a match. ran_out: has seen every company that fits.
  kind text not null default 'no_match',
  admin_note text,
  first_unmet_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  handled_by uuid references auth.users (id) on delete set null,
  constraint interest_followups_status_check check (status in ('open', 'searching', 'matched', 'closed')),
  constraint interest_followups_kind_check check (kind in ('no_match', 'ran_out')),
  constraint interest_followups_note_length check (admin_note is null or char_length(admin_note) <= 2000)
);
create index if not exists interest_followups_status_idx on public.interest_followups (status, first_unmet_at);
alter table public.interest_followups enable row level security;
revoke all on public.interest_followups from anon, authenticated;
grant select on public.interest_followups to authenticated;
drop policy if exists interest_followups_admin on public.interest_followups;
create policy interest_followups_admin on public.interest_followups for select to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- 4. Matching (database only)
-- ---------------------------------------------------------------------
-- OR-query of an interest's words, so any overlap counts (ranked by weight).
create or replace function public.interest_or_query(p_doc tsvector)
returns tsquery language sql immutable as $$
  select case when p_doc is null or p_doc = ''::tsvector then null
    else to_tsquery('english', array_to_string(array(
      select quote_literal(lexeme) from unnest(p_doc) where length(lexeme) >= 3), ' | ')) end;
$$;

create or replace function public.lower_list(p text[])
returns text[] language sql immutable as $$
  select coalesce(array_agg(lower(trim(x))), '{}') from unnest(p) x where trim(x) <> '';
$$;

-- Free companies appear in other companies' results at most 3 times a
-- calendar month (Addis time). Waived for the first 6 months after launch
-- (owner decision 2026-12-21), so early subscribers get real results.
-- Launch = platform_settings.launched_at: set when this migration runs on a
-- site that is already open, else when the waitlist is switched off; admins
-- can correct it on Admin -> Weekly matching. Not set = not launched = no cap.
alter table public.platform_settings add column if not exists launched_at timestamptz;
update public.platform_settings set launched_at = now() where id and launched_at is null and not waitlist_mode;

create or replace function public.set_waitlist_mode(p_on boolean)
returns boolean language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  update public.platform_settings
    set waitlist_mode = p_on, updated_at = now(),
        launched_at = case when not p_on and launched_at is null then now() else launched_at end
    where id;
  return p_on;
end;
$$;
revoke execute on function public.set_waitlist_mode(boolean) from public;
grant execute on function public.set_waitlist_mode(boolean) to authenticated;

-- When the free-company cap starts to apply (null: not launched yet).
create or replace function public.free_cap_from()
returns timestamptz language sql stable security definer set search_path = public as $$
  select launched_at + interval '6 months' from public.platform_settings where id;
$$;

-- Times a company was put in other companies' results this month
-- (admin-added matches don't count).
create or replace function public.org_month_appearances(p_org uuid)
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.opportunities op
  where op.company_org_id = p_org and op.source <> 'manual'
    and op.created_at >= (date_trunc('month', now() at time zone 'Africa/Addis_Ababa') at time zone 'Africa/Addis_Ababa');
$$;

create or replace function public.org_can_appear(p_org uuid, p_plan text)
returns boolean language sql stable security definer set search_path = public as $$
  select p_plan <> 'free'
      or coalesce(now() < public.free_cap_from(), true)
      or public.org_month_appearances(p_org) < 3;
$$;

-- For the company's own settings page: is the cap on, and how many are left.
create or replace function public.free_appearance_info(p_org uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_org_member(p_org) and not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'cap_from', public.free_cap_from(),
    'cap_on', coalesce(now() >= public.free_cap_from(), false),
    'used', public.org_month_appearances(p_org),
    'limit', 3);
end;
$$;

create or replace function public.admin_set_launch_date(p_date date)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  update public.platform_settings
    set launched_at = case when p_date is null then null
                           else (p_date::timestamp at time zone 'Africa/Addis_Ababa') end,
        updated_at = now()
    where id;
end;
$$;

-- Top candidates for one interest with score parts (no AI).
-- base = 0.45 keyword + 0.25 structured + 0.15 mutual (only when already
-- relevant) + 0.10 quality + 0.05 freshness; then x0.6 when the interest
-- names regions the company doesn't serve and x0.7 when it names company
-- types the company isn't. A "need" counts as matched only as a whole phrase.
--
-- p_override (jsonb with regions / company_types / needs / industries
-- arrays) scores the interest as if those fields were different: used to
-- count how many more companies a wider interest would find.
-- p_shown = false: companies not shown yet for this interest;
-- p_shown = true: only companies already shown (to spot ones that changed).
create or replace function public.interest_scored(p_interest uuid, p_override jsonb default null,
                                                  p_shown boolean default false, p_threshold numeric default 0.45)
returns table (company_org_id uuid, score numeric, keyword numeric, structured numeric, mutual numeric,
               quality numeric, freshness numeric, matched_regions text[], matched_terms text[])
language sql stable security definer set search_path = public as $$
  with i0 as (
    select it.id, it.org_id, it.title, it.objective, it.raw_text,
           case when p_override ? 'regions' then public.clean_text_list(p_override->'regions') else it.regions end as regions,
           case when p_override ? 'company_types' then public.clean_text_list(p_override->'company_types') else it.company_types end as company_types,
           case when p_override ? 'needs' then public.clean_text_list(p_override->'needs') else it.needs end as needs,
           case when p_override ? 'industries' then public.clean_text_list(p_override->'industries') else it.industries end as industries
    from public.interests it where it.id = p_interest
  ),
  i as (
    -- Same text weighting as interests_query_doc().
    select i0.*, public.interest_or_query(
             setweight(to_tsvector('english', array_to_string(i0.needs, ' ') || ' ' || array_to_string(i0.company_types, ' ')), 'A')
             || setweight(to_tsvector('english', array_to_string(i0.industries, ' ') || ' ' || coalesce(i0.title, '')), 'B')
             || setweight(to_tsvector('english', coalesce(i0.objective, '') || ' ' || coalesce(i0.raw_text, '')), 'C')) as q,
           public.lower_list(i0.regions) as lregions,
           public.lower_list(i0.company_types) as ltypes, public.lower_list(i0.industries) as linds,
           (select o.offers || o.products_services from public.organizations o where o.id = i0.org_id) as my_offers
    from i0
  ),
  c as (
    select o.id, o.search_doc, o.verification_status, o.matching_updated_at, o.needs,
           public.org_profile_completeness(o) as completeness,
           public.lower_list(o.regions_served || coalesce(o.city, '')) as lregions,
           lower(coalesce(o.company_type, '')) as ltype, lower(coalesce(o.industry, '')) as lind
    from public.organizations o, i
    where public.org_is_matchable(o) and o.id <> i.org_id
      and exists (select 1 from public.opportunities op where op.interest_id = i.id and op.company_org_id = o.id) = p_shown
      and (p_shown or public.org_can_appear(o.id, o.plan))
  ),
  s as (
    select c.id,
      least(1.0, 2 * ts_rank_cd(c.search_doc, i.q, 32))::numeric as keyword,
      (
        (case when cardinality(i.lregions) = 0 then 0.5
              when c.lregions && i.lregions then 1.0 else 0.0 end) * 0.4
      + (case when cardinality(i.ltypes) = 0 then 0.5
              when exists (select 1 from unnest(i.ltypes) t where c.ltype <> '' and (c.ltype like '%' || t || '%' or t like '%' || c.ltype || '%')) then 1.0 else 0.0 end) * 0.35
      + (case when cardinality(i.linds) = 0 then 0.5
              when exists (select 1 from unnest(i.linds) t where c.lind <> '' and (c.lind like '%' || t || '%' or t like '%' || c.lind || '%')) then 1.0 else 0.0 end) * 0.25
      )::numeric as structured,
      (case when cardinality(c.needs) = 0 or cardinality(i.my_offers) = 0 then 0
            else least(1.0, coalesce(2 * ts_rank_cd(to_tsvector('english', array_to_string(c.needs, ' ')),
                   public.interest_or_query(to_tsvector('english', array_to_string(i.my_offers, ' '))), 32), 0)) end)::numeric as mutual,
      (least(1.0, c.completeness / 100.0) * 0.7 + 0.3)::numeric as quality,
      (case when c.matching_updated_at > now() - interval '30 days' then 1.0 else 0.4 end)::numeric as freshness,
      (select coalesce(array_agg(r), '{}') from unnest(i.regions) r where lower(trim(r)) = any (c.lregions)) as matched_regions,
      (select coalesce(array_agg(n), '{}') from unnest(i.needs) n
         where c.search_doc @@ phraseto_tsquery('english', n)) as matched_terms,
      (cardinality(i.lregions) > 0 and not (c.lregions && i.lregions)) as region_miss,
      (cardinality(i.ltypes) > 0 and not exists (select 1 from unnest(i.ltypes) t
         where c.ltype <> '' and (c.ltype like '%' || t || '%' or t like '%' || c.ltype || '%'))) as type_miss,
      -- Per need: 1 for the whole phrase, else 0.7 x the share of its words.
      (select coalesce(sum(case when c.search_doc @@ phraseto_tsquery('english', n) then 1.0
                                else 0.7 * coalesce((select count(*) filter (where c.search_doc @@ quote_literal(l)::tsquery)::numeric
                                                            / nullif(count(*), 0)
                                                     from unnest(tsvector_to_array(to_tsvector('english', n))) l), 0) end), 0)
         from unnest(i.needs) n) as needs_cov,
      cardinality(i.needs) as needs_n
    from c, i
    where i.q is not null
  ),
  k as (
    -- Keyword strength blends word overlap with how much of the interest's
    -- needs the company covers (whole phrases count most).
    select s.*, (case when s.needs_n > 0
                      then 0.5 * s.keyword + 0.5 * s.needs_cov / s.needs_n
                      else s.keyword end) as kw
    from s
  ),
  f as (
    select k.*,
      (0.45 * k.kw + 0.25 * k.structured + 0.15 * (case when k.kw >= 0.4 then k.mutual else 0 end)
        + 0.10 * k.quality + 0.05 * k.freshness)
      * (case when k.region_miss then 0.6 else 1 end) * (case when k.type_miss then 0.7 else 1 end) as total
    from k
  )
  select f.id, round(f.total, 4),
         round(f.kw, 4), round(f.structured, 4), round(f.mutual, 4), round(f.quality, 4), round(f.freshness, 4),
         f.matched_regions, f.matched_terms
  from f
  where (f.kw > 0 or f.structured >= 0.75) and f.total >= p_threshold
  order by 2 desc;
$$;

-- Top new candidates for one interest (not shown before).
create or replace function public.interest_candidates(p_interest uuid, p_limit integer default 5, p_threshold numeric default 0.45)
returns table (company_org_id uuid, score numeric, keyword numeric, structured numeric, mutual numeric,
               quality numeric, freshness numeric, matched_regions text[], matched_terms text[])
language sql stable security definer set search_path = public as $$
  select * from public.interest_scored(p_interest, null, false, p_threshold) s order by s.score desc limit p_limit;
$$;

-- Ways to widen an interest that has run out, with how many more companies
-- each would find (database only, no AI). Best first, at most 4.
create or replace function public.interest_widen_options(p_interest uuid)
returns table (kind text, value text, label text, gain integer)
language plpgsql stable security definer set search_path = public as $$
declare
  v public.interests;
  v_base integer;
begin
  select * into v from public.interests where id = p_interest;
  if v.id is null or not public.can_see_interest(v.id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if v.trial then return; end if;
  select count(*) into v_base from public.interest_scored(v.id, null, false, 0.45);
  return query
    with opts as (
      -- Ethiopia's regions are offered before cities that companies list.
      select 'add_region'::text as k, r.name as val, 'Add ' || r.name as lbl,
             jsonb_build_object('regions', to_jsonb(v.regions || r.name)) as ov, r.pri
      from (select min(x) as name, count(*) as n,
                   case when lower(trim(min(x))) = any (array['addis ababa', 'afar', 'amhara', 'benishangul-gumuz',
                     'central ethiopia', 'dire dawa', 'gambela', 'harari', 'oromia', 'sidama', 'somali',
                     'south ethiopia', 'south west ethiopia', 'tigray']) then 0 else 1 end as pri
            from public.organizations o, unnest(o.regions_served) x
            where public.org_is_matchable(o) and o.id <> v.org_id and trim(x) <> ''
              and not (lower(trim(x)) = any (public.lower_list(v.regions)))
            group by lower(trim(x)) order by pri, n desc limit 4) r
      where cardinality(v.regions) > 0
      union all
      select 'any_region', '', 'Look in every region', jsonb_build_object('regions', '[]'::jsonb), 2
      where cardinality(v.regions) > 0
      union all
      select 'add_type', t.name, 'Also accept: ' || t.name,
             jsonb_build_object('company_types', to_jsonb(v.company_types || t.name)), 1
      from (select min(o.company_type) as name, count(*) as n
            from public.organizations o
            where public.org_is_matchable(o) and o.id <> v.org_id and coalesce(trim(o.company_type), '') <> ''
              and not (lower(trim(o.company_type)) = any (public.lower_list(v.company_types)))
            group by lower(trim(o.company_type)) order by n desc limit 3) t
      where cardinality(v.company_types) > 0
      union all
      select 'any_type', '', 'Accept any type of company', jsonb_build_object('company_types', '[]'::jsonb), 2
      where cardinality(v.company_types) > 0
      union all
      select 'drop_need', n, 'Drop “' || n || '”', jsonb_build_object('needs', to_jsonb(array_remove(v.needs, n))), 1
      from unnest(v.needs) n
      where cardinality(v.needs) >= 2
    ),
    scored as (
      select opts.k, opts.val, opts.lbl, opts.pri,
             ((select count(*) from public.interest_scored(v.id, opts.ov, false, 0.45)) - v_base)::integer as g
      from opts
    ),
    ranked as (
      -- At most two "Add <region>" options.
      select scored.*, row_number() over (partition by scored.k order by scored.g desc, scored.pri) as rn
      from scored where scored.g > 0
    )
    select ranked.k, ranked.val, ranked.lbl, ranked.g from ranked
    where ranked.k <> 'add_region' or ranked.rn <= 2
    order by ranked.g desc, ranked.pri, ranked.k
    limit 4;
end;
$$;

-- The owner widens an interest in one tap (an edit: it doesn't use the
-- monthly allowance). Returns how many companies now fit and are new.
create or replace function public.widen_interest(p_interest uuid, p_kind text, p_value text default null)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v public.interests;
  v_val text := left(trim(coalesce(p_value, '')), 80);
  v_left integer;
begin
  select * into v from public.interests where id = p_interest for update;
  if v.id is null or v.owner_user_id is distinct from auth.uid() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if v.trial or v.status not in ('active', 'paused') then
    raise exception 'This interest can''t be widened.' using errcode = '22023';
  end if;
  if p_kind in ('add_region', 'add_type', 'drop_need') and v_val = '' then
    raise exception 'Choose what to change.' using errcode = '22023';
  end if;
  if p_kind = 'add_region' then
    if lower(v_val) = any (public.lower_list(v.regions)) then return v.remaining_count; end if;
    if cardinality(v.regions) >= 12 then raise exception 'This interest already lists 12 regions.' using errcode = '22023'; end if;
    update public.interests set regions = regions || v_val, last_activity_at = now() where id = v.id;
  elsif p_kind = 'any_region' then
    update public.interests set regions = '{}', last_activity_at = now() where id = v.id;
  elsif p_kind = 'add_type' then
    if lower(v_val) = any (public.lower_list(v.company_types)) then return v.remaining_count; end if;
    if cardinality(v.company_types) >= 12 then raise exception 'This interest already lists 12 company types.' using errcode = '22023'; end if;
    update public.interests set company_types = company_types || v_val, last_activity_at = now() where id = v.id;
  elsif p_kind = 'any_type' then
    update public.interests set company_types = '{}', last_activity_at = now() where id = v.id;
  elsif p_kind = 'drop_need' then
    if cardinality(v.needs) < 2 then raise exception 'Keep at least one thing you need.' using errcode = '22023'; end if;
    update public.interests set needs = array_remove(needs, v_val), last_activity_at = now() where id = v.id;
  else
    raise exception 'invalid change' using errcode = '22023';
  end if;
  select count(*) into v_left from public.interest_scored(v.id, null, false, 0.45);
  update public.interests set remaining_count = v_left,
         ran_out_at = case when v_left = 0 then now() end
  where id = v.id;
  if v_left > 0 then
    update public.interest_followups set status = 'matched', updated_at = now()
    where interest_id = v.id and kind = 'ran_out' and status in ('open', 'searching');
  end if;
  return v_left;
end;
$$;

-- Plain-language reason from the score parts (used when no AI is available).
create or replace function public.opportunity_reason_template(p_regions text[], p_terms text[], p_mutual numeric)
returns text language sql immutable as $$
  select trim(concat_ws(' ',
    case when cardinality(p_terms) > 0 then 'Offers what you need: ' || array_to_string(p_terms, ', ') || '.' end,
    case when cardinality(p_regions) > 0 then 'Works in ' || array_to_string(p_regions, ', ') || '.' end,
    case when p_mutual >= 0.3 then 'They are also looking for what your company offers (mutual fit).' end,
    case when cardinality(p_terms) = 0 and cardinality(p_regions) = 0 then 'Their profile closely matches your interest.' end
  ));
$$;

-- ---------------------------------------------------------------------
-- 5. Weekly run lifecycle (prepare → admin Start → batches → release)
-- ---------------------------------------------------------------------
create or replace function public.weekly_run_interests(p_paid_only boolean)
returns setof public.interests language sql stable security definer set search_path = public as $$
  select i.* from public.interests i join public.organizations o on o.id = i.org_id
  where i.status = 'active' and o.suspended_at is null
    and (o.plan in ('starter', 'growth', 'scale')
         -- free trial: until its Monday matches and the locked teaser are done
         or (i.trial and public.org_trial_state(o) in ('waiting', 'active')
             and not (o.trial_weekly_done and o.trial_teaser_done))
         or (not p_paid_only and not i.trial));
$$;

-- Preview numbers (database only, no AI cost).
create or replace function public.weekly_preview(p_paid_only boolean default true)
returns jsonb language sql stable security definer set search_path = public as $$
  with last as (select max(started_at) as at from public.weekly_runs where started_at is not null),
  ints as (select * from public.weekly_run_interests(p_paid_only)),
  comps as (select * from public.organizations o where public.org_is_matchable(o)),
  new_comps as (select count(*) as n from comps, last where last.at is null or comps.matching_updated_at > last.at),
  changed as (select count(*) as n from ints, last where last.at is null or ints.matching_updated_at > last.at)
  select jsonb_build_object(
    'active_interests', (select count(*) from ints),
    'by_plan', (select coalesce(jsonb_object_agg(plan, n), '{}'::jsonb) from (
       select o.plan, count(*) as n from ints join public.organizations o on o.id = ints.org_id group by o.plan) x),
    'new_or_edited_interests', (select n from changed),
    'matchable_companies', (select count(*) from comps),
    'new_or_updated_companies', (select n from new_comps),
    'pairs_to_score', (select count(*) from ints, comps where comps.id <> ints.org_id),
    'expected_explanation_calls', case when (select n from new_comps) > 0 then (select count(*) from ints) else (select n from changed) end,
    'est_cost_etb_low', round(0.08 * (case when (select n from new_comps) > 0 then (select count(*) from ints) else (select n from changed) end), 2),
    'est_cost_etb_high', round(0.15 * (case when (select n from new_comps) > 0 then (select count(*) from ints) else (select n from changed) end), 2),
    'last_run_cost_etb', (select cost_etb from public.weekly_runs where finished_at is not null order by finished_at desc limit 1),
    'month_cost_etb', (select coalesce(sum(cost_etb), 0) from public.weekly_runs
       where date_trunc('month', coalesce(finished_at, prepared_at)) = date_trunc('month', now())),
    'stale_interests_to_pause', (select count(*) from public.interests where status = 'active' and last_activity_at < now() - interval '90 days')
  );
$$;

-- The Saturday this week's run belongs to (Addis time).
create or replace function public.current_run_saturday()
returns date language sql stable as $$
  select (d - ((extract(dow from d)::int + 1) % 7))::date
  from (select (now() at time zone 'Africa/Addis_Ababa')::date as d) x;
$$;

-- Saturday 20:00 job (pg_cron) and the admin "Prepare now" button.
create or replace function public.weekly_prepare()
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  perform public.pause_stale_interests();
  insert into public.weekly_runs (week_start, preview)
  values (public.current_run_saturday(), public.weekly_preview(true))
  on conflict (week_start) do update
    set preview = case when public.weekly_runs.status = 'prepared' then excluded.preview else public.weekly_runs.preview end
  returning id into v_id;
  return v_id;
end;
$$;

-- "Start matching" (admins only). Only a prepared run can start, once.
create or replace function public.weekly_start(p_run uuid, p_paid_only boolean default true)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  update public.weekly_runs
    set status = 'running', started_at = now(), started_by = auth.uid(), paid_only = p_paid_only,
        interests_total = (select count(*) from public.weekly_run_interests(p_paid_only)), interests_done = 0
    where id = p_run and status = 'prepared';
  if not found then
    raise exception 'This run has already started or isn''t ready.' using errcode = '22023';
  end if;
end;
$$;

-- Processes the next batch of interests for a running run. Returns how
-- many were processed (0 = finished). Safe to call repeatedly.
create or replace function public.weekly_process_batch(p_run uuid, p_batch integer default 50)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_run public.weekly_runs;
  r record;
  c record;
  v_done integer := 0;
  v_pairs integer := 0;
  v_new integer := 0;
  v_unmet integer := 0;
  v_org public.organizations;
  v_visible integer;
  v_cap integer;
  v_lock boolean;
  v_added integer;
  v_monday timestamptz;
  v_left integer;
  v_ran_out integer := 0;
  v_resurfaced integer := 0;
  v_new_regions text[];
  v_new_terms text[];
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select * into v_run from public.weekly_runs where id = p_run for update;
  if v_run.status <> 'running' then return 0; end if;

  v_monday := greatest(now(), ((v_run.week_start + 2)::timestamp + time '08:00') at time zone 'Africa/Addis_Ababa');
  for r in
    select i.id, i.org_id, i.trial, o.plan from public.weekly_run_interests(v_run.paid_only) i
    join public.organizations o on o.id = i.org_id
    where i.last_run_id is distinct from p_run
    order by i.id limit p_batch
  loop
    v_pairs := v_pairs + (select count(*) from public.organizations o where public.org_is_matchable(o) and o.id <> r.org_id);

    -- Free trial: first Monday up to 3 visible (6 in the whole trial); the
    -- Monday after, up to 5 found but locked. No manual search.
    if r.trial and r.plan = 'free' then
      select * into v_org from public.organizations where id = r.org_id for update;
      if not v_org.trial_weekly_done then
        select count(*) into v_visible from public.opportunities where interest_id = r.id and not locked;
        v_cap := least(3, greatest(0, 6 - v_visible));
        v_lock := false;
      else
        v_cap := 5;
        v_lock := true;
      end if;
      v_added := 0;
      for c in select * from public.interest_candidates(r.id, v_cap, 0.45) loop
        insert into public.opportunities (interest_id, org_id, company_org_id, run_id, score, score_parts, reason, locked)
        values (r.id, r.org_id, c.company_org_id, p_run, c.score,
                jsonb_build_object('keyword', c.keyword, 'structured', c.structured, 'mutual', c.mutual,
                                   'quality', c.quality, 'freshness', c.freshness,
                                   'regions', c.matched_regions, 'terms', c.matched_terms),
                public.opportunity_reason_template(c.matched_regions, c.matched_terms, c.mutual), v_lock)
        on conflict (interest_id, company_org_id) do nothing;
        if found then v_added := v_added + 1; end if;
      end loop;
      if not v_lock and (v_added > 0 or v_cap = 0) then
        update public.organizations set trial_weekly_done = true,
          trial_first_match_at = coalesce(trial_first_match_at, v_monday),
          trial_ends_at = coalesce(trial_ends_at, v_monday + interval '14 days')
        where id = r.org_id;
      elsif v_lock and v_added > 0 then
        update public.organizations set trial_teaser_done = true where id = r.org_id;
      end if;
      v_new := v_new + v_added;
      update public.interests set last_run_id = p_run where id = r.id;
      v_done := v_done + 1;
      continue;
    end if;

    -- Companies already shown that changed in a way that matters now (a new
    -- region or product this interest asks for): show them again, once per
    -- change. Not for ones marked "Not relevant" or already being worked on.
    for c in
      select s.*, op.id as opp_id, op.score_parts as parts
      from public.interest_scored(r.id, null, true, 0.45) s
      join public.opportunities op on op.interest_id = r.id and op.company_org_id = s.company_org_id
      join public.organizations co on co.id = s.company_org_id
      where op.status in ('new', 'saved', 'reviewing') and not op.locked and op.source <> 'manual'
        and op.visible_from is not null
        and co.matching_updated_at > coalesce(op.resurfaced_at, op.visible_from)
        and op.resurface_run_id is distinct from p_run
    loop
      v_new_regions := array(select x from unnest(c.matched_regions) x
                             where not (x = any (array(select jsonb_array_elements_text(coalesce(c.parts->'regions', '[]'::jsonb))))));
      v_new_terms := array(select x from unnest(c.matched_terms) x
                           where not (x = any (array(select jsonb_array_elements_text(coalesce(c.parts->'terms', '[]'::jsonb))))));
      if cardinality(v_new_regions) + cardinality(v_new_terms) > 0 then
        update public.opportunities set
          resurface_run_id = p_run, score = c.score, updated_at = now(),
          score_parts = jsonb_build_object('keyword', c.keyword, 'structured', c.structured, 'mutual', c.mutual,
                                           'quality', c.quality, 'freshness', c.freshness,
                                           'regions', c.matched_regions, 'terms', c.matched_terms),
          update_note = trim(concat_ws(' ',
            case when cardinality(v_new_regions) > 0 then 'Now also works in ' || array_to_string(v_new_regions, ', ') || '.' end,
            case when cardinality(v_new_terms) > 0 then 'Now also offers ' || array_to_string(v_new_terms, ', ') || '.' end))
        where id = c.opp_id;
        v_resurfaced := v_resurfaced + 1;
      end if;
    end loop;

    for c in select * from public.interest_candidates(r.id, 5, 0.45) loop
      insert into public.opportunities (interest_id, org_id, company_org_id, run_id, score, score_parts, reason)
      values (r.id, r.org_id, c.company_org_id, p_run, c.score,
              jsonb_build_object('keyword', c.keyword, 'structured', c.structured, 'mutual', c.mutual,
                                 'quality', c.quality, 'freshness', c.freshness,
                                 'regions', c.matched_regions, 'terms', c.matched_terms),
              public.opportunity_reason_template(c.matched_regions, c.matched_terms, c.mutual))
      on conflict (interest_id, company_org_id) do nothing;
      if found then v_new := v_new + 1; end if;
    end loop;
    -- How many companies that fit are still left to show (0 = ran out).
    select count(*) into v_left from public.interest_scored(r.id, null, false, 0.45);
    update public.interests set remaining_count = v_left,
           ran_out_at = case when v_left = 0 then coalesce(ran_out_at, now()) end
    where id = r.id;

    -- No match at all for this interest yet: never force one; note it for
    -- the Pivotroom team to look outside the app (Admin -> Unmet interests).
    if not exists (select 1 from public.opportunities op where op.interest_id = r.id) then
      insert into public.interest_followups (interest_id, run_id, kind) values (r.id, p_run, 'no_match')
      on conflict (interest_id) do update
        set run_id = excluded.run_id, updated_at = now(), kind = 'no_match',
            status = case when public.interest_followups.status = 'matched' then 'open' else public.interest_followups.status end;
      v_unmet := v_unmet + 1;
    -- Every company that fits has been shown: same promise — the team looks
    -- outside the app — and the employee is offered ways to widen it. A
    -- follow-up the team closed stays closed.
    elsif v_left = 0 then
      insert into public.interest_followups (interest_id, run_id, kind) values (r.id, p_run, 'ran_out')
      on conflict (interest_id) do update
        set run_id = excluded.run_id, updated_at = now(), kind = 'ran_out',
            first_unmet_at = case when public.interest_followups.status = 'matched' then now()
                                  else public.interest_followups.first_unmet_at end,
            status = case when public.interest_followups.status = 'matched' then 'open' else public.interest_followups.status end;
      v_ran_out := v_ran_out + 1;
    else
      update public.interest_followups set status = 'matched', updated_at = now()
      where interest_id = r.id and status in ('open', 'searching');
    end if;
    update public.interests set last_run_id = p_run where id = r.id;
    v_done := v_done + 1;
  end loop;

  update public.weekly_runs
    set interests_done = interests_done + v_done, pairs_scored = pairs_scored + v_pairs,
        opportunities_created = opportunities_created + v_new,
        unmet_interests = unmet_interests + v_unmet,
        ran_out_interests = ran_out_interests + v_ran_out,
        resurfaced = resurfaced + v_resurfaced,
        status = case when v_done = 0 then 'done' else status end,
        finished_at = case when v_done = 0 then now() else finished_at end
    where id = p_run;
  return v_done;
end;
$$;

-- AI explanations written by the server are recorded here (cost tracking).
create or replace function public.weekly_record_explanations(p_run uuid, p_count integer, p_cost_etb numeric)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  update public.weekly_runs set explanations = explanations + p_count, cost_etb = cost_etb + p_cost_etb where id = p_run;
end;
$$;

-- Release (after the Sunday check): visible from Monday 08:00 Addis, or now
-- if that time has passed.
create or replace function public.weekly_release(p_run uuid)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare
  v_run public.weekly_runs;
  v_at timestamptz;
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  select * into v_run from public.weekly_runs where id = p_run;
  if v_run.status <> 'done' then raise exception 'Only a finished run can be released.' using errcode = '22023'; end if;
  v_at := greatest(now(), ((v_run.week_start + 2)::timestamp + time '08:00') at time zone 'Africa/Addis_Ababa');
  update public.opportunities set visible_from = v_at where run_id = p_run and visible_from is null;
  update public.opportunities set resurfaced_at = v_at, seen_at = null where resurface_run_id = p_run;
  update public.weekly_runs set status = 'released', released_at = now(), released_by = auth.uid() where id = p_run;
  return v_at;
end;
$$;

create or replace function public.weekly_skip(p_run uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  update public.weekly_runs set status = 'skipped', skip_reason = left(trim(coalesce(p_reason, '')), 300)
  where id = p_run and status = 'prepared';
end;
$$;

-- Random sample of a run's results for the Sunday check (admins only).
create or replace function public.weekly_qa_sample(p_run uuid, p_n integer default 20)
returns table (opportunity_id uuid, interest_title text, interest_org text, company_name text, score numeric, reason text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  return query
    select op.id, i.title, io.name, co.name, op.score, op.reason
    from public.opportunities op
    join public.interests i on i.id = op.interest_id
    join public.organizations io on io.id = op.org_id
    join public.organizations co on co.id = op.company_org_id
    where op.run_id = p_run order by random() limit p_n;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Employee side: opportunities, pipeline, notes
-- ---------------------------------------------------------------------
-- Output columns changed while this migration was in review; drop older shapes.
drop function if exists public.my_opportunities(uuid);
drop function if exists public.my_interest_followups(uuid);
drop function if exists public.admin_unmet_interests(text);

create or replace function public.my_opportunities(p_org uuid)
returns table (
  id uuid, interest_id uuid, interest_title text, status text, score numeric, reason text, visible_from timestamptz,
  seen_at timestamptz, company_name text, company_city text, company_industry text, company_type text,
  company_offers text[], company_regions text[], company_description text, company_verified boolean,
  mutual boolean, note_count integer, resurfaced boolean, update_note text
)
language sql stable security definer set search_path = public as $$
  -- visible_from is when the card was last shown: first time, or again
  -- after the company changed (resurfaced).
  select op.id, op.interest_id, i.title, op.status, op.score, op.reason,
         case when op.resurfaced_at <= now() then greatest(op.visible_from, op.resurfaced_at) else op.visible_from end,
         op.seen_at,
         co.name, co.city, co.industry, co.company_type, co.offers || co.products_services, co.regions_served,
         co.description, co.verification_status = 'verified',
         coalesce((op.score_parts->>'mutual')::numeric, 0) >= 0.3,
         (select count(*)::integer from public.opportunity_notes n where n.opportunity_id = op.id),
         coalesce(op.resurfaced_at <= now(), false),
         case when op.resurfaced_at <= now() then op.update_note end
  from public.opportunities op
  join public.interests i on i.id = op.interest_id
  join public.organizations co on co.id = op.company_org_id
  where op.org_id = p_org and op.visible_from is not null and op.visible_from <= now() and not op.locked
    and public.can_see_interest(op.interest_id)
  order by 7 desc, op.score desc;
$$;

create or replace function public.set_opportunity_status(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v public.opportunities;
begin
  select * into v from public.opportunities where id = p_id;
  if v.id is null or v.visible_from is null or v.visible_from > now() or not public.can_see_interest(v.interest_id)
     or not public.is_org_member(v.org_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_status not in ('new', 'saved', 'reviewing', 'contacted', 'interested', 'meeting', 'negotiation', 'won', 'lost', 'dismissed') then
    raise exception 'invalid status' using errcode = '22023';
  end if;
  if v.status = p_status then return; end if;
  update public.opportunities set status = p_status, updated_at = now(), seen_at = coalesce(seen_at, now()) where id = p_id;
  insert into public.opportunity_events (opportunity_id, from_status, to_status, actor_id) values (p_id, v.status, p_status, auth.uid());
  update public.interests set last_activity_at = now() where id = v.interest_id;
end;
$$;

create or replace function public.add_opportunity_note(p_id uuid, p_body text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v public.opportunities;
  v_note uuid;
begin
  select * into v from public.opportunities where id = p_id;
  if v.id is null or v.visible_from is null or not public.can_see_interest(v.interest_id) or not public.is_org_member(v.org_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  insert into public.opportunity_notes (opportunity_id, author_id, body)
  values (p_id, auth.uid(), left(trim(coalesce(p_body, '')), 2000)) returning id into v_note;
  update public.interests set last_activity_at = now() where id = v.interest_id;
  return v_note;
end;
$$;

-- ---------------------------------------------------------------------
-- 6b. Unmet interests (no match yet)
-- ---------------------------------------------------------------------
-- What employees see: interests noted for the team, once that week's run
-- is released (or the team has already started looking).
create or replace function public.my_interest_followups(p_org uuid)
returns table (interest_id uuid, status text, first_unmet_at timestamptz, kind text)
language sql stable security definer set search_path = public as $$
  select f.interest_id, f.status, f.first_unmet_at, f.kind
  from public.interest_followups f
  join public.interests i on i.id = f.interest_id
  left join public.weekly_runs w on w.id = f.run_id
  where i.org_id = p_org and public.can_see_interest(i.id)
    and f.status in ('open', 'searching')
    and (f.status = 'searching' or w.status = 'released');
$$;

-- Admin list with the details needed to search outside the app.
create or replace function public.admin_unmet_interests(p_status text default null)
returns table (
  interest_id uuid, status text, admin_note text, first_unmet_at timestamptz, updated_at timestamptz,
  title text, raw_text text, category text, needs text[], regions text[], company_types text[], industries text[],
  timeframe text, commercial_terms text, qualifications text, interest_status text,
  org_name text, org_plan text, org_city text, owner_name text, kind text, shown_count integer
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  return query
    select f.interest_id, f.status, f.admin_note, f.first_unmet_at, f.updated_at,
           i.title, i.raw_text, i.category, i.needs, i.regions, i.company_types, i.industries,
           i.timeframe, i.commercial_terms, i.qualifications, i.status,
           o.name, o.plan, o.city, p.full_name, f.kind,
           (select count(*)::integer from public.opportunities op where op.interest_id = f.interest_id and not op.locked)
    from public.interest_followups f
    join public.interests i on i.id = f.interest_id
    join public.organizations o on o.id = i.org_id
    left join public.profiles p on p.id = i.owner_user_id
    where ((p_status is null and f.status in ('open', 'searching')) or f.status = p_status)
      and (i.status <> 'archived' or p_status is not null)
    order by f.first_unmet_at;
end;
$$;

create or replace function public.admin_update_followup(p_interest uuid, p_status text, p_note text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_status not in ('open', 'searching', 'matched', 'closed') then
    raise exception 'invalid status' using errcode = '22023';
  end if;
  update public.interest_followups
    set status = p_status, admin_note = nullif(left(trim(coalesce(p_note, '')), 2000), ''),
        updated_at = now(), handled_by = auth.uid()
    where interest_id = p_interest;
end;
$$;

-- The team found a company (it has joined Pivotroom): deliver it now.
create or replace function public.admin_add_opportunity(p_interest uuid, p_company_org uuid, p_reason text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_int public.interests;
  v_id uuid;
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  select * into v_int from public.interests where id = p_interest;
  if v_int.id is null then raise exception 'Interest not found.' using errcode = '22023'; end if;
  if p_company_org = v_int.org_id then raise exception 'That is the same company.' using errcode = '22023'; end if;
  if not exists (select 1 from public.organizations where id = p_company_org and verification_status = 'verified'
                 and suspended_at is null) then
    raise exception 'Only verified companies can be added.' using errcode = '22023';
  end if;
  insert into public.opportunities (interest_id, org_id, company_org_id, source, score, reason, visible_from)
  values (p_interest, v_int.org_id, p_company_org, 'manual', 1,
          coalesce(nullif(left(trim(coalesce(p_reason, '')), 400), ''), 'Found for you by the Pivotroom team.'), now())
  on conflict (interest_id, company_org_id) do nothing
  returning id into v_id;
  if v_id is null then raise exception 'This company is already in their opportunities.' using errcode = '22023'; end if;
  update public.interest_followups set status = 'matched', updated_at = now(), handled_by = auth.uid()
  where interest_id = p_interest;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 7. Permissions
-- ---------------------------------------------------------------------
do $$
declare
  f text;
begin
  foreach f in array array[
    'org_profile_completeness(public.organizations)',
    'org_is_matchable(public.organizations)',
    'admin_set_org_plan(uuid, text)',
    'admin_set_org_verification(uuid, text)',
    'can_see_interest(uuid)',
    'interest_monthly_limit(text)',
    'interest_allowance(uuid)',
    'clean_text_list(jsonb)',
    'save_interest(uuid, jsonb, boolean, uuid)',
    'set_interest_status(uuid, text)',
    'interest_or_query(tsvector)',
    'lower_list(text[])',
    'opportunity_reason_template(text[], text[], numeric)',
    'weekly_preview(boolean)',
    'current_run_saturday()',
    'weekly_prepare()',
    'weekly_start(uuid, boolean)',
    'weekly_process_batch(uuid, integer)',
    'weekly_record_explanations(uuid, integer, numeric)',
    'weekly_release(uuid)',
    'weekly_skip(uuid, text)',
    'weekly_qa_sample(uuid, integer)',
    'my_opportunities(uuid)',
    'set_opportunity_status(uuid, text)',
    'add_opportunity_note(uuid, text)',
    'my_interest_followups(uuid)',
    'admin_unmet_interests(text)',
    'admin_update_followup(uuid, text, text)',
    'admin_add_opportunity(uuid, uuid, text)',
    'org_trial_state(public.organizations)',
    'trial_info(uuid)',
    'interest_widen_options(uuid)',
    'widen_interest(uuid, text, text)',
    'free_appearance_info(uuid)',
    'admin_set_launch_date(date)'
  ]
  loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated, service_role', f);
  end loop;
end $$;

-- Internal-only (no app caller): scoring helpers and housekeeping.
revoke execute on function public.free_cap_from() from public, anon, authenticated;
revoke execute on function public.org_month_appearances(uuid) from public, anon, authenticated;
revoke execute on function public.org_can_appear(uuid, text) from public, anon, authenticated;
grant execute on function public.free_cap_from(), public.org_month_appearances(uuid), public.org_can_appear(uuid, text) to service_role;
revoke execute on function public.interest_scored(uuid, jsonb, boolean, numeric) from public, anon, authenticated;
grant execute on function public.interest_scored(uuid, jsonb, boolean, numeric) to service_role;
revoke execute on function public.interest_candidates(uuid, integer, numeric) from public, anon, authenticated;
grant execute on function public.interest_candidates(uuid, integer, numeric) to service_role;
revoke execute on function public.weekly_run_interests(boolean) from public, anon, authenticated;
grant execute on function public.weekly_run_interests(boolean) to service_role;
revoke execute on function public.pause_stale_interests() from public, anon, authenticated;
grant execute on function public.pause_stale_interests() to service_role;
revoke execute on function public.trial_first_look(uuid) from public, anon, authenticated;
grant execute on function public.trial_first_look(uuid) to service_role;
