create table if not exists public.user_chat_settings(user_id uuid primary key references auth.users(id) on delete cascade,chat_font text not null default 'system',updated_at timestamptz not null default now());
alter table public.user_chat_settings enable row level security;
drop policy if exists "Users read own chat settings" on public.user_chat_settings;
drop policy if exists "Users insert own chat settings" on public.user_chat_settings;
drop policy if exists "Users update own chat settings" on public.user_chat_settings;
create policy "Users read own chat settings" on public.user_chat_settings for select to authenticated using ((select auth.uid())=user_id);
create policy "Users insert own chat settings" on public.user_chat_settings for insert to authenticated with check ((select auth.uid())=user_id);
create policy "Users update own chat settings" on public.user_chat_settings for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
grant select,insert,update on public.user_chat_settings to authenticated;