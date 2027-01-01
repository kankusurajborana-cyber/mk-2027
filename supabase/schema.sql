-- ============================================================================
-- MK 2027 — MY LIFE OS : SUPABASE SCHEMA & ROW LEVEL SECURITY (RLS)
-- Run this script in your Supabase Project -> SQL Editor
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. User Profile & Dashboard Layout Preferences
create table if not exists public.life_os_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'MK',
  tagline text not null default 'BUILD YOURSELF. TRACK YOUR JOURNEY. LIVE YOUR DREAMS.',
  theme text not null default 'dark',
  accent text not null default 'sky',
  currency text not null default 'INR',
  widget_order jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Unified Synced State Document (per-user encrypted-at-rest snapshot for fast multi-device delta sync)
create table if not exists public.life_os_vault (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null,
  version bigint not null default 1,
  device_id text,
  updated_at timestamptz not null default now()
);

-- 3. Normalized Domain Tables (for granular querying & cross-device conflict safety)
create table if not exists public.life_os_records (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  module text not null,
  data jsonb not null,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, module, id)
);

create index if not exists idx_life_os_records_user_module
  on public.life_os_records(user_id, module, updated_at desc);

-- Enable Row Level Security (RLS)
alter table public.life_os_profiles enable row level security;
alter table public.life_os_vault enable row level security;
alter table public.life_os_records enable row level security;

-- Strict Owner-Only Policies
create policy "Profiles: owner full access"
  on public.life_os_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Vault: owner full access"
  on public.life_os_vault for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Records: owner full access"
  on public.life_os_records for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Automatic updated_at trigger
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists on_profiles_updated on public.life_os_profiles;
create trigger on_profiles_updated
  before update on public.life_os_profiles
  for each row execute procedure public.handle_updated_at();

drop trigger if exists on_vault_updated on public.life_os_vault;
create trigger on_vault_updated
  before update on public.life_os_vault
  for each row execute procedure public.handle_updated_at();

drop trigger if exists on_records_updated on public.life_os_records;
create trigger on_records_updated
  before update on public.life_os_records
  for each row execute procedure public.handle_updated_at();

-- ============================================================================
-- Private Media Storage Bucket (Photos, Audio Practice, Video Practice)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('life-os-media', 'life-os-media', false)
on conflict (id) do nothing;

create policy "Media: owner select"
  on storage.objects for select
  using (
    bucket_id = 'life-os-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Media: owner insert"
  on storage.objects for insert
  with check (
    bucket_id = 'life-os-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Media: owner update"
  on storage.objects for update
  using (
    bucket_id = 'life-os-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Media: owner delete"
  on storage.objects for delete
  using (
    bucket_id = 'life-os-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
