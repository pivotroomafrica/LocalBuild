-- 085: company verification requests (owner decision 2026-12-21).
--
-- A company owner or admin sends the company's TIN (10 digits) and a photo
-- or PDF of its business licence. The licence goes to the private
-- 'company-licences' bucket, uploaded by the server with the service role
-- after it checked the person (no storage policy lets users read or write
-- it). Pivotroom admins see the request under Admin -> Verification, open
-- the licence through a short-lived link and approve or decline with a
-- reason. Both sides are notified (084). No outside lookups (eTrade etc.)
-- are made: the admin checks the document.

alter table public.organizations
  add column if not exists licence_path text,
  add column if not exists verification_requested_at timestamptz,
  add column if not exists verification_note text,
  add column if not exists verification_reviewed_by uuid references auth.users (id) on delete set null;

alter table public.organizations drop constraint if exists organizations_verification_note_length;
alter table public.organizations
  add constraint organizations_verification_note_length check (verification_note is null or char_length(verification_note) <= 500);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('company-licences', 'company-licences', false, 5242880,
        array['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

alter table public.app_notifications drop constraint if exists app_notifications_kind_check;
alter table public.app_notifications add constraint app_notifications_kind_check
  check (kind in ('opportunities', 'matching_ready', 'plan_expiry', 'verification'));

-- Owner/admin sends (or resends after a decline) the TIN and licence.
create or replace function public.request_org_verification(p_org uuid, p_tin text, p_licence_path text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_org public.organizations;
  v_tin text := regexp_replace(coalesce(p_tin, ''), '\D', '', 'g');
begin
  if auth.uid() is null or not public.is_org_admin(p_org) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select * into v_org from public.organizations where id = p_org for update;
  if v_org.verification_status = 'verified' then
    raise exception 'Your company is already verified.' using errcode = '22023';
  end if;
  if v_tin !~ '^[0-9]{10}$' then
    raise exception 'A TIN has 10 digits.' using errcode = '22023';
  end if;
  if exists (select 1 from public.organizations where tin = v_tin and id <> p_org) then
    raise exception 'This TIN is already registered to another company on Pivotroom. Contact us if that''s a mistake.'
      using errcode = '22023';
  end if;
  if p_licence_path is null or p_licence_path not like p_org::text || '/%' then
    raise exception 'Add a photo or PDF of your business licence.' using errcode = '22023';
  end if;

  update public.organizations
    set tin = v_tin, licence_path = p_licence_path, verification_status = 'pending',
        verification_requested_at = now(), verification_note = null, verification_reviewed_by = null
    where id = p_org;

  insert into public.app_notifications (user_id, kind, title, body, url, dedupe_key)
  select p.id, 'verification', 'Company to verify',
         format('%s sent its TIN and business licence.', v_org.name),
         '/admin/verification', 'verify-req:' || p_org || ':' || (extract(epoch from clock_timestamp()) * 1000)::bigint || ':' || p.id
  from public.profiles p where p.role = 'admin'
  on conflict (dedupe_key) do nothing;
end;
$$;

-- Pivotroom admin approves or declines a request.
create or replace function public.admin_review_org_verification(p_org uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_org public.organizations;
  v_note text := nullif(left(trim(coalesce(p_note, '')), 500), '');
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  select * into v_org from public.organizations where id = p_org for update;
  if v_org.id is null or v_org.verification_status <> 'pending' then
    raise exception 'This company has no verification request waiting.' using errcode = '22023';
  end if;
  if not p_approve and v_note is null then
    raise exception 'Say why, so the company can fix it.' using errcode = '22023';
  end if;

  update public.organizations
    set verification_status = case when p_approve then 'verified' else 'rejected' end,
        verified_at = case when p_approve then now() else verified_at end,
        verification_note = v_note,
        verification_reviewed_by = auth.uid()
    where id = p_org;

  insert into public.app_notifications (user_id, org_id, kind, title, body, url, dedupe_key)
  select m.user_id, p_org, 'verification',
         case when p_approve then 'Your company is verified' else 'Verification needs another look' end,
         case when p_approve
              then format('%s is verified. With a complete profile it can appear in other companies'' weekly opportunities.', v_org.name)
              else format('We couldn''t verify %s: %s', v_org.name, v_note) end,
         '/app/settings', 'verify-res:' || p_org || ':' || (extract(epoch from clock_timestamp()) * 1000)::bigint || ':' || m.user_id
  from public.organization_members m
  where m.org_id = p_org and m.status = 'active' and m.role in ('owner', 'admin')
  on conflict (dedupe_key) do nothing;
end;
$$;

revoke execute on function public.request_org_verification(uuid, text, text) from public, anon;
grant execute on function public.request_org_verification(uuid, text, text) to authenticated, service_role;
revoke execute on function public.admin_review_org_verification(uuid, boolean, text) from public, anon;
grant execute on function public.admin_review_org_verification(uuid, boolean, text) to authenticated, service_role;
