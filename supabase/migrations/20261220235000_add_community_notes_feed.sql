create table if not exists public.community_notes (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 body text not null check (char_length(trim(body)) between 1 and 180),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now() + interval '24 hours')
);
create index if not exists community_notes_created_idx on public.community_notes (created_at desc);
alter table public.community_notes enable row level security;
drop policy if exists "Anyone can read active community notes" on public.community_notes;
create policy "Anyone can read active community notes" on public.community_notes for select to anon, authenticated using (expires_at > now());
drop policy if exists "Users can create own community notes" on public.community_notes;
create policy "Users can create own community notes" on public.community_notes for insert to authenticated with check (auth.uid() = user_id and expires_at > now());
drop policy if exists "Users can delete own community notes" on public.community_notes;
create policy "Users can delete own community notes" on public.community_notes for delete to authenticated using (auth.uid() = user_id);
grant select on public.community_notes to anon, authenticated;
grant insert, delete on public.community_notes to authenticated;
