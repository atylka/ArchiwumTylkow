-- Visual page-content editor for Archiwum Tylków.
-- Run this migration in Supabase SQL Editor after the existing banner-settings migration.
create table if not exists public.site_content_items (
 page_key text not null, element_key text not null, content_text text not null default '',
 updated_by uuid references auth.users(id) on delete set null, updated_at timestamptz not null default now(),
 primary key(page_key,element_key)
);
alter table public.site_content_items enable row level security;
drop policy if exists "Public can read published site content" on public.site_content_items;
create policy "Public can read published site content" on public.site_content_items for select to anon,authenticated using(true);
drop policy if exists "Admins manage published site content" on public.site_content_items;
drop policy if exists "Only the site owner can manage published site content" on public.site_content_items;
create policy "Only the site owner can manage published site content"
on public.site_content_items for all to authenticated
using (auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid)
with check (auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid);
grant select on public.site_content_items to anon,authenticated;
grant insert,update,delete on public.site_content_items to authenticated;
