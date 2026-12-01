-- Public visitors can read the About page; only the site owner can write it.
create table if not exists public.site_about_content (
  id text primary key check (id = 'main'),
  content text not null default '',
  updated_by uuid,
  updated_at timestamptz not null default now()
);

alter table public.site_about_content enable row level security;

drop policy if exists "Only site owner can read About content" on public.site_about_content;
drop policy if exists "Public can read About content" on public.site_about_content;
create policy "Public can read About content"
on public.site_about_content
for select
to anon, authenticated
using (true);

drop policy if exists "Only site owner can insert About content" on public.site_about_content;
create policy "Only site owner can insert About content"
on public.site_about_content
for insert
to authenticated
with check (
  auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid
  and updated_by = auth.uid()
);

drop policy if exists "Only site owner can update About content" on public.site_about_content;
create policy "Only site owner can update About content"
on public.site_about_content
for update
to authenticated
using (auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid)
with check (
  auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid
  and updated_by = auth.uid()
);

grant select on public.site_about_content to anon, authenticated;
grant insert, update on public.site_about_content to authenticated;
