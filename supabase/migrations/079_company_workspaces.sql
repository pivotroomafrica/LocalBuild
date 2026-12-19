-- 079: Company workspaces (Pivotroom v3, phase 1).
--
-- A company (organization) has members (owner / admin / member). People
-- join by invite: if the invited email or phone already belongs to a
-- Pivotroom account they are added straight away (and told in the app);
-- otherwise the invite waits and is picked up when they sign in with that
-- confirmed email or phone (claim_my_org_invites).
--
-- Members read their own company's rows; everything else is written only
-- through the SECURITY DEFINER functions below, which check permissions.
-- Verification, TIN and suspension can only be changed by Pivotroom
-- admins / the server. Non-destructive: new tables and functions only.

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  tin text unique,
  industry text,
  size_range text,
  country text,
  city text,
  website text,
  logo_path text,
  description text,
  offers text[] not null default '{}',
  needs text[] not null default '{}',
  open_to text[] not null default '{}',
  verification_status text not null default 'unverified',
  verified_at timestamptz,
  suspended_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint organizations_name_length check (char_length(name) between 2 and 150),
  constraint organizations_verification_check
    check (verification_status in ('unverified', 'pending', 'verified', 'rejected')),
  constraint organizations_size_check
    check (size_range is null or size_range in ('1-10', '11-50', '51-200', '201-1000', '1000+')),
  constraint organizations_tin_shape check (tin is null or tin ~ '^[0-9]{10}$'),
  constraint organizations_text_lengths check (
    (industry is null or char_length(industry) <= 100)
    and (country is null or char_length(country) <= 100)
    and (city is null or char_length(city) <= 100)
    and (website is null or char_length(website) <= 300)
    and (description is null or char_length(description) <= 2000)
  )
);

create table if not exists public.organization_members (
  org_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member',
  status text not null default 'active',
  areas text[] not null default '{}',
  joined_at timestamptz not null default now(),
  primary key (org_id, user_id),
  constraint organization_members_role_check check (role in ('owner', 'admin', 'member')),
  constraint organization_members_status_check check (status in ('active', 'left'))
);
create index if not exists organization_members_user_idx on public.organization_members (user_id);
-- Exactly one active owner per company.
create unique index if not exists organization_members_one_owner
  on public.organization_members (org_id) where role = 'owner' and status = 'active';

create table if not exists public.organization_invites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  email text,
  phone text,
  role text not null default 'member',
  invited_by uuid references auth.users (id) on delete set null,
  status text not null default 'pending',
  accepted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  constraint organization_invites_target check (email is not null or phone is not null),
  constraint organization_invites_role_check check (role in ('admin', 'member')),
  constraint organization_invites_status_check check (status in ('pending', 'accepted', 'revoked')),
  constraint organization_invites_email_shape check (email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  constraint organization_invites_phone_shape check (phone is null or phone ~ '^[0-9]{9,15}$')
);
create unique index if not exists organization_invites_pending_email
  on public.organization_invites (org_id, email) where status = 'pending' and email is not null;
create unique index if not exists organization_invites_pending_phone
  on public.organization_invites (org_id, phone) where status = 'pending' and phone is not null;
create index if not exists organization_invites_email_idx on public.organization_invites (email) where status = 'pending';
create index if not exists organization_invites_phone_idx on public.organization_invites (phone) where status = 'pending';

-- ---------------------------------------------------------------------
-- Helpers (used by policies and the app)
-- ---------------------------------------------------------------------
create or replace function public.is_org_member(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.organization_members
    where org_id = p_org and user_id = auth.uid() and status = 'active'
  );
$$;

create or replace function public.is_org_admin(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.organization_members
    where org_id = p_org and user_id = auth.uid() and status = 'active' and role in ('owner', 'admin')
  );
$$;

