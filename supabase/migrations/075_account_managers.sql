-- 075: Account managers (assisted expert enrollment).
--
-- Admins create "manager" accounts (strategic partners who enroll
-- non-technical, often elderly experts). A manager adds an expert by their
-- phone number: the expert reads out the text-message code, and the
-- manager then fills in the normal expert interview with them. Managed
-- experts meet clients in person only (Pivotroom reserves a table at a
-- venue and calls the expert to arrange it), so their numbers are never
-- shared and online sessions are switched off for them.

-- 1. A new role. Like every role change, only the server (service role)
--    can set it (004's guard).
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('customer', 'expert', 'admin', 'manager'));

-- 2. Which manager enrolled which expert. Written by the server only.
create table if not exists public.managed_experts (
  expert_user_id uuid primary key references auth.users (id) on delete cascade,
  manager_id uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now()
);
create index if not exists managed_experts_manager_idx on public.managed_experts (manager_id);

alter table public.managed_experts enable row level security;
revoke all on public.managed_experts from anon, authenticated;
grant select on public.managed_experts to authenticated;
drop policy if exists managed_experts_select on public.managed_experts;
create policy managed_experts_select on public.managed_experts
  for select to authenticated
  using (manager_id = (select auth.uid()) or (select public.is_admin()));

create or replace function public.is_managed_expert(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.managed_experts where expert_user_id = p_user_id);
$$;
revoke execute on function public.is_managed_expert(uuid) from public, anon;
grant execute on function public.is_managed_expert(uuid) to authenticated;

-- 3. Managed experts: in person only, whatever screen saves their profile.
create or replace function public.managed_expert_in_person_only()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
begin
  if tg_table_name = 'expert_profiles' then
    v_user := new.user_id;
  else
    select user_id into v_user from public.expert_profiles where id = new.expert_profile_id;
  end if;
  if v_user is not null and public.is_managed_expert(v_user) then
    new.online_enabled := false;
    new.in_person_enabled := true;
  end if;
  return new;
end;
$$;
revoke execute on function public.managed_expert_in_person_only() from public, anon, authenticated;

drop trigger if exists expert_profiles_managed_in_person on public.expert_profiles;
create trigger expert_profiles_managed_in_person
  before insert or update on public.expert_profiles
  for each row execute function public.managed_expert_in_person_only();

drop trigger if exists expert_session_types_managed_in_person on public.expert_session_types;
create trigger expert_session_types_managed_in_person
  before insert or update on public.expert_session_types
  for each row execute function public.managed_expert_in_person_only();

-- 4. A manager's own list of experts.
create or replace function public.manager_experts()
returns table (
  expert_user_id uuid,
  full_name text,
  phone text,
  application_status text,
  is_published boolean,
  enrolled_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.profiles pr where pr.id = auth.uid() and pr.role in ('manager', 'admin')) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select m.expert_user_id, p.full_name, p.phone,
           coalesce(e.application_status, 'draft'),
           e.published_at is not null,
           m.created_at
    from public.managed_experts m
    join public.profiles p on p.id = m.expert_user_id
    left join public.expert_profiles e on e.user_id = m.expert_user_id
    where m.manager_id = auth.uid()
    order by m.created_at desc;
end;
$$;
revoke execute on function public.manager_experts() from public, anon;
grant execute on function public.manager_experts() to authenticated;

-- 5. Admin: every manager with how many experts they enrolled.
create or replace function public.admin_managers()
returns table (
  id uuid,
  full_name text,
  email text,
  phone text,
  account_status text,
  experts integer,
  approved integer,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select p.id, p.full_name, u.email::text, p.phone, p.account_status,
           (select count(*)::int from public.managed_experts m where m.manager_id = p.id),
           (select count(*)::int from public.managed_experts m
              join public.expert_profiles e on e.user_id = m.expert_user_id
             where m.manager_id = p.id and e.application_status = 'approved'),
           p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.role = 'manager'
    order by p.created_at desc;
end;
$$;
revoke execute on function public.admin_managers() from public, anon;
grant execute on function public.admin_managers() to authenticated;
