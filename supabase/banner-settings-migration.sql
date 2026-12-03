-- Complete, repeatable setup for the shared banner editor.
-- Run this entire file in Supabase SQL Editor. Safe to run more than once.

create table if not exists public.site_settings (
  id text primary key check (id = 'home'),
  banner_title text not null default 'Archiwum Tylków',
  banner_subtitle text not null default 'A living archive of names, places, photographs, and family records.',
  banner_fade text not null default 'black' check (banner_fade in ('black','white','none')),
  banner_image_url text not null default '',
  banner_art_x integer not null default 50,
  banner_art_y integer not null default 50,
  banner_art_size integer not null default 100,
  banner_art_fade integer not null default 48,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings
  add column if not exists banner_image_url text not null default '',
  add column if not exists banner_art_x integer not null default 50,
  add column if not exists banner_art_y integer not null default 50,
  add column if not exists banner_art_size integer not null default 100,
  add column if not exists banner_art_fade integer not null default 48,
  add column if not exists updated_by uuid references auth.users(id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

alter table public.site_settings enable row level security;

drop policy if exists "Anyone can view shared site settings" on public.site_settings;
create policy "Anyone can view shared site settings"
on public.site_settings for select to anon, authenticated using (true);

-- Only the designated site owner can edit shared website settings.
create table if not exists public.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_by uuid not null references auth.users(id),
  granted_at timestamptz not null default now()
);
alter table public.site_admins enable row level security;

create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid
    or exists (select 1 from public.site_admins a where a.user_id = auth.uid());
$$;
revoke all on function public.is_site_admin() from public;
grant execute on function public.is_site_admin() to authenticated;

drop policy if exists "Site admins can manage shared site settings" on public.site_settings;
drop policy if exists "Only the site owner can manage shared site settings" on public.site_settings;
create policy "Only the site owner can manage shared site settings"
on public.site_settings for all to authenticated
using (auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid)
with check (auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid);

-- Public read is needed for the banner to display to visitors.
-- Uploads, replacements, and deletes remain owner-only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('banner-images', 'banner-images', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = true,
    file_size_limit = 10485760,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can view banner images" on storage.objects;
create policy "Anyone can view banner images"
on storage.objects for select to anon, authenticated
using (bucket_id = 'banner-images');

drop policy if exists "Site admins can upload banner images" on storage.objects;
drop policy if exists "Site admins can update banner images" on storage.objects;
drop policy if exists "Site admins can delete banner images" on storage.objects;
drop policy if exists "Only the site owner can upload banner images" on storage.objects;
drop policy if exists "Only the site owner can update banner images" on storage.objects;
drop policy if exists "Only the site owner can delete banner images" on storage.objects;
create policy "Only the site owner can upload banner images"
on storage.objects for insert to authenticated
with check (bucket_id = 'banner-images' and auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid);
create policy "Only the site owner can update banner images"
on storage.objects for update to authenticated
using (bucket_id = 'banner-images' and auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid)
with check (bucket_id = 'banner-images' and auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid);
create policy "Only the site owner can delete banner images"
on storage.objects for delete to authenticated
using (bucket_id = 'banner-images' and auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid);

insert into public.site_settings (id) values ('home')
on conflict (id) do nothing;
