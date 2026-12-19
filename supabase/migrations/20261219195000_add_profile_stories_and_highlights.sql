insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('profile-stories','profile-stories',true,31457280,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public=true,file_size_limit=31457280,allowed_mime_types=excluded.allowed_mime_types;

create table if not exists public.profile_stories (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 media_path text not null,
 media_type text not null check(media_type in ('image','video')),
 caption text not null default '' check(char_length(caption)<=180),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '24 hours'),
 constraint profile_stories_expiry check(expires_at=created_at+interval '24 hours')
);
create index if not exists profile_stories_active_idx on public.profile_stories(user_id,expires_at desc);
alter table public.profile_stories enable row level security;
create policy "Active stories are publicly viewable" on public.profile_stories for select to anon,authenticated using(expires_at>now());
create policy "Users create own stories" on public.profile_stories for insert to authenticated with check(user_id=(select auth.uid()) and media_path like (select auth.uid())::text||'/stories/%');
create policy "Users delete own stories" on public.profile_stories for delete to authenticated using(user_id=(select auth.uid()));

create table if not exists public.profile_highlights (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null default 'Highlight' check(char_length(title) between 1 and 30),
 cover_url text,
 sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
create index if not exists profile_highlights_owner_idx on public.profile_highlights(user_id,sort_order,created_at);
alter table public.profile_highlights enable row level security;
create policy "Profile highlights are publicly viewable" on public.profile_highlights for select to anon,authenticated using(true);
create policy "Users manage own highlights" on public.profile_highlights for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

create table if not exists public.profile_highlight_items (
 id uuid primary key default gen_random_uuid(),
 highlight_id uuid not null references public.profile_highlights(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 media_path text not null,
 media_type text not null check(media_type in ('image','video')),
 caption text not null default '' check(char_length(caption)<=180),
 created_at timestamptz not null default now()
);
create index if not exists profile_highlight_items_order_idx on public.profile_highlight_items(highlight_id,created_at);
alter table public.profile_highlight_items enable row level security;
create policy "Highlight items are publicly viewable" on public.profile_highlight_items for select to anon,authenticated using(true);
create policy "Users manage own highlight items" on public.profile_highlight_items for all to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.profile_highlights h where h.id=highlight_id and h.user_id=(select auth.uid()))) with check(user_id=(select auth.uid()) and exists(select 1 from public.profile_highlights h where h.id=highlight_id and h.user_id=(select auth.uid())));

create policy "Public can view profile story media" on storage.objects for select to anon,authenticated using(bucket_id='profile-stories');
create policy "Users upload own profile story media" on storage.objects for insert to authenticated with check(bucket_id='profile-stories' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Users delete own profile story media" on storage.objects for delete to authenticated using(bucket_id='profile-stories' and (storage.foldername(name))[1]=(select auth.uid())::text);
grant select on public.profile_stories,public.profile_highlights,public.profile_highlight_items to anon,authenticated;
grant insert,delete on public.profile_stories to authenticated;
grant select,insert,update,delete on public.profile_highlights,public.profile_highlight_items to authenticated;
