create table if not exists public.user_stickers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null,
  label text not null default 'Sticker',
  source_message_id uuid references public.direct_messages(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint user_stickers_path_owner check (storage_path like user_id::text || '/stickers/%'),
  constraint user_stickers_label_length check (char_length(label) between 1 and 80),
  constraint user_stickers_user_path_unique unique (user_id, storage_path)
);

alter table public.user_stickers enable row level security;
grant select, insert, delete on public.user_stickers to authenticated;

create policy "Users read their own stickers"
on public.user_stickers for select
to authenticated
using (user_id = (select auth.uid()));

create policy "Users add their own stickers"
on public.user_stickers for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and storage_path like (select auth.uid())::text || '/stickers/%'
  and (
    source_message_id is null
    or exists (
      select 1 from public.direct_messages dm
      where dm.id = source_message_id
        and ((dm.sender_id = (select auth.uid())) or (dm.recipient_id = (select auth.uid())))
        and dm.deleted_at is null
    )
  )
);

create policy "Users remove their own stickers"
on public.user_stickers for delete
to authenticated
using (user_id = (select auth.uid()));
