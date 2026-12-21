-- 082: weekly matching runs itself if no admin does (owner decision 2026-12-21).
--
-- Sunday 18:00 Addis (15:00 UTC): if this week's run is still "prepared"
-- (nobody clicked Start matching), it starts with paid plans only and runs
-- every batch in the database. Template reasons only — no AI.
-- Monday 07:55 Addis (04:55 UTC): a finished run that nobody released is
-- released, so results still appear at 08:00. A run an admin skipped is
-- left alone. A run an admin started but left half-way (browser closed) is
-- finished too.
--
-- Both are called by pg_cron (see docs/WEEKLY-MATCHING.md). They are not
-- callable from the app.

alter table public.weekly_runs
  add column if not exists auto_started boolean not null default false,
  add column if not exists auto_released boolean not null default false;

-- Start and release may also be called by the database itself (no signed-in
-- user), like weekly_prepare and weekly_process_batch already are. Signed-in
-- callers must still be Pivotroom admins.
create or replace function public.weekly_start(p_run uuid, p_paid_only boolean default true)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  update public.weekly_runs
    set status = 'running', started_at = now(), started_by = auth.uid(), paid_only = p_paid_only,
        auto_started = auth.uid() is null,
        interests_total = (select count(*) from public.weekly_run_interests(p_paid_only)), interests_done = 0
    where id = p_run and status = 'prepared';
  if not found then
    raise exception 'This run has already started or isn''t ready.' using errcode = '22023';
  end if;
end;
$$;

create or replace function public.weekly_release(p_run uuid)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare
  v_run public.weekly_runs;
  v_at timestamptz;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select * into v_run from public.weekly_runs where id = p_run for update;
  if v_run.status is distinct from 'done' then
    raise exception 'Only a finished run can be released.' using errcode = '22023';
  end if;
  v_at := greatest(now(), ((v_run.week_start + 2)::timestamp + time '08:00') at time zone 'Africa/Addis_Ababa');
  update public.opportunities set visible_from = v_at where run_id = p_run and visible_from is null;
  update public.opportunities set resurfaced_at = v_at, seen_at = null where resurface_run_id = p_run;
  update public.weekly_runs
    set status = 'released', released_at = now(), released_by = auth.uid(), auto_released = auth.uid() is null
    where id = p_run;
  return v_at;
end;
$$;

-- Runs this week's matching to the end if nobody has. p_release also
-- releases a finished run. Returns what it did, for the cron log.
create or replace function public.weekly_auto_run(p_release boolean default false)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_run public.weekly_runs;
  v_id uuid;
  v_loops integer := 0;
  v_did text[] := '{}';
begin
  if auth.uid() is not null then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select * into v_run from public.weekly_runs where week_start = public.current_run_saturday();
  if v_run.id is null then
    v_id := public.weekly_prepare();
    select * into v_run from public.weekly_runs where id = v_id;
    v_did := v_did || 'prepared'::text;
  end if;

  if v_run.status = 'prepared' then
    perform public.weekly_start(v_run.id, true);
    v_did := v_did || 'started'::text;
  end if;

  select * into v_run from public.weekly_runs where id = v_run.id;
  if v_run.status = 'running' then
    -- Batches of 50 until the run marks itself done (safety cap: 2,000 batches).
    loop
      perform public.weekly_process_batch(v_run.id, 50);
      v_loops := v_loops + 1;
      select * into v_run from public.weekly_runs where id = v_run.id;
      exit when v_run.status <> 'running' or v_loops >= 2000;
    end loop;
    v_did := v_did || format('matched %s interests', v_run.interests_done);
  end if;

  if p_release and v_run.status = 'done' then
    perform public.weekly_release(v_run.id);
    v_did := v_did || 'released'::text;
  end if;

  return coalesce(nullif(array_to_string(v_did, ', '), ''), 'nothing to do (' || v_run.status || ')');
end;
$$;

revoke execute on function public.weekly_auto_run(boolean) from public, anon, authenticated;
grant execute on function public.weekly_auto_run(boolean) to service_role;
revoke execute on function public.weekly_start(uuid, boolean) from public, anon;
grant execute on function public.weekly_start(uuid, boolean) to authenticated, service_role;
revoke execute on function public.weekly_release(uuid) from public, anon;
grant execute on function public.weekly_release(uuid) to authenticated, service_role;
