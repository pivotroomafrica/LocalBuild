-- 081: Paying for company plans (Chapa or bank transfer), 6 or 12 months.
--
-- Owner decisions (2026-12-20):
--   * Prices per period (ETB):      6 months   12 months
--       Starter                       8,250      15,000
--       Growth                       33,000      60,000
--       Scale                        66,000     120,000
--   * Free-trial bonus when the company pays during its trial or within 7
--     days after it ends: +1 month on 12 months, +14 days on 6 months.
--
-- Flow: an org owner/admin creates a plan order (create_plan_order). For
-- Chapa the app initializes the transaction with the order's tx_ref
-- (PR-PL-XXXXXXXX) and, after the customer returns or Chapa calls the
-- webhook, the SERVER calls Chapa's Verify API and then
-- finalize_plan_order() (service_role only), which checks amount, currency
-- and tx_ref before applying the plan. For bank transfer the customer
-- submits their transfer reference and a Pivotroom admin confirms it
-- (admin_review_plan_order).
--
-- Paying for the plan you're on extends it from its current end date.
-- Switching to another plan starts now; unused days of the old plan are
-- converted into days of the new one by value.
--
-- Plans bought this way end at plan_expires_at; expire_plans() (daily
-- pg_cron, see docs/BILLING.md) moves them back to free. Plans an admin
-- sets by hand have no end date.
--
-- Requires 080. Non-destructive.

alter table public.organizations
  add column if not exists plan_period text,
  add column if not exists plan_started_at timestamptz,
  add column if not exists plan_expires_at timestamptz;

alter table public.organizations drop constraint if exists organizations_plan_period_check;
alter table public.organizations
  add constraint organizations_plan_period_check check (plan_period is null or plan_period in ('6m', '12m'));

-- ---------------------------------------------------------------------
-- Prices
-- ---------------------------------------------------------------------
create or replace function public.plan_price(p_plan text, p_period text)
returns numeric language sql immutable as $$
  select case p_period
    when '12m' then case p_plan when 'starter' then 15000 when 'growth' then 60000 when 'scale' then 120000 end
    when '6m' then case p_plan when 'starter' then 8250 when 'growth' then 33000 when 'scale' then 66000 end
  end::numeric;
$$;

create or replace function public.plan_period_interval(p_period text)
returns interval language sql immutable as $$
  select case p_period when '12m' then interval '12 months' when '6m' then interval '6 months' end;
$$;

-- ---------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------
create table if not exists public.plan_orders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  plan text not null,
  period text not null,
  amount numeric(12, 2) not null,
  currency text not null default 'ETB',
  method text not null,
  status text not null default 'initiated',
  tx_ref text not null unique,                  -- also the code to put on a bank transfer
  bank_reference text,                          -- the customer's transfer reference
  provider_reference text,
  provider_status text,
  provider_mode text,
  review_note text,
  reviewed_by uuid references auth.users (id) on delete set null,
  bonus_days integer not null default 0,
  credit_days integer not null default 0,
  period_start timestamptz,
  period_end timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint plan_orders_plan_check check (plan in ('starter', 'growth', 'scale')),
  constraint plan_orders_period_check check (period in ('6m', '12m')),
  constraint plan_orders_method_check check (method in ('chapa', 'bank')),
  constraint plan_orders_status_check check (status in (
    'initiated',        -- Chapa started / bank transfer not reported yet
    'pending_review',   -- bank transfer reported, waiting for an admin
    'paid',
    'failed',
    'cancelled',        -- replaced by a newer order before paying
    'requires_review'   -- Chapa said success but amount/currency/tx_ref disagreed
  )),
  constraint plan_orders_bank_reference_length check (bank_reference is null or char_length(bank_reference) <= 120)
);
create index if not exists plan_orders_org_idx on public.plan_orders (org_id, created_at desc);
create index if not exists plan_orders_status_idx on public.plan_orders (status) where status in ('pending_review', 'requires_review');

alter table public.plan_orders enable row level security;
revoke all on public.plan_orders from anon, authenticated;
grant select on public.plan_orders to authenticated;
drop policy if exists plan_orders_select on public.plan_orders;
create policy plan_orders_select on public.plan_orders for select to authenticated
  using ((select public.is_org_admin(org_id)) or (select public.is_admin()));

create or replace function public.generate_plan_tx_ref()
returns text language plpgsql set search_path = public as $$
declare
  v_alphabet text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  v text;
  i int;
  n int := 0;
begin
  loop
    v := 'PR-PL-';
    for i in 1..8 loop
      v := v || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.plan_orders where tx_ref = v);
    n := n + 1;
    if n > 20 then raise exception 'Could not generate a unique reference.' using errcode = '55000'; end if;
  end loop;
  return v;
end;
$$;

-- Org owner/admin starts paying. Replaces any unpaid Chapa/bank order that
-- hasn't been reported yet; refuses while a bank transfer awaits review.
create or replace function public.create_plan_order(p_org uuid, p_plan text, p_period text, p_method text,
                                                    p_provider_mode text default null)
