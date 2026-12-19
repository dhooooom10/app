-- Brain Rot Recovery — optional cloud backup & sync (Supabase / Postgres).
-- Every table is private to its owner via Row Level Security.
-- Apply with the Supabase CLI (`supabase db push`) or paste into the SQL editor.

create table if not exists public.results (
  seq          bigint generated always as identity primary key,
  id           uuid not null,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  game_id      text not null,
  skill        text not null,
  context      text not null,
  level        smallint not null check (level between 1 and 10),
  correct      integer not null check (correct >= 0),
  total        integer not null check (total >= 0),
  attempts     integer,
  accuracy     real not null check (accuracy between 0 and 1),
  performance  real not null check (performance between 0 and 1),
  score        integer not null,
  xp           integer not null,
  duration_ms  integer not null,
  mean_rt_ms   integer,
  played_at    bigint not null,
  local_date   text not null,
  plan_date    text,
  plan_slot    smallint,
  plan_size    smallint,
  inserted_at  timestamptz not null default now(),
  unique (user_id, id)
);
create index if not exists results_user_seq on public.results (user_id, seq);

create table if not exists public.focus_sessions (
  seq          bigint generated always as identity primary key,
  id           uuid not null,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  started_at   bigint not null,
  planned_ms   integer not null,
  actual_ms    integer not null,
  completed    boolean not null,
  local_date   text not null,
  inserted_at  timestamptz not null default now(),
  unique (user_id, id)
);
create index if not exists focus_user_seq on public.focus_sessions (user_id, seq);

-- Small documents (profile, daily plans), merged last-write-wins by updated_at.
create table if not exists public.user_kv (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key         text not null check (key = 'profile' or key like 'plan:%'),
  value       jsonb not null,
  updated_at  bigint not null,
  primary key (user_id, key)
);

alter table public.results enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.user_kv enable row level security;

-- Results and focus sessions are append-only events: select + insert only.
create policy "own results: read"   on public.results for select to authenticated using (user_id = (select auth.uid()));
create policy "own results: insert" on public.results for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own focus: read"     on public.focus_sessions for select to authenticated using (user_id = (select auth.uid()));
create policy "own focus: insert"   on public.focus_sessions for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own kv: read"        on public.user_kv for select to authenticated using (user_id = (select auth.uid()));
create policy "own kv: insert"      on public.user_kv for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own kv: update"      on public.user_kv for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- In-app account deletion: removes the auth user; rows cascade.
create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
