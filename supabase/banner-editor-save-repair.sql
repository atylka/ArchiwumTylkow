-- Repair/complete the banner editor schema and shared settings row.
-- Safe to run more than once in the Supabase SQL Editor.
alter table public.site_settings
  add column if not exists banner_image_url text not null default '',
  add column if not exists banner_art_x integer not null default 50,
  add column if not exists banner_art_y integer not null default 50,
  add column if not exists banner_art_size integer not null default 100,
  add column if not exists banner_art_fade integer not null default 48,
  add column if not exists updated_by uuid references auth.users(id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

alter table public.site_settings
  drop constraint if exists site_settings_banner_art_x_check,
  drop constraint if exists site_settings_banner_art_y_check,
  drop constraint if exists site_settings_banner_art_size_check,
  drop constraint if exists site_settings_banner_art_fade_check;

alter table public.site_settings
  add constraint site_settings_banner_art_x_check check (banner_art_x between 0 and 100),
  add constraint site_settings_banner_art_y_check check (banner_art_y between 0 and 100),
  add constraint site_settings_banner_art_size_check check (banner_art_size between 70 and 180),
  add constraint site_settings_banner_art_fade_check check (banner_art_fade between 10 and 90);

insert into public.site_settings (id) values ('home')
on conflict (id) do nothing;

-- Ensure the role lookup exists even if the role migration has not yet been applied.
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

alter table public.site_settings enable row level security;
drop policy if exists "Only the site owner can manage shared site settings" on public.site_settings;
drop policy if exists "Site admins can manage shared site settings" on public.site_settings;
create policy "Site admins can manage shared site settings"
on public.site_settings for all to authenticated
using (public.is_site_admin())
with check (public.is_site_admin());


-- Ensure the banner storage bucket exists and accepts the image types used by the editor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('banner-images', 'banner-images', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = true,
    file_size_limit = 10485760,
    allowed_mime_types = excluded.allowed_mime_types;

-- Public visitors can display the banner; only approved admins can upload/manage it.
drop policy if exists "Anyone can view banner images" on storage.objects;
create policy "Anyone can view banner images"
on storage.objects for select to anon, authenticated
using (bucket_id = 'banner-images');

drop policy if exists "Site admins can upload banner images" on storage.objects;
create policy "Site admins can upload banner images"
on storage.objects for insert to authenticated
with check (bucket_id = 'banner-images' and public.is_site_admin());

drop policy if exists "Site admins can update banner images" on storage.objects;
create policy "Site admins can update banner images"
on storage.objects for update to authenticated
using (bucket_id = 'banner-images' and public.is_site_admin())
with check (bucket_id = 'banner-images' and public.is_site_admin());

drop policy if exists "Site admins can delete banner images" on storage.objects;
create policy "Site admins can delete banner images"
on storage.objects for delete to authenticated
using (bucket_id = 'banner-images' and public.is_site_admin());
