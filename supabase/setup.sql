-- Daddy's Music Library
-- Run this entire script in Supabase Dashboard > SQL Editor.
-- Before running: create your administrator in Authentication > Users.
-- Replace YOUR_ADMIN_AUTH_USER_UUID below with that user's UUID.

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  artist text,
  file_path text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.library_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.tracks enable row level security;
alter table public.library_admins enable row level security;

-- Anyone with the app link can view the song catalogue. Audio files remain in
-- a private bucket and are served through short-lived signed URLs.
create policy "Anyone can view tracks"
  on public.tracks for select
  to anon, authenticated
  using (true);

create policy "Admins can add tracks"
  on public.tracks for insert
  to authenticated
  with check (
    exists (select 1 from public.library_admins where user_id = (select auth.uid()))
  );

create policy "Admins can update tracks"
  on public.tracks for update
  to authenticated
  using (
    exists (select 1 from public.library_admins where user_id = (select auth.uid()))
  )
  with check (
    exists (select 1 from public.library_admins where user_id = (select auth.uid()))
  );

create policy "Admins can delete tracks"
  on public.tracks for delete
  to authenticated
  using (
    exists (select 1 from public.library_admins where user_id = (select auth.uid()))
  );

-- An administrator can read only their own membership row. This is needed
-- for the admin checks in the track and storage policies below.
create policy "Admins can view own admin record"
  on public.library_admins for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Admin membership is managed only from the SQL editor, not from the client.

-- Private bucket for MP3 files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('music', 'music', false, 52428800, array['audio/mpeg'])
on conflict (id) do update
set public = false, file_size_limit = 52428800, allowed_mime_types = array['audio/mpeg'];

create policy "Visitors can read music objects"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'music');

create policy "Admins can upload music objects"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'music'
    and exists (select 1 from public.library_admins where user_id = (select auth.uid()))
  );

create policy "Admins can delete music objects"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'music'
    and exists (select 1 from public.library_admins where user_id = (select auth.uid()))
  );

-- Add the administrator after creating their Auth user:
-- insert into public.library_admins (user_id)
-- values ('YOUR_ADMIN_AUTH_USER_UUID');
