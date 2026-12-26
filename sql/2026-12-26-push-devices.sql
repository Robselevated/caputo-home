-- 2026-12-26 Grocery notifications per phone. Both phones use one login, and
-- the old single users.push_subscription skipped whoever made the change, so
-- there was never anyone left to notify. Each phone now has its own row.
-- Run in the Supabase SQL editor BEFORE the app update deploys. Safe to re-run.
-- Rollback:
--   alter table grocery_notifications drop column if exists from_endpoint;
--   drop table if exists push_devices;

create table if not exists push_devices (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references users(id) on delete cascade,
  household_id     uuid not null references households(id) on delete cascade,
  endpoint         text not null unique,
  subscription     jsonb not null,
  last_notified_at timestamptz,
  created_at       timestamptz not null default now()
);

create index if not exists push_devices_household_idx on push_devices (household_id);

alter table push_devices enable row level security;

drop policy if exists push_devices_own on push_devices;
create policy push_devices_own on push_devices
  for all
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and household_id = get_my_household_id());

-- Which phone made a queued change, so it is never told about its own.
alter table grocery_notifications add column if not exists from_endpoint text;

-- Carry over the phone that already said yes.
insert into push_devices (user_id, household_id, endpoint, subscription)
select id, household_id, push_subscription->>'endpoint', push_subscription
  from users
 where push_subscription->>'endpoint' is not null and household_id is not null
on conflict (endpoint) do nothing;
