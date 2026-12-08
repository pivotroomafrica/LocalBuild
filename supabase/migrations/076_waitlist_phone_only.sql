-- 076: People who join with a phone number (no email) are on the waitlist
-- too. A sign-up needs an email or a phone; phone-only rows are keyed by
-- the number so the same person isn't listed twice.

alter table public.waitlist_signups alter column email drop not null;
alter table public.waitlist_signups drop constraint if exists waitlist_signups_email_shape;
alter table public.waitlist_signups
  add constraint waitlist_signups_email_shape check (
    email is null or (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254)
  );
alter table public.waitlist_signups drop constraint if exists waitlist_signups_contact;
alter table public.waitlist_signups
  add constraint waitlist_signups_contact check (email is not null or phone is not null);

create or replace function public.join_waitlist(
  p_full_name text,
  p_email text,
  p_phone text,
  p_country text,
  p_city text,
  p_interest text
)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_phone text := nullif(left(regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g'), 40), '');
  v_name text := trim(regexp_replace(coalesce(p_full_name, ''), '\s+', ' ', 'g'));
  v_key text;
begin
  if v_name = '' or char_length(v_name) > 120 then
    raise exception 'invalid name' using errcode = '22023';
  end if;
  if v_email <> '' then
    if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then
      raise exception 'invalid email' using errcode = '22023';
    end if;
    v_key := v_email;
  elsif v_phone is not null and char_length(v_phone) >= 8 then
    v_key := 'phone:' || v_phone;
  else
    raise exception 'an email or a phone number is required' using errcode = '22023';
  end if;
  -- A flood guard: at most 300 new sign-ups in any 10 minutes overall.
  if (select count(*) from public.waitlist_signups where created_at > now() - interval '10 minutes') >= 300 then
    raise exception 'busy' using errcode = '53400';
  end if;

  insert into public.waitlist_signups (full_name, email, email_key, phone, country, city, interest)
  values (
    v_name,
    nullif(trim(coalesce(p_email, '')), ''),
    v_key,
    v_phone,
    nullif(left(trim(coalesce(p_country, '')), 100), ''),
    nullif(left(trim(coalesce(p_city, '')), 100), ''),
    nullif(left(trim(coalesce(p_interest, '')), 1000), '')
  )
  on conflict (email_key) do nothing;

  return case when found then 'joined' else 'already' end;
end;
$$;
revoke execute on function public.join_waitlist(text, text, text, text, text, text) from public;
grant execute on function public.join_waitlist(text, text, text, text, text, text) to anon, authenticated;
