-- Hard-delete a direct message for both participants. No tombstone is written.
-- Return the attachment path so the sender can remove the object from Storage.
create or replace function public.delete_direct_message_for_everyone(p_message_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sender_id uuid;
  v_attachment_path text;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  select dm.sender_id, dm.attachment_path
    into v_sender_id, v_attachment_path
  from public.direct_messages as dm
  where dm.id = p_message_id
  for update;

  if not found then
    raise exception 'Message not found';
  end if;

  if v_sender_id is distinct from (select auth.uid()) then
    raise exception 'Only the sender can delete this message for everyone';
  end if;

  delete from public.message_reactions
  where message_id = p_message_id;

  delete from public.direct_messages
  where id = p_message_id
    and sender_id = (select auth.uid());

  if not found then
    raise exception 'Message could not be deleted';
  end if;

  return v_attachment_path;
end;
$$;

revoke all on function public.delete_direct_message_for_everyone(uuid) from public, anon;
grant execute on function public.delete_direct_message_for_everyone(uuid) to authenticated;

-- Include the deleted row's sender/recipient fields in Realtime DELETE events,
-- allowing the other participant's open chat to remove the same message.
alter table public.direct_messages replica identity full;
