-- 086: outreach between companies (owner decision 2026-12-21).
--
-- From an opportunity, an employee sends a short message (AI-drafted or
-- written by hand) to the matched company. The matched company's owner and
-- admins see it as a request and Accept or Decline. Once accepted, both
-- sides write in one conversation, can share their own contact details and
-- propose a meeting. The sender's opportunity moves along the pipeline by
-- itself: sent -> Contacted, accepted -> Interested, meeting -> Meeting.
--
-- Privacy: the receiving company never sees the interest, the score or the
-- reason — only the message. No table is readable directly; the app reads
-- through the functions below, which check the caller's side.
--
-- Abuse limits: 10 new conversations per company per day; one open
-- conversation per pair of companies; no new request for 30 days after a
-- decline; the receiver can block the sender, and either side can report.

create table if not exists public.outreach_threads (
  id uuid primary key default gen_random_uuid(),
  from_org uuid not null references public.organizations (id) on delete cascade,
  to_org uuid not null references public.organizations (id) on delete cascade,
  opportunity_id uuid references public.opportunities (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  responded_by uuid references auth.users (id) on delete set null,
  last_message_at timestamptz not null default now(),
  constraint outreach_threads_status_check check (status in ('pending', 'accepted', 'declined', 'closed')),
  constraint outreach_threads_two_orgs check (from_org <> to_org)
);
create unique index if not exists outreach_threads_open_pair
  on public.outreach_threads (least(from_org, to_org), greatest(from_org, to_org)) where status in ('pending', 'accepted');
create index if not exists outreach_threads_from_idx on public.outreach_threads (from_org, last_message_at desc);
create index if not exists outreach_threads_to_idx on public.outreach_threads (to_org, last_message_at desc);

create table if not exists public.outreach_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.outreach_threads (id) on delete cascade,
  sender_org uuid references public.organizations (id) on delete set null,
  sender_user uuid references auth.users (id) on delete set null,
  kind text not null default 'text',
  body text not null,
  meeting_at timestamptz,
  meeting_place text,
  created_at timestamptz not null default clock_timestamp(),
  constraint outreach_messages_kind_check check (kind in ('text', 'contact', 'meeting', 'system')),
  constraint outreach_messages_body_length check (char_length(body) between 1 and 4000),
  constraint outreach_messages_place_length check (meeting_place is null or char_length(meeting_place) <= 200)
);
create index if not exists outreach_messages_thread_idx on public.outreach_messages (thread_id, created_at);