returns table (order_id uuid, tx_ref text, amount numeric, currency text)
language plpgsql security definer set search_path = public as $$
declare
  v_price numeric := public.plan_price(p_plan, p_period);
  v_id uuid;
  v_ref text;
begin
  if auth.uid() is null or not public.is_org_admin(p_org) then
    raise exception 'Only your company''s owner or admins can pay for a plan.' using errcode = '22023';
  end if;
  if v_price is null then raise exception 'Choose a plan and a period.' using errcode = '22023'; end if;
  if p_method not in ('chapa', 'bank') then raise exception 'Choose how to pay.' using errcode = '22023'; end if;
  if exists (select 1 from public.plan_orders o where o.org_id = p_org and o.status = 'pending_review') then
    raise exception 'A bank transfer for your company is waiting for our confirmation. We''ll update your plan as soon as it''s checked.'
      using errcode = '22023';
  end if;
  perform 1 from public.organizations where id = p_org for update;
  update public.plan_orders o set status = 'cancelled', updated_at = now()
    where o.org_id = p_org and o.status = 'initiated';
  v_ref := public.generate_plan_tx_ref();
  insert into public.plan_orders (org_id, created_by, plan, period, amount, method, tx_ref, provider_mode)
  values (p_org, auth.uid(), p_plan, p_period, v_price, p_method, v_ref,
          case when p_method = 'chapa' then p_provider_mode end)
  returning id into v_id;
  return query select v_id, v_ref, v_price, 'ETB'::text;
end;
$$;

