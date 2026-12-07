-- Tow Rig Planner accounts: run once in your Supabase project (SQL Editor → New query → Run).
-- Each person can read and change only their own row and their own backup folder.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  company text,
  license_key text,          -- the Lemon Squeezy key, so a signed-in user can unlock a new device
  backup_at timestamptz,
  updated_at timestamptz default now()
);
-- There is deliberately no "tier" column: the plan always comes from checking the license key with Lemon Squeezy.

alter table public.profiles enable row level security;

drop policy if exists "own profile: read" on public.profiles;
drop policy if exists "own profile: insert" on public.profiles;
drop policy if exists "own profile: update" on public.profiles;
drop policy if exists "own profile: delete" on public.profiles;
create policy "own profile: read"   on public.profiles for select using (auth.uid() = id);
create policy "own profile: insert" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile: update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "own profile: delete" on public.profiles for delete using (auth.uid() = id);

-- Cloud backups: private bucket, one folder per user (backups/<user id>/towplanner-user.sqlite)
insert into storage.buckets (id, name, public) values ('backups', 'backups', false)
  on conflict (id) do nothing;

drop policy if exists "own backups: read" on storage.objects;
drop policy if exists "own backups: write" on storage.objects;
drop policy if exists "own backups: update" on storage.objects;
drop policy if exists "own backups: delete" on storage.objects;
create policy "own backups: read"   on storage.objects for select using (bucket_id = 'backups' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own backups: write"  on storage.objects for insert with check (bucket_id = 'backups' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own backups: update" on storage.objects for update using (bucket_id = 'backups' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own backups: delete" on storage.objects for delete using (bucket_id = 'backups' and (storage.foldername(name))[1] = auth.uid()::text);
