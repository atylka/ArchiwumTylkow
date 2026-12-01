-- Run once in the Supabase SQL Editor.
create table if not exists public.user_profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text not null default '',
 display_name text not null default '',
 bio text not null default '',
 avatar_data text not null default '',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.user_profiles enable row level security;
drop policy if exists "Signed-in members can view profiles" on public.user_profiles;
drop policy if exists "Public can view profiles" on public.user_profiles;
create policy "Public can view profiles" on public.user_profiles for select to anon, authenticated using (true);
drop policy if exists "Members can insert their own profile" on public.user_profiles;
create policy "Members can insert their own profile" on public.user_profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Members can update their own profile" on public.user_profiles;
create policy "Members can update their own profile" on public.user_profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create or replace function public.sync_user_profile_from_auth()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into public.user_profiles(id,username,display_name,bio,avatar_data,created_at,updated_at)
 values(new.id,coalesce(new.raw_user_meta_data->>'username',''),coalesce(new.raw_user_meta_data->>'display_name',''),coalesce(new.raw_user_meta_data->>'bio',''),coalesce(new.raw_user_meta_data->>'avatar_data',''),coalesce(new.created_at,now()),now())
 on conflict(id) do update set username=excluded.username,display_name=excluded.display_name,bio=excluded.bio,avatar_data=excluded.avatar_data,updated_at=now();
 return new;
end; $$;
drop trigger if exists sync_user_profile_after_auth_change on auth.users;
create trigger sync_user_profile_after_auth_change after insert or update of raw_user_meta_data on auth.users for each row execute function public.sync_user_profile_from_auth();
insert into public.user_profiles(id,username,display_name,bio,avatar_data,created_at,updated_at)
select id,coalesce(raw_user_meta_data->>'username',''),coalesce(raw_user_meta_data->>'display_name',''),coalesce(raw_user_meta_data->>'bio',''),coalesce(raw_user_meta_data->>'avatar_data',''),coalesce(created_at,now()),now() from auth.users
on conflict(id) do update set username=excluded.username,display_name=excluded.display_name,bio=excluded.bio,avatar_data=excluded.avatar_data,updated_at=now();
grant select on public.user_profiles to anon, authenticated;
grant insert,update on public.user_profiles to authenticated;
