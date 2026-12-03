-- Restrict all website presentation editing to the site owner only.
-- Run this once in the Supabase SQL Editor.
-- Normal member actions, including adding genealogy records, are unchanged.

do $$
begin
  if to_regclass('public.site_settings') is not null then
    alter table public.site_settings enable row level security;
    drop policy if exists "Site admins can manage shared site settings" on public.site_settings;
    drop policy if exists "Only the site owner can manage shared site settings" on public.site_settings;
    create policy "Only the site owner can manage shared site settings"
      on public.site_settings for all to authenticated
      using (auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid)
      with check (auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid);
  end if;

  if to_regclass('public.site_content_items') is not null then
    alter table public.site_content_items enable row level security;
    drop policy if exists "Admins manage published site content" on public.site_content_items;
    drop policy if exists "Only the site owner can manage published site content" on public.site_content_items;
    create policy "Only the site owner can manage published site content"
      on public.site_content_items for all to authenticated
      using (auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid)
      with check (auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid);
  end if;
end $$;

-- Banner images remain publicly readable, but only the owner can upload,
-- replace, or delete them.
drop policy if exists "Site admins can upload banner images" on storage.objects;
drop policy if exists "Site admins can update banner images" on storage.objects;
drop policy if exists "Site admins can delete banner images" on storage.objects;
drop policy if exists "Only the site owner can upload banner images" on storage.objects;
drop policy if exists "Only the site owner can update banner images" on storage.objects;
drop policy if exists "Only the site owner can delete banner images" on storage.objects;

create policy "Only the site owner can upload banner images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'banner-images'
    and auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid
  );

create policy "Only the site owner can update banner images"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'banner-images'
    and auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid
  )
  with check (
    bucket_id = 'banner-images'
    and auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid
  );

create policy "Only the site owner can delete banner images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'banner-images'
    and auth.uid() = '7a8cd586-c68f-4078-b61d-a87f3842b07e'::uuid
  );
