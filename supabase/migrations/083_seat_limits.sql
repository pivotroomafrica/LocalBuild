-- 083: seat limits per plan (owner decision 2026-12-20/21).
--
-- Free 1 · Starter 3 · Growth 15 · Scale 40. A seat is an active member or a
-- pending invite. Adding or inviting someone when every seat is used is
-- refused with a message the team page shows. Nobody is ever removed: after
-- a downgrade or an expired plan the company keeps its people, can't add
-- more until it is under the limit, and pending invites wait for a seat.

create or replace function public.plan_seat_limit(p_plan text)
returns integer language sql immutable as $$
  select case p_plan when 'starter' then 3 when 'growth' then 15 when 'scale' then 40 else 1 end;
$$;

-- Seats for the team page: the plan's limit, active members, pending invites.
create or replace function public.org_seats(p_org uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_org_member(p_org) and not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'limit', public.plan_seat_limit((select plan from public.organizations where id = p_org)),
    'members', (select count(*) from public.organization_members where org_id = p_org and status = 'active'),
    'invites', (select count(*) from public.organization_invites where org_id = p_org and status = 'pending'));
end;
$$;

-- Raises the people-facing message when every seat is used.
create or replace function public.org_check_seat(p_org uuid)
returns void language plpgsql stable security definer set search_path = public as $$
declare
  v_limit integer := public.plan_seat_limit((select plan from public.organizations where id = p_org));
  v_members integer := (select count(*) from public.organization_members where org_id = p_org and status = 'active');
  v_invites integer := (select count(*) from public.organization_invites where org_id = p_org and status = 'pending');
begin
  if v_members + v_invites >= v_limit then
    raise exception '%', format(
      'Your plan has %s %s and all are used (%s %s%s). Cancel an invite, remove someone, or choose a bigger plan.',
      v_limit, case when v_limit = 1 then 'seat' else 'seats' end,
      v_members, case when v_members = 1 then 'person' else 'people' end,
      case when v_invites > 0 then format(' and %s pending %s', v_invites, case when v_invites = 1 then 'invite' else 'invites' end) else '' end)
      using errcode = '22023';
  end if;
end;
$$;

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
    perform public.org_check_seat(p_org);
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
  perform public.org_check_seat(p_org);
  insert into public.organization_invites (org_id, email, phone, role, invited_by)
  values (p_org, v_email, v_phone, v_role, auth.uid());
  return 'invited';
end;
$$;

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
    -- After a downgrade a company can have more people than seats: the
    -- invite stays pending until a seat is free (nobody is removed).
    if not exists (select 1 from public.organization_members
                   where org_id = r.org_id and user_id = v_user and status = 'active')
       and (select count(*) from public.organization_members where org_id = r.org_id and status = 'active')
           >= public.plan_seat_limit((select plan from public.organizations where id = r.org_id)) then
      continue;
    end if;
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

revoke execute on function public.org_seats(uuid) from public, anon;
grant execute on function public.org_seats(uuid) to authenticated, service_role;
revoke execute on function public.org_check_seat(uuid) from public, anon, authenticated;
grant execute on function public.org_check_seat(uuid) to service_role;
revoke execute on function public.plan_seat_limit(text) from public, anon;
grant execute on function public.plan_seat_limit(text) to authenticated, service_role;
revoke execute on function public.org_add_or_invite(uuid, text, text, text) from public, anon;
grant execute on function public.org_add_or_invite(uuid, text, text, text) to authenticated, service_role;
revoke execute on function public.claim_my_org_invites() from public, anon;
grant execute on function public.claim_my_org_invites() to authenticated, service_role;
