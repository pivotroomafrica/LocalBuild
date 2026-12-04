-- 072: Mark push subscriptions made from the installed app.
--
-- A phone can hold two subscriptions for one person: one from a browser
-- tab (e.g. Brave) and one from the installed app. Both got every
-- notification. With this flag the server sends to the installed app and
-- skips browser subscriptions on the same kind of device, and saving the
-- app's subscription clears those browser leftovers.

alter table public.push_subscriptions
  add column if not exists installed_app boolean not null default false;

grant insert (installed_app) on public.push_subscriptions to authenticated;
