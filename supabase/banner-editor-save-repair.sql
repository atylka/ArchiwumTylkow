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

alter table public.site_settings enable row level security;
drop policy if exists "Only the site owner can manage shared site settings" on public.site_settings;
drop policy if exists "Site admins can manage shared site settings" on public.site_settings;
create policy "Site admins can manage shared site settings"
on public.site_settings for all to authenticated
using (public.is_site_admin())
with check (public.is_site_admin());