revoke execute on function public.is_org_member(uuid) from public, anon;
revoke execute on function public.is_org_admin(uuid) from public, anon;
grant execute on function public.is_org_member(uuid) to authenticated, service_role;
grant execute on function public.is_org_admin(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.organization_invites enable row level security;

revoke all on public.organizations, public.organization_members, public.organization_invites from anon, authenticated;
grant select on public.organizations, public.organization_members, public.organization_invites to authenticated;
-- Company admins edit their profile fields directly (guarded below).
grant update (name, industry, size_range, country, city, website, logo_path, description, offers, needs, open_to)
  on public.organizations to authenticated;

drop policy if exists organizations_select on public.organizations;
create policy organizations_select on public.organizations for select to authenticated
  using ((select public.is_org_member(id)) or (select public.is_admin()));

drop policy if exists organizations_update on public.organizations;
create policy organizations_update on public.organizations for update to authenticated
  using ((select public.is_org_admin(id)) and suspended_at is null)
  with check ((select public.is_org_admin(id)));

drop policy if exists organization_members_select on public.organization_members;
create policy organization_members_select on public.organization_members for select to authenticated
  using ((select public.is_org_member(org_id)) or (select public.is_admin()));

drop policy if exists organization_invites_select on public.organization_invites;
create policy organization_invites_select on public.organization_invites for select to authenticated
  using ((select public.is_org_admin(org_id)) or (select public.is_admin()));

create or replace function public.organizations_touch()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists organizations_touch on public.organizations;
create trigger organizations_touch before update on public.organizations
  for each row execute function public.organizations_touch();

-- ---------------------------------------------------------------------
-- Functions the app calls
-- ---------------------------------------------------------------------

-- Digits only, Ethiopian numbers as 2519XXXXXXXX / 2517XXXXXXXX (the form
-- Supabase Auth stores phones in).
create or replace function public.normalize_phone(p_phone text)
returns text language sql immutable set search_path = public as $$
  select case
    when p_phone is null or regexp_replace(p_phone, '\D', '', 'g') = '' then null
    when regexp_replace(p_phone, '\D', '', 'g') ~ '^0[79][0-9]{8}$'
      then '251' || substr(regexp_replace(p_phone, '\D', '', 'g'), 2)
    when regexp_replace(p_phone, '\D', '', 'g') ~ '^[79][0-9]{8}$'
      then '251' || regexp_replace(p_phone, '\D', '', 'g')
    else regexp_replace(p_phone, '\D', '', 'g')
  end;
$$;

-- Creates a company with the caller as owner. Returns the new id.
create or replace function public.create_organization(
  p_name text,
  p_industry text default null,
  p_size_range text default null,
  p_country text default null,
  p_city text default null,
  p_website text default null
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_name text := trim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_base text;
  v_slug text;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 150 then
    raise exception 'Company name must be 2 to 150 characters.' using errcode = '22023';
  end if;
  if (select count(*) from public.organization_members
      where user_id = v_user and role = 'owner' and status = 'active') >= 5 then
    raise exception 'You can own at most 5 companies.' using errcode = '22023';
  end if;

  v_base := trim(both '-' from regexp_replace(lower(v_name), '[^a-z0-9]+', '-', 'g'));
  if v_base = '' then v_base := 'company'; end if;
  v_slug := left(v_base, 60);
  while exists (select 1 from public.organizations where slug = v_slug) loop
    v_slug := left(v_base, 53) || '-' || substr(md5(random()::text), 1, 6);
  end loop;

  insert into public.organizations (name, slug, industry, size_range, country, city, website, created_by)
  values (
    v_name, v_slug,
    nullif(trim(coalesce(p_industry, '')), ''),
    nullif(trim(coalesce(p_size_range, '')), ''),
    nullif(trim(coalesce(p_country, '')), ''),
    nullif(trim(coalesce(p_city, '')), ''),
    nullif(trim(coalesce(p_website, '')), ''),
    v_user
  )
  returning id into v_id;

  insert into public.organization_members (org_id, user_id, role) values (v_id, v_user, 'owner');
  return v_id;
end;
$$;

-- The caller's companies.
create or replace function public.my_organizations()
returns table (id uuid, name text, slug text, role text, verification_status text, logo_path text)
language sql stable security definer set search_path = public as $$
  select o.id, o.name, o.slug, m.role, o.verification_status, o.logo_path
  from public.organization_members m
  join public.organizations o on o.id = m.org_id
  where m.user_id = auth.uid() and m.status = 'active' and o.suspended_at is null
  order by m.joined_at;
$$;

-- Adds a teammate (if the email/phone already has an account) or leaves a
-- pending invite. Returns 'added', 'invited', 'already_member' or
-- 'already_invited'. Company owners/admins only.
create or replace function public.org_add_or_invite(
  p_org uuid,
  p_email text default null,
  p_phone text default null,
  p_role text default 'member'
)
returns text language plpgsql security definer set search_path = public, auth as $$
declare
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_phone text := public.normalize_phone(p_phone);
  v_role text := case when p_role = 'admin' then 'admin' else 'member' end;
  v_target uuid;
begin
  if auth.uid() is null or not public.is_org_admin(p_org) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if v_email is null and v_phone is null then
    raise exception 'Enter an email or a phone number.' using errcode = '22023';
  end if;

  -- An existing account with that confirmed email or phone?
  select u.id into v_target
  from auth.users u
  where (v_email is not null and lower(u.email) = v_email and u.email_confirmed_at is not null)
     or (v_phone is not null and u.phone = v_phone and u.phone_confirmed_at is not null)
  limit 1;

  if v_target is not null then
    if exists (select 1 from public.organization_members
               where org_id = p_org and user_id = v_target and status = 'active') then
      return 'already_member';
    end if;
    insert into public.organization_members (org_id, user_id, role, status, joined_at)
    values (p_org, v_target, v_role, 'active', now())
    on conflict (org_id, user_id) do update set status = 'active', role = excluded.role, joined_at = now();
    insert into public.organization_invites (org_id, email, phone, role, invited_by, status, accepted_by, accepted_at)
    values (p_org, v_email, v_phone, v_role, auth.uid(), 'accepted', v_target, now());
    return 'added';
  end if;

  if exists (select 1 from public.organization_invites
             where org_id = p_org and status = 'pending'
               and ((v_email is not null and email = v_email) or (v_phone is not null and phone = v_phone))) then
    return 'already_invited';
  end if;
  insert into public.organization_invites (org_id, email, phone, role, invited_by)
  values (p_org, v_email, v_phone, v_role, auth.uid());
  return 'invited';
end;
$$;

-- Joins every company that invited the caller's confirmed email or phone.
-- Called when the app loads. Returns the names of companies joined.
create or replace function public.claim_my_org_invites()
returns setof text language plpgsql security definer set search_path = public, auth as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_phone text;
  r record;
begin
  if v_user is null then
    return;
  end if;
  select case when email_confirmed_at is not null then lower(email) end,
         case when phone_confirmed_at is not null then phone end
    into v_email, v_phone
  from auth.users where id = v_user;

  for r in
    select i.id, i.org_id, i.role, o.name
    from public.organization_invites i
    join public.organizations o on o.id = i.org_id
    where i.status = 'pending' and o.suspended_at is null
      and ((v_email is not null and i.email = v_email) or (v_phone is not null and i.phone = v_phone))
  loop
    insert into public.organization_members (org_id, user_id, role, status, joined_at)
    values (r.org_id, v_user, r.role, 'active', now())
    on conflict (org_id, user_id) do update set status = 'active', joined_at = now()
      where public.organization_members.status <> 'active';
    update public.organization_invites
      set status = 'accepted', accepted_by = v_user, accepted_at = now()
      where id = r.id;
    return next r.name;
  end loop;
end;
$$;

-- Owner/admin removes a member (never the owner). A member can remove
-- themselves (leave) unless they are the owner.
create or replace function public.org_remove_member(p_org uuid, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_target_role text;
begin
  select role into v_target_role from public.organization_members
  where org_id = p_org and user_id = p_user and status = 'active';
  if v_target_role is null then
    return;
  end if;
  if v_target_role = 'owner' then
    raise exception 'The owner can''t be removed. Transfer ownership first.' using errcode = '22023';
  end if;
  if p_user <> auth.uid() and not public.is_org_admin(p_org) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  update public.organization_members set status = 'left' where org_id = p_org and user_id = p_user;
end;
$$;

-- Owner/admin cancels a pending invite.
create or replace function public.org_revoke_invite(p_invite uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
begin
  select org_id into v_org from public.organization_invites where id = p_invite and status = 'pending';
  if v_org is null then
    return;
  end if;
  if not public.is_org_admin(v_org) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  update public.organization_invites set status = 'revoked' where id = p_invite;
end;
$$;

-- Team list with names (members of the same company only).
create or replace function public.org_team(p_org uuid)
returns table (user_id uuid, full_name text, role text, areas text[], joined_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.is_org_member(p_org) or public.is_admin()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return query
    select m.user_id, p.full_name, m.role, m.areas, m.joined_at
    from public.organization_members m
    left join public.profiles p on p.id = m.user_id
    where m.org_id = p_org and m.status = 'active'
    order by case m.role when 'owner' then 0 when 'admin' then 1 else 2 end, m.joined_at;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'normalize_phone(text)',
    'create_organization(text, text, text, text, text, text)',
    'my_organizations()',
    'org_add_or_invite(uuid, text, text, text)',
    'claim_my_org_invites()',
    'org_remove_member(uuid, uuid)',
    'org_revoke_invite(uuid)',
    'org_team(uuid)'
  ]
  loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated, service_role', f);
  end loop;
end $$;
