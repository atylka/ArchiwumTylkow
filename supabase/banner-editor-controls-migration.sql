-- Run once in the Supabase SQL Editor after banner-settings-migration.sql.
alter table public.site_settings
  add column if not exists banner_art_x integer not null default 50 check (banner_art_x between 0 and 100),
  add column if not exists banner_art_y integer not null default 50 check (banner_art_y between 0 and 100),
  add column if not exists banner_art_size integer not null default 100 check (banner_art_size between 70 and 180),
  add column if not exists banner_art_fade integer not null default 48 check (banner_art_fade between 10 and 90);