-- Chapa initialize failed: the order didn't really start.
create or replace function public.mark_plan_order_failed(p_order uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.plan_orders o
    set status = 'failed', provider_status = left(coalesce(p_reason, 'failed'), 60), updated_at = now()
  where o.id = p_order and o.status = 'initiated' and public.is_org_admin(o.org_id);
end;
$$;

-- Bank transfer: the customer reports their transfer reference.
create or replace function public.submit_plan_bank_reference(p_order uuid, p_reference text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v public.plan_orders;
  v_ref text := left(trim(coalesce(p_reference, '')), 120);
begin
  select * into v from public.plan_orders where id = p_order for update;
  if v.id is null or not public.is_org_admin(v.org_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if v.method <> 'bank' or v.status <> 'initiated' then
    raise exception 'This payment can''t be changed any more.' using errcode = '22023';
  end if;
  if char_length(v_ref) < 3 then
    raise exception 'Enter the reference from your bank transfer.' using errcode = '22023';
  end if;
  update public.plan_orders set bank_reference = v_ref, status = 'pending_review', updated_at = now() where id = p_order;
end;
$$;

-- Applies a paid order to the company: period, trial bonus, credit for
-- unused days of a different plan, unlocks trial matches. Internal only.
create or replace function public.apply_plan_order(p_order uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v public.plan_orders;
  o public.organizations;
  v_start timestamptz := now();
  v_bonus interval := interval '0';
  v_bonus_days integer := 0;
  v_credit_days integer := 0;
  v_last public.plan_orders;
  v_end timestamptz;
begin
  select * into v from public.plan_orders where id = p_order for update;
  select * into o from public.organizations where id = v.org_id for update;

  if o.plan = v.plan and o.plan_expires_at is not null and o.plan_expires_at > now() then
    -- Renewing the same plan: continue from its end date.
    v_start := o.plan_expires_at;
  elsif o.plan <> 'free' and o.plan <> v.plan and o.plan_expires_at is not null and o.plan_expires_at > now() then
    -- Switching plans: unused days of the old one, converted by value.
    select * into v_last from public.plan_orders l
      where l.org_id = o.id and l.status = 'paid' and l.plan = o.plan and l.id <> v.id
      order by l.paid_at desc limit 1;
    if v_last.id is not null and v_last.period_end > v_last.period_start then
      v_credit_days := floor(
        (extract(epoch from o.plan_expires_at - now()) / 86400)
        * (v_last.amount / greatest(1, extract(epoch from v_last.period_end - v_last.period_start) / 86400))
        / (v.amount / greatest(1, extract(epoch from (now() + public.plan_period_interval(v.period)) - now()) / 86400))
      )::integer;
    end if;
  end if;

  -- Free-trial bonus: paid during the trial or within 7 days after it.
  if o.trial_started_at is not null and o.trial_converted_at is null
     and (o.trial_ends_at is null or now() <= o.trial_ends_at + interval '7 days') then
    v_bonus := case v.period when '12m' then interval '1 month' else interval '14 days' end;
  end if;

  v_end := v_start + public.plan_period_interval(v.period) + v_bonus + make_interval(days => v_credit_days);
  v_bonus_days := extract(day from (v_start + public.plan_period_interval(v.period) + v_bonus)
                                    - (v_start + public.plan_period_interval(v.period)))::integer;

  update public.plan_orders set
    status = 'paid', paid_at = coalesce(paid_at, now()), period_start = v_start, period_end = v_end,
    bonus_days = v_bonus_days, credit_days = v_credit_days, updated_at = now()
  where id = v.id;

  update public.organizations set
    plan = v.plan,
    plan_period = v.period,
    plan_started_at = case when o.plan = v.plan and o.plan_started_at is not null then o.plan_started_at else v_start end,
    plan_expires_at = v_end,
    bonus_month = bonus_month or v_bonus_days > 0,
    trial_converted_at = case when trial_started_at is not null and trial_converted_at is null then now() else trial_converted_at end
  where id = o.id;

  update public.opportunities set locked = false, updated_at = now() where org_id = o.id and locked;
end;
$$;

-- The only path that marks a Chapa plan order paid. Called by the server
-- after it has itself called Chapa's Verify Transaction API.
create or replace function public.finalize_plan_order(
  p_tx_ref text,
  p_verified_status text,
  p_verified_amount numeric,
  p_verified_currency text,
  p_verified_tx_ref text default null,
  p_provider_reference text default null,
  p_provider_mode text default null
)
returns table (final_status text, org_id uuid, newly_paid boolean)
language plpgsql security definer set search_path = public as $$
declare
  v public.plan_orders;
begin
  select * into v from public.plan_orders o where o.tx_ref = p_tx_ref for update;
  if v.id is null then raise exception 'Unknown plan order.' using errcode = '22023'; end if;
  if v.method <> 'chapa' then raise exception 'Not a Chapa order.' using errcode = '22023'; end if;

  -- Already settled: same answer every time.
  if v.status in ('paid', 'requires_review') then
    return query select v.status, v.org_id, false;
    return;
  end if;

  update public.plan_orders set
    provider_status = left(coalesce(p_verified_status, ''), 60),
    provider_reference = coalesce(left(p_provider_reference, 120), provider_reference),
    provider_mode = coalesce(p_provider_mode, provider_mode),
    updated_at = now()
  where id = v.id;

  if p_verified_status = 'success' then
    -- Money was taken even if this order had been replaced meanwhile.
    if p_verified_amount is distinct from v.amount or upper(coalesce(p_verified_currency, '')) <> v.currency
       or (p_verified_tx_ref is not null and p_verified_tx_ref <> v.tx_ref) then
      update public.plan_orders set status = 'requires_review',
        review_note = format('Chapa reported %s %s for %s; expected %s %s.', p_verified_amount, p_verified_currency,
                             coalesce(p_verified_tx_ref, v.tx_ref), v.amount, v.currency)
      where id = v.id;
      return query select 'requires_review'::text, v.org_id, false;
      return;
    end if;
    perform public.apply_plan_order(v.id);
    return query select 'paid'::text, v.org_id, true;
    return;
  elsif p_verified_status = 'failed' and v.status = 'initiated' then
    update public.plan_orders set status = 'failed' where id = v.id;
    return query select 'failed'::text, v.org_id, false;
    return;
  end if;
  return query select v.status, v.org_id, false;
end;
$$;

-- Pivotroom admins: confirm a bank transfer (or a Chapa payment that needed
-- review) or reject it.
create or replace function public.admin_review_plan_order(p_order uuid, p_approve boolean, p_note text default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  v public.plan_orders;
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  select * into v from public.plan_orders where id = p_order for update;
  if v.id is null or v.status not in ('pending_review', 'requires_review', 'initiated') then
    raise exception 'This payment has already been handled.' using errcode = '22023';
  end if;
  update public.plan_orders set review_note = nullif(left(trim(coalesce(p_note, '')), 400), ''),
    reviewed_by = auth.uid(), updated_at = now() where id = v.id;
  if p_approve then
    perform public.apply_plan_order(v.id);
    return 'paid';
  end if;
  update public.plan_orders set status = 'failed' where id = v.id;
  return 'failed';
end;
$$;

-- Daily (pg_cron): plans bought for a period end at plan_expires_at.
create or replace function public.expire_plans()
returns integer language sql security definer set search_path = public as $$
  with e as (
    update public.organizations set plan = 'free', plan_period = null
    where plan <> 'free' and plan_expires_at is not null and plan_expires_at < now()
    returning 1
  )
  select count(*)::integer from e;
$$;

-- An admin setting a plan by hand (080) gives it no end date.
create or replace function public.admin_set_org_plan(p_org uuid, p_plan text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  update public.organizations set
    plan = p_plan,
    plan_period = null,
    plan_expires_at = null,
    plan_started_at = case when p_plan <> 'free' then coalesce(plan_started_at, now()) end,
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

-- ---------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------
do $$
declare
  f text;
begin
  foreach f in array array[
    'create_plan_order(uuid, text, text, text, text)',
    'mark_plan_order_failed(uuid, text)',
    'submit_plan_bank_reference(uuid, text)',
    'admin_review_plan_order(uuid, boolean, text)',
    'admin_set_org_plan(uuid, text)',
    'plan_price(text, text)',
    'plan_period_interval(text)'
  ]
  loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated, service_role', f);
  end loop;
  foreach f in array array[
    'generate_plan_tx_ref()',
    'apply_plan_order(uuid)',
    'finalize_plan_order(text, text, numeric, text, text, text, text)',
    'expire_plans()'
  ]
  loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