create table if not exists public.outreach_reads (
  thread_id uuid not null references public.outreach_threads (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (thread_id, user_id)
);

create table if not exists public.outreach_blocks (
  org_id uuid not null references public.organizations (id) on delete cascade,
  blocked_org_id uuid not null references public.organizations (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (org_id, blocked_org_id)
);

create table if not exists public.outreach_reports (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.outreach_threads (id) on delete cascade,
  reporter_org uuid references public.organizations (id) on delete set null,
  reporter_user uuid references auth.users (id) on delete set null,
  reason text not null,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  constraint outreach_reports_reason_length check (char_length(reason) between 3 and 1000),
  constraint outreach_reports_status_check check (status in ('open', 'closed'))
);

alter table public.outreach_threads enable row level security;
alter table public.outreach_messages enable row level security;
alter table public.outreach_reads enable row level security;
alter table public.outreach_blocks enable row level security;
alter table public.outreach_reports enable row level security;
revoke all on public.outreach_threads, public.outreach_messages, public.outreach_reads,
  public.outreach_blocks, public.outreach_reports from anon, authenticated;
-- Pivotroom admins can read reports (Admin pages); everything else goes
-- through the functions.
grant select on public.outreach_reports to authenticated;
drop policy if exists outreach_reports_admin on public.outreach_reports;
create policy outreach_reports_admin on public.outreach_reports for select to authenticated using ((select public.is_admin()));

alter table public.app_notifications drop constraint if exists app_notifications_kind_check;
alter table public.app_notifications add constraint app_notifications_kind_check
  check (kind in ('opportunities', 'matching_ready', 'plan_expiry', 'verification', 'outreach'));

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------

-- 'from' (sending company: the person who sent it, company admins, or
-- whoever can see the interest), 'to' (receiving company's owner/admins),
-- or null.
create or replace function public.outreach_side(t public.outreach_threads)
returns text language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is not null and public.is_org_member(t.from_org)
         and (t.created_by = auth.uid() or public.is_org_admin(t.from_org)
              or exists (select 1 from public.opportunities op
                         where op.id = t.opportunity_id and public.can_see_interest(op.interest_id)))
      then 'from'
    when auth.uid() is not null and public.is_org_admin(t.to_org) then 'to'
  end;
$$;

-- Moves the sender's opportunity forward, never backwards.
create or replace function public.outreach_advance(p_opportunity uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v public.opportunities;
  v_order text[] := array['new', 'saved', 'reviewing', 'contacted', 'interested', 'meeting', 'negotiation', 'won', 'lost'];
begin
  if p_opportunity is null then return; end if;
  select * into v from public.opportunities where id = p_opportunity for update;
  if v.id is null or v.status in ('won', 'lost') then return; end if;
  if v.status <> 'dismissed' and array_position(v_order, v.status) >= array_position(v_order, p_status) then return; end if;
  update public.opportunities set status = p_status, updated_at = now(), seen_at = coalesce(seen_at, now()) where id = v.id;
  insert into public.opportunity_events (opportunity_id, from_status, to_status, actor_id) values (v.id, v.status, p_status, auth.uid());
  update public.interests set last_activity_at = now() where id = v.interest_id;
end;
$$;

-- Notifies the other side: the sender (and from-side admins) or the
-- receiver's owner/admins. One notification per person per thread per 30
-- minutes, so a quick back-and-forth doesn't buzz every message.
create or replace function public.outreach_notify(t public.outreach_threads, p_to_side text, p_title text, p_body text)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.app_notifications (user_id, org_id, kind, title, body, url, dedupe_key)
  select m.user_id, m.org_id, 'outreach', p_title, left(p_body, 280), '/app/messages/' || t.id,
         'out:' || t.id || ':' || m.user_id || ':' || floor(extract(epoch from clock_timestamp()) / 1800)::bigint
  from public.organization_members m
  where m.status = 'active' and m.user_id is distinct from auth.uid()
    and ((p_to_side = 'to' and m.org_id = t.to_org and m.role in ('owner', 'admin'))
      or (p_to_side = 'from' and m.org_id = t.from_org and (m.user_id = t.created_by or m.role in ('owner', 'admin'))))
  on conflict (dedupe_key) do nothing;
end;
$$;

-- ---------------------------------------------------------------------
-- Actions
-- ---------------------------------------------------------------------

create or replace function public.start_outreach(p_opportunity uuid, p_body text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_op public.opportunities;
  v_body text := trim(coalesce(p_body, ''));
  v_from public.organizations;
  v_to public.organizations;
  v_id uuid;
  v_thread public.outreach_threads;
begin
  select * into v_op from public.opportunities where id = p_opportunity;
  if v_op.id is null or v_op.locked or v_op.visible_from is null or v_op.visible_from > now()
     or not public.is_org_member(v_op.org_id) or not public.can_see_interest(v_op.interest_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select * into v_from from public.organizations where id = v_op.org_id;
  select * into v_to from public.organizations where id = v_op.company_org_id;
  if v_from.suspended_at is not null or v_to.suspended_at is not null then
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
  select * into v_thread from public.outreach_threads
    where least(from_org, to_org) = least(v_from.id, v_to.id) and greatest(from_org, to_org) = greatest(v_from.id, v_to.id)
      and status in ('pending', 'accepted');
  if v_thread.id is not null then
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
  values (v_from.id, v_to.id, v_op.id, auth.uid()) returning * into v_thread;
  insert into public.outreach_messages (thread_id, sender_org, sender_user, body)
  values (v_thread.id, v_from.id, auth.uid(), v_body);
  insert into public.outreach_reads (thread_id, user_id, read_at) values (v_thread.id, auth.uid(), clock_timestamp())
    on conflict (thread_id, user_id) do update set read_at = clock_timestamp();
  perform public.outreach_advance(v_op.id, 'contacted');
  perform public.outreach_notify(v_thread, 'to', format('New request from %s', v_from.name), v_body);
  return v_thread.id;
end;
$$;

create or replace function public.respond_outreach(p_thread uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  t public.outreach_threads;
  v_to_name text;
begin
  select * into t from public.outreach_threads where id = p_thread for update;
  if t.id is null or not public.is_org_admin(t.to_org) then raise exception 'not authorized' using errcode = '42501'; end if;
  if t.status <> 'pending' then raise exception 'This request was already answered.' using errcode = '22023'; end if;
  select name into v_to_name from public.organizations where id = t.to_org;
  update public.outreach_threads
    set status = case when p_accept then 'accepted' else 'declined' end,
        responded_at = now(), responded_by = auth.uid(), last_message_at = clock_timestamp()
    where id = p_thread returning * into t;
  insert into public.outreach_messages (thread_id, sender_org, sender_user, kind, body)
  values (p_thread, t.to_org, auth.uid(), 'system',
          case when p_accept then format('%s accepted. You can write to each other here.', v_to_name)
               else format('%s declined this request.', v_to_name) end);
  if p_accept then perform public.outreach_advance(t.opportunity_id, 'interested'); end if;
  perform public.outreach_notify(t, 'from',
    case when p_accept then format('%s accepted your request', v_to_name) else format('%s declined your request', v_to_name) end,
    case when p_accept then 'Open the conversation to continue.' else 'You can look at your other opportunities.' end);
end;
$$;

create or replace function public.send_outreach_message(p_thread uuid, p_body text)
returns void language plpgsql security definer set search_path = public as $$
declare
  t public.outreach_threads;
  v_side text;
  v_body text := trim(coalesce(p_body, ''));
  v_name text;
begin
  select * into t from public.outreach_threads where id = p_thread for update;
  v_side := public.outreach_side(t);
  if t.id is null or v_side is null then raise exception 'not authorized' using errcode = '42501'; end if;
  if t.status <> 'accepted' then raise exception 'You can write once the request is accepted.' using errcode = '22023'; end if;
  if v_body = '' then raise exception 'Write a message first.' using errcode = '22023'; end if;
  if char_length(v_body) > 4000 then raise exception 'Keep messages under 4,000 characters.' using errcode = '22023'; end if;
  insert into public.outreach_messages (thread_id, sender_org, sender_user, body)
  values (p_thread, case when v_side = 'from' then t.from_org else t.to_org end, auth.uid(), v_body);
  update public.outreach_threads set last_message_at = clock_timestamp() where id = p_thread;
  insert into public.outreach_reads (thread_id, user_id, read_at) values (p_thread, auth.uid(), clock_timestamp())
    on conflict (thread_id, user_id) do update set read_at = clock_timestamp();
  select name into v_name from public.organizations where id = case when v_side = 'from' then t.from_org else t.to_org end;
  perform public.outreach_notify(t, case when v_side = 'from' then 'to' else 'from' end, format('New message from %s', v_name), v_body);
end;
$$;

-- Shares the caller's own name, email and phone in the conversation.
create or replace function public.share_outreach_contact(p_thread uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
declare
  t public.outreach_threads;
  v_side text;
  v_line text;
begin
  select * into t from public.outreach_threads where id = p_thread for update;
  v_side := public.outreach_side(t);
  if t.id is null or v_side is null then raise exception 'not authorized' using errcode = '42501'; end if;
  if t.status <> 'accepted' then raise exception 'You can share contact details once the request is accepted.' using errcode = '22023'; end if;
  select concat_ws(' · ', nullif(trim(p.full_name), ''),
                   case when u.email_confirmed_at is not null then u.email end,
                   case when u.phone_confirmed_at is not null and u.phone is not null then '+' || u.phone end)
    into v_line
  from auth.users u left join public.profiles p on p.id = u.id where u.id = auth.uid();
  if coalesce(v_line, '') = '' then raise exception 'Add your name, email or phone to your account first.' using errcode = '22023'; end if;
  insert into public.outreach_messages (thread_id, sender_org, sender_user, kind, body)
  values (p_thread, case when v_side = 'from' then t.from_org else t.to_org end, auth.uid(), 'contact', v_line);
  update public.outreach_threads set last_message_at = clock_timestamp() where id = p_thread;
  perform public.outreach_notify(t, case when v_side = 'from' then 'to' else 'from' end, 'Contact details shared', v_line);
end;
$$;

create or replace function public.propose_outreach_meeting(p_thread uuid, p_at timestamptz, p_place text)
returns void language plpgsql security definer set search_path = public as $$
declare
  t public.outreach_threads;
  v_side text;
  v_place text := nullif(left(trim(coalesce(p_place, '')), 200), '');
  v_body text;
begin
  select * into t from public.outreach_threads where id = p_thread for update;
  v_side := public.outreach_side(t);
  if t.id is null or v_side is null then raise exception 'not authorized' using errcode = '42501'; end if;
  if t.status <> 'accepted' then raise exception 'You can propose a meeting once the request is accepted.' using errcode = '22023'; end if;
  if p_at is null or p_at < now() + interval '30 minutes' or p_at > now() + interval '180 days' then
    raise exception 'Pick a time at least 30 minutes from now and within 6 months.' using errcode = '22023';
  end if;
  v_body := format('Meeting proposed for %s (Addis time)%s',
                   to_char(p_at at time zone 'Africa/Addis_Ababa', 'Dy FMDD Mon YYYY, HH24:MI'),
                   case when v_place is not null then ' · ' || v_place else '' end);
  insert into public.outreach_messages (thread_id, sender_org, sender_user, kind, body, meeting_at, meeting_place)
  values (p_thread, case when v_side = 'from' then t.from_org else t.to_org end, auth.uid(), 'meeting', v_body, p_at, v_place);
  update public.outreach_threads set last_message_at = clock_timestamp() where id = p_thread;
  perform public.outreach_advance(t.opportunity_id, 'meeting');
  perform public.outreach_notify(t, case when v_side = 'from' then 'to' else 'from' end, 'Meeting proposed', v_body);
end;
$$;

-- Receiver blocks the sending company: the conversation closes and no new
-- request from them is possible.
create or replace function public.block_outreach(p_thread uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  t public.outreach_threads;
begin
  select * into t from public.outreach_threads where id = p_thread for update;
  if t.id is null or not public.is_org_admin(t.to_org) then raise exception 'not authorized' using errcode = '42501'; end if;
  insert into public.outreach_blocks (org_id, blocked_org_id, created_by) values (t.to_org, t.from_org, auth.uid())
    on conflict do nothing;
  update public.outreach_threads set status = 'closed', last_message_at = now() where id = p_thread;
end;
$$;

create or replace function public.report_outreach(p_thread uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare
  t public.outreach_threads;
  v_side text;
  v_reason text := left(trim(coalesce(p_reason, '')), 1000);
begin
  select * into t from public.outreach_threads where id = p_thread;
  v_side := public.outreach_side(t);
  if t.id is null or v_side is null then raise exception 'not authorized' using errcode = '42501'; end if;
  if char_length(v_reason) < 3 then raise exception 'Tell us briefly what happened.' using errcode = '22023'; end if;
  insert into public.outreach_reports (thread_id, reporter_org, reporter_user, reason)
  values (p_thread, case when v_side = 'from' then t.from_org else t.to_org end, auth.uid(), v_reason);
  insert into public.app_notifications (user_id, kind, title, body, url, dedupe_key)
  select p.id, 'outreach', 'A conversation was reported', left(v_reason, 280), '/admin/companies',
         'report:' || t.id || ':' || p.id || ':' || (extract(epoch from clock_timestamp()) * 1000)::bigint
  from public.profiles p where p.role = 'admin'
  on conflict (dedupe_key) do nothing;
end;
$$;

create or replace function public.mark_outreach_read(p_thread uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  t public.outreach_threads;
begin
  select * into t from public.outreach_threads where id = p_thread;
  if t.id is null or public.outreach_side(t) is null then return; end if;
  insert into public.outreach_reads (thread_id, user_id, read_at) values (p_thread, auth.uid(), clock_timestamp())
    on conflict (thread_id, user_id) do update set read_at = clock_timestamp();
end;
$$;

-- ---------------------------------------------------------------------
-- Reads
-- ---------------------------------------------------------------------

create or replace function public.my_outreach_threads(p_org uuid)
returns table (id uuid, direction text, status text, other_name text, other_verified boolean,
               interest_title text, last_message_at timestamptz, preview text, unread boolean, opportunity_id uuid,
               other_org uuid)
language sql stable security definer set search_path = public as $$
  select t.id,
         case when t.from_org = p_org then 'sent' else 'received' end,
         t.status, o.name, o.verification_status = 'verified',
         case when t.from_org = p_org then (select i.title from public.opportunities op join public.interests i on i.id = op.interest_id
                                            where op.id = t.opportunity_id and public.can_see_interest(i.id)) end,
         t.last_message_at,
         (select left(m.body, 140) from public.outreach_messages m where m.thread_id = t.id order by m.created_at desc limit 1),
         t.last_message_at > coalesce((select r.read_at from public.outreach_reads r where r.thread_id = t.id and r.user_id = auth.uid()), '-infinity'),
         case when t.from_org = p_org then t.opportunity_id end,
         o.id
  from public.outreach_threads t
  join public.organizations o on o.id = case when t.from_org = p_org then t.to_org else t.from_org end
  where (t.from_org = p_org or t.to_org = p_org)
    and public.outreach_side(t) = case when t.from_org = p_org then 'from' else 'to' end
  order by t.last_message_at desc
  limit 200;
$$;

create or replace function public.my_unread_outreach(p_org uuid)
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.my_outreach_threads(p_org) x
  where x.unread and x.status in ('pending', 'accepted');
$$;

create or replace function public.outreach_thread(p_thread uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  t public.outreach_threads;
  v_side text;
  o public.organizations;
  me public.organizations;
  v_title text;
begin
  select * into t from public.outreach_threads where id = p_thread;
  v_side := public.outreach_side(t);
  if t.id is null or v_side is null then return null; end if;
  select * into o from public.organizations where id = case when v_side = 'from' then t.to_org else t.from_org end;
  select * into me from public.organizations where id = case when v_side = 'from' then t.from_org else t.to_org end;
  if v_side = 'from' then
    select i.title into v_title from public.opportunities op join public.interests i on i.id = op.interest_id
    where op.id = t.opportunity_id and public.can_see_interest(i.id);
  end if;
  return jsonb_build_object(
    'id', t.id, 'side', v_side, 'status', t.status, 'created_at', t.created_at,
    'my_org_id', me.id, 'my_org_name', me.name,
    'other_name', o.name, 'other_city', o.city, 'other_type', o.company_type, 'other_industry', o.industry,
    'other_verified', o.verification_status = 'verified', 'other_description', o.description,
    'interest_title', v_title, 'opportunity_id', case when v_side = 'from' then t.opportunity_id end);
end;
$$;

create or replace function public.outreach_thread_messages(p_thread uuid)
returns table (id uuid, kind text, body text, meeting_at timestamptz, meeting_place text, created_at timestamptz,
               mine boolean, my_company boolean, sender_name text)
language sql stable security definer set search_path = public as $$
  select m.id, m.kind, m.body, m.meeting_at, m.meeting_place, m.created_at,
         m.sender_user = auth.uid(),
         m.sender_org = case when public.outreach_side(t) = 'from' then t.from_org else t.to_org end,
         coalesce(nullif(trim(p.full_name), ''), so.name)
  from public.outreach_threads t
  join public.outreach_messages m on m.thread_id = t.id
  left join public.profiles p on p.id = m.sender_user
  left join public.organizations so on so.id = m.sender_org
  where t.id = p_thread and public.outreach_side(t) is not null
  order by m.created_at;
$$;

-- Grants
do $$
declare f text;
begin
  foreach f in array array[
    'start_outreach(uuid, text)', 'respond_outreach(uuid, boolean)', 'send_outreach_message(uuid, text)',
    'share_outreach_contact(uuid)', 'propose_outreach_meeting(uuid, timestamptz, text)', 'block_outreach(uuid)',
    'report_outreach(uuid, text)', 'mark_outreach_read(uuid)', 'my_outreach_threads(uuid)', 'my_unread_outreach(uuid)',
    'outreach_thread(uuid)', 'outreach_thread_messages(uuid)'
  ]
  loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated, service_role', f);
  end loop;
end $$;
revoke execute on function public.outreach_side(public.outreach_threads) from public, anon, authenticated;
revoke execute on function public.outreach_advance(uuid, text) from public, anon, authenticated;
revoke execute on function public.outreach_notify(public.outreach_threads, text, text, text) from public, anon, authenticated;
grant execute on function public.outreach_side(public.outreach_threads), public.outreach_advance(uuid, text),
  public.outreach_notify(public.outreach_threads, text, text, text) to service_role;
