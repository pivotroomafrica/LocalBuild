-- 078: Experts are only visible after login (Pivotroom v3, phase 1).
--
-- Before: anyone with the public (anon) key could call the expert
-- directory/profile functions directly. After: only signed-in users
-- (authenticated) and the server (service_role) can. The site loads the
-- shared expert data on the server with the service key and shows it only
-- on pages that require login; logged-out pages get photos only (no names,
-- no links) for the small face strips.
--
-- Non-destructive: no data or function changes, only who may call them.
-- APPLY TOGETHER WITH THE v3 PHASE-1 DEPLOY: the previous site version
-- loads the directory with the anon key and would show no experts.
--
-- Kept for anon (no expert identities): get_platform_stats_public,
-- join_waitlist, waitlist_mode.

do $$
declare
  f text;
begin
  foreach f in array array[
    'get_expert_directory_public()',
    'get_expert_directory_public_v2()',
    'get_expert_profile_public(text)',
    'get_expert_profile_public_v2(text)',
    'get_expert_reviews_public(text)',
    'get_expert_session_types_public(text)',
    'get_expert_giving_public(text)',
    'get_expert_company_logos_public(text)',
    'get_expert_topics_public()',
    'is_published_expert_photo(text)'
  ]
  loop
    -- Skip functions an older migration already dropped or renamed.
    if to_regprocedure('public.' || f) is not null then
      execute format('revoke execute on function public.%s from public, anon', f);
      execute format('grant execute on function public.%s to authenticated, service_role', f);
    end if;
  end loop;
end $$;

-- Slots: same rule (booking now requires login). Look up the exact
-- signature instead of hard-coding it.
do $$
declare
  sig regprocedure;
begin
  for sig in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'get_bookable_slots'
  loop
    execute format('revoke execute on function %s from public, anon', sig);
    execute format('grant execute on function %s to authenticated, service_role', sig);
  end loop;
end $$;
