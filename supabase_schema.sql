-- DoThis Database Schema
-- Run this in your Supabase SQL Editor (Dashboard > SQL Editor > New Query)

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Users profile table (extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  display_name text,
  avatar_url text,
  plan text default 'free' check (plan in ('free', 'basic', 'growth')),
  actions_used integer default 0,
  max_actions integer default 10,
  referral_code text unique,
  referred_by uuid references public.profiles(id),
  onboarding_complete boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Actions table (core: every screenshot/share becomes an action)
create table if not exists public.actions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  image_url text,
  text_input text,
  intent text not null,
  confidence text not null check (confidence in ('high', 'medium', 'low')),
  confidence_score real not null,
  recommended_action text not null,
  alternative_actions jsonb,
  extracted_entities jsonb not null default '[]',
  summary text not null,
  title text not null,
  collection_type text,
  status text default 'pending' check (status in ('pending', 'confirmed', 'completed', 'dismissed')),
  created_at timestamptz default now(),
  completed_at timestamptz
);

-- Collections table
create table if not exists public.collections (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  icon text not null,
  color text not null,
  type text not null,
  is_custom boolean default false,
  created_at timestamptz default now()
);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.actions enable row level security;
alter table public.collections enable row level security;

-- Profiles: users can only read/update their own profile
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Actions: users can only CRUD their own actions
drop policy if exists "Users can view own actions" on public.actions;
create policy "Users can view own actions"
  on public.actions for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own actions" on public.actions;
create policy "Users can insert own actions"
  on public.actions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own actions" on public.actions;
create policy "Users can update own actions"
  on public.actions for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own actions" on public.actions;
create policy "Users can delete own actions"
  on public.actions for delete
  using (auth.uid() = user_id);

-- Collections: users can only CRUD their own collections
drop policy if exists "Users can view own collections" on public.collections;
create policy "Users can view own collections"
  on public.collections for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own collections" on public.collections;
create policy "Users can insert own collections"
  on public.collections for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own collections" on public.collections;
create policy "Users can update own collections"
  on public.collections for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own collections" on public.collections;
create policy "Users can delete own collections"
  on public.collections for delete
  using (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name, referral_code)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    substr(md5(random()::text), 1, 8)
  );

  -- Create default collections for new user
  insert into public.collections (user_id, name, icon, color, type) values
    (new.id, 'Travel', 'airplane', '#74B9FF', 'travel'),
    (new.id, 'Shopping', 'cart', '#FD79A8', 'shopping'),
    (new.id, 'Places', 'location', '#00B894', 'places'),
    (new.id, 'Bills', 'receipt', '#FDCB6E', 'bills'),
    (new.id, 'Work', 'briefcase', '#6C5CE7', 'work'),
    (new.id, 'Study', 'school', '#A29BFE', 'study'),
    (new.id, 'Personal', 'person', '#00CEC9', 'personal'),
    (new.id, 'Recipes', 'restaurant', '#E17055', 'recipes');

  return new;
end;
$$ language plpgsql security definer;

-- Trigger to auto-create profile
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Atomically increment a user's action usage counter
-- (called by the app on every confirmed action)
create or replace function public.increment_actions_used(user_id_input uuid)
returns void as $$
begin
  update public.profiles
  set actions_used = actions_used + 1
  where id = user_id_input;
end;
$$ language plpgsql security definer;

-- Create storage bucket for screenshots
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'screenshots',
  'screenshots',
  false,
  5242880,  -- 5MB limit
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- Storage policies: users can upload/read their own screenshots
drop policy if exists "Users can upload screenshots" on storage.objects;
create policy "Users can upload screenshots"
  on storage.objects for insert
  with check (
    bucket_id = 'screenshots'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users can view own screenshots" on storage.objects;
create policy "Users can view own screenshots"
  on storage.objects for select
  using (
    bucket_id = 'screenshots'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users can delete own screenshots" on storage.objects;
create policy "Users can delete own screenshots"
  on storage.objects for delete
  using (
    bucket_id = 'screenshots'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- Index for faster action queries
create index if not exists idx_actions_user_id on public.actions(user_id);
create index if not exists idx_actions_status on public.actions(user_id, status);
create index if not exists idx_actions_created on public.actions(user_id, created_at desc);
create index if not exists idx_collections_user_id on public.collections(user_id);
