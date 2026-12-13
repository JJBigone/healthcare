-- Healthy By Myself — Supabase Database Schema
-- Run this script in your Supabase project's SQL Editor.

-- 1. Users profile table (linked to auth.users)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  email text unique,
  nickname text,
  gender text,
  age integer,
  weight numeric,
  height numeric,
  health_score integer default 100,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Daily mood & health entries
create table if not exists public.mood_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  date date not null,
  mood integer,
  mood_label text,
  note text,
  score integer,
  created_at timestamptz default now(),
  unique (user_id, date)
);

-- 3. Weekly health check-ins
create table if not exists public.weekly_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  week_key text not null,
  answers jsonb,
  health_score integer,
  health_status text,
  created_at timestamptz default now(),
  unique (user_id, week_key)
);

-- Enable Row Level Security (RLS)
alter table public.users enable row level security;
alter table public.mood_entries enable row level security;
alter table public.weekly_checks enable row level security;

-- Policies for public.users
-- Allow reading users for username/email lookup during login and signup
create policy "Allow public read for login/signup lookup"
  on public.users for select
  using (true);

create policy "Users can insert their own profile"
  on public.users for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.users for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Policies for public.mood_entries
create policy "Users can view their own mood entries"
  on public.mood_entries for select
  using (auth.uid() = user_id);

create policy "Users can insert their own mood entries"
  on public.mood_entries for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own mood entries"
  on public.mood_entries for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own mood entries"
  on public.mood_entries for delete
  using (auth.uid() = user_id);

-- Policies for public.weekly_checks
create policy "Users can view their own weekly checks"
  on public.weekly_checks for select
  using (auth.uid() = user_id);

create policy "Users can insert their own weekly checks"
  on public.weekly_checks for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own weekly checks"
  on public.weekly_checks for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own weekly checks"
  on public.weekly_checks for delete
  using (auth.uid() = user_id);

-- Trigger: automatically create a public.users row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.users (id, email, username)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'username'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
