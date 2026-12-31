-- Kiilitte Supabase Backend Schema
-- Run this in your Supabase SQL Editor to enable live cloud auth, profiles, leaderboard & multiplayer rooms.

create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null check (char_length(username) >= 2 and char_length(username) <= 24),
  avatar_emoji text default '⚡',
  country text default 'MA',
  xp integer default 0 check (xp >= 0),
  level integer default 1 check (level >= 1),
  games_played integer default 0,
  wins integer default 0,
  losses integer default 0,
  current_streak integer default 0,
  best_streak integer default 0,
  updated_at timestamptz default now()
);

create table if not exists public.rooms (
  room_code text primary key,
  host_id text not null,
  guest_id text,
  category_id text not null default 'random',
  difficulty text not null default 'medium',
  status text not null default 'waiting',
  state jsonb not null default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.match_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  mode text not null,
  category_id text not null,
  difficulty text not null,
  secret_name text not null,
  won boolean not null,
  attempts_used integer not null,
  duration_sec integer not null,
  xp_earned integer not null,
  score integer not null,
  played_at timestamptz default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.match_history enable row level security;

-- Profiles policies
create policy "Public leaderboard profiles are readable"
  on public.profiles for select using (true);

create policy "Users update their own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Users insert their own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- Rooms policies (authenticated players can create/read/update active rooms)
create policy "Rooms readable by everyone"
  on public.rooms for select using (true);

create policy "Authenticated users can create rooms"
  on public.rooms for insert with check (auth.role() = 'authenticated');

create policy "Participants can update rooms"
  on public.rooms for update using (auth.role() = 'authenticated');

-- Match history policies
create policy "Users read their own match history"
  on public.match_history for select using (auth.uid() = user_id);

create policy "Users insert their own matches"
  on public.match_history for insert with check (auth.uid() = user_id);

-- Enable Realtime publication for multiplayer rooms
alter publication supabase_realtime add table public.rooms;
