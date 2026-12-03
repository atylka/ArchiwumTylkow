-- Site roles and member record submissions.
-- Run once in the Supabase SQL Editor after the existing archive/banner migrations.
-- The site owner is fixed by UUID; only that account can grant or revoke admins.

create table if not exists public.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_by uuid not null references auth.users(id),
  granted_at timestamptz not null default now()
);
alter table public.site_admins enable row level security;

drop policy if exists "Owner can view site admins" on public.site_admins;
create policy "Owner can view site admins"
on public.site_admins for select to authenticated
using (auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid);
revoke all on public.site_admins from anon, authenticated;
grant select on public.site_admins to authenticated;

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

create or replace function public.grant_site_admin(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is distinct from '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid then
    raise exception 'Only the site owner can grant administrator access.';
  end if;
  if target_user_id is null or target_user_id = auth.uid() then
    raise exception 'Choose another registered account.';
  end if;
  if not exists (select 1 from auth.users u where u.id = target_user_id) then
    raise exception 'That account could not be found.';
  end if;
  insert into public.site_admins(user_id, granted_by)
  values(target_user_id, auth.uid())
  on conflict(user_id) do nothing;
end;
$$;
revoke all on function public.grant_site_admin(uuid) from public;
grant execute on function public.grant_site_admin(uuid) to authenticated;

create or replace function public.revoke_site_admin(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is distinct from '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid then
    raise exception 'Only the site owner can revoke administrator access.';
  end if;
  if target_user_id is null or target_user_id = auth.uid() then
    raise exception 'The site owner role cannot be removed.';
  end if;
  delete from public.site_admins where user_id = target_user_id;
end;
$$;
revoke all on function public.revoke_site_admin(uuid) from public;
grant execute on function public.revoke_site_admin(uuid) to authenticated;

-- Signed-in members may submit new records under their own account.
drop policy if exists "Only the site owner can add archive records" on public.archive_records;
drop policy if exists "Signed-in members can add archive records" on public.archive_records;
create policy "Signed-in members can add archive records"
on public.archive_records for insert to authenticated
with check (auth.uid() is not null and owner_id = auth.uid());

-- Editing and deleting existing records is reserved for the site owner and approved admins.
drop policy if exists "Only the site owner can update archive records" on public.archive_records;
drop policy if exists "Only the site owner can delete archive records" on public.archive_records;
drop policy if exists "Site admins can update archive records" on public.archive_records;
drop policy if exists "Site admins can delete archive records" on public.archive_records;
create policy "Site admins can update archive records"
on public.archive_records for update to authenticated
using (public.is_site_admin())
with check (public.is_site_admin());
create policy "Site admins can delete archive records"
on public.archive_records for delete to authenticated
using (public.is_site_admin());

-- Members may upload their own record scans; only site admins can replace or delete files.
drop policy if exists "Owner can upload family archive files" on storage.objects;
drop policy if exists "Owner can delete family archive files" on storage.objects;
drop policy if exists "Owner can list family archive files" on storage.objects;
drop policy if exists "Members can upload their own family archive files" on storage.objects;
drop policy if exists "Site admins can update family archive files" on storage.objects;
drop policy if exists "Site admins can delete family archive files" on storage.objects;
create policy "Members can upload their own family archive files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'family-archive'
  and (storage.foldername(name))[1] = auth.uid()::text
);
create policy "Site admins can update family archive files"
on storage.objects for update to authenticated
using (bucket_id = 'family-archive' and public.is_site_admin())
with check (bucket_id = 'family-archive' and public.is_site_admin());
create policy "Site admins can delete family archive files"
on storage.objects for delete to authenticated
using (bucket_id = 'family-archive' and public.is_site_admin());

-- Website presentation and banner controls remain owner-only.
-- Site administrators receive record-management permissions above, not design permissions.
drop policy if exists "Site admins can manage shared site settings" on public.site_settings;
drop policy if exists "Only the site owner can manage shared site settings" on public.site_settings;
create policy "Only the site owner can manage shared site settings"
on public.site_settings for all to authenticated
using (auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid)
with check (auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid);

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
