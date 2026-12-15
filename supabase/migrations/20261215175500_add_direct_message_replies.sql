-- Add reply references to direct messages.
-- The UI only renders quoted context from messages already loaded in the same conversation.
alter table public.direct_messages
  add column if not exists reply_to_id uuid null
  references public.direct_messages(id) on delete set null;

create index if not exists direct_messages_reply_to_id_idx
  on public.direct_messages(reply_to_id)
  where reply_to_id is not null;
