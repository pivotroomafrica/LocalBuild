-- 077: Expert listings show the 60-minute price.
--
-- get_expert_directory_public_v2() used to list each expert's cheapest
-- session (often the 15-minute one). It now lists the 60-minute price for
-- everyone: the active 60-minute session's price, or the expert's hourly
-- price if the 60-minute session is turned off. Same columns, so nothing
-- that reads it changes shape.

create or replace function public.get_expert_directory_public_v2()
returns table (
  slug text,
  headline text,
  current_position text,
  current_company text,
  profile_image_path text,
  online_enabled boolean,
  in_person_enabled boolean,
  full_name text,
  category_names text[],
  starting_price numeric,
  starting_duration_minutes integer,
  languages text[],
  sessions_completed integer,
  review_count integer,
  rating_avg numeric,
  is_top_expert boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    ep.slug,
    ep.headline,
    ep.current_position,
    ep.current_company,
    ep.profile_image_path,
    ep.online_enabled,
    ep.in_person_enabled,
    p.full_name,
    (
      select array_agg(ec.name order by ec.sort_order)
      from public.expert_profile_categories epc
      join public.expert_categories ec on ec.id = epc.category_id
      where epc.expert_profile_id = ep.id
    ),
    -- Listings show one price for everyone: the 60-minute session.
    coalesce(hour.base_price, ep.base_hourly_price),
    case when coalesce(hour.base_price, ep.base_hourly_price) is null then null else 60 end,
    ep.languages,
    st.sessions_completed,
    st.review_count,
    st.rating_avg,
    st.is_top_expert
  from public.expert_profiles ep
  join public.profiles p on p.id = ep.user_id
  cross join lateral public.expert_public_stats(ep.id) st
  left join lateral (
    select est.base_price
    from public.expert_session_types est
    where est.expert_profile_id = ep.id and est.is_active = true and est.duration_minutes = 60
    limit 1
  ) hour on true
  where ep.profile_status = 'published'
  order by st.is_top_expert desc, st.sessions_completed desc, st.rating_avg desc nulls last,
    st.review_count desc, p.full_name;
$$;

revoke execute on function public.get_expert_directory_public_v2() from public;
grant execute on function public.get_expert_directory_public_v2() to anon, authenticated;
