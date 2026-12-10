-- The Fine Print: accounts, progress and leaderboards.
-- Every table has row-level security. Players can read and write only their own rows;
-- public leaderboards expose display names and scores through a view, nothing else.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Guest' check (char_length(display_name) between 1 and 24),
  xp integer not null default 0 check (xp >= 0),
  data jsonb not null default '{}'::jsonb,         -- full local-first profile (merged on sync)
  age_confirmed boolean not null default false,    -- 13+ gate confirmed at sign-up
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.runs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  scenario_id text not null,
  plans jsonb not null,
  value numeric(8,1) not null,        -- written by the verifier, not trusted from the client
  stars smallint not null check (stars between 0 and 3),
  created_at timestamptz not null default now()
);

create table if not exists public.achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_id text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table if not exists public.codex (
  user_id uuid not null references auth.users (id) on delete cascade,
  card_id text not null,
  found_at timestamptz not null default now(),
  primary key (user_id, card_id)
);

create table if not exists public.daily_scores (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  value numeric(8,1) not null,
  stars smallint not null check (stars between 0 and 3),
  plan jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, date)                      -- one scored try per day
);

create table if not exists public.shares (
  id text primary key,
  user_id uuid references auth.users (id) on delete set null,
  kind text not null check (kind in ('daily', 'chapter')),
  scenario_id text not null,
  plan jsonb not null,
  value numeric(8,1) not null,
  stars smallint not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.runs enable row level security;
alter table public.achievements enable row level security;
alter table public.codex enable row level security;
alter table public.daily_scores enable row level security;
alter table public.shares enable row level security;

create policy "own profile read" on public.profiles for select using (auth.uid() = id);
create policy "own profile write" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "own profile delete" on public.profiles for delete using (auth.uid() = id);

create policy "own runs read" on public.runs for select using (auth.uid() = user_id);
-- runs and daily_scores are written only by the verifier (service role), so there is no insert policy.

create policy "own achievements" on public.achievements for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own codex" on public.codex for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own daily read" on public.daily_scores for select using (auth.uid() = user_id);
create policy "shares are public" on public.shares for select using (true);

-- Public leaderboard: display names and scores only. No ids, no emails.
create or replace view public.daily_leaderboard with (security_invoker = false) as
  select d.date, p.display_name, d.value, d.stars
  from public.daily_scores d join public.profiles p on p.id = d.user_id;
grant select on public.daily_leaderboard to anon, authenticated;

create index if not exists daily_scores_date_value on public.daily_scores (date, value desc);
