-- Planner cloud sync: run this once in Supabase → SQL Editor → New query → Run.

-- One row per person, holding their whole planner as JSON.
create table if not exists public.planner (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

-- Signed-in users may use the table at all (newer projects don't grant this automatically).
-- Anonymous visitors get nothing. Row-level security below narrows it to each person's own row.
grant select, insert, update, delete on table public.planner to authenticated;

-- Row-level security: each signed-in person can only see and change their own row.
alter table public.planner enable row level security;

drop policy if exists "planner: read own"   on public.planner;
drop policy if exists "planner: insert own" on public.planner;
drop policy if exists "planner: update own" on public.planner;
drop policy if exists "planner: delete own" on public.planner;

create policy "planner: read own"   on public.planner for select to authenticated using ((select auth.uid()) = user_id);
create policy "planner: insert own" on public.planner for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "planner: update own" on public.planner for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "planner: delete own" on public.planner for delete to authenticated using ((select auth.uid()) = user_id);

-- Live updates: lets open devices hear about changes instantly.
do $$
begin
  alter publication supabase_realtime add table public.planner;
exception when duplicate_object then null;
end $$;
