alter table public.direct_messages
  add column if not exists view_limit smallint not null default 0,
  add column if not exists view_count integer not null default 0;

update public.direct_messages
set view_limit = case when view_once then 1 else 0 end
where view_limit = 0 and view_once = true;

alter table public.direct_messages
  drop constraint if exists direct_messages_view_limit_check,
  add constraint direct_messages_view_limit_check check (view_limit in (0, 1, 2)),
  drop constraint if exists direct_messages_view_count_check,
  add constraint direct_messages_view_count_check check (view_count >= 0);

create or replace function public.consume_direct_message_photo_view(p_message_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  update public.direct_messages
  set view_count = view_count + 1,
      viewed_at = case when view_count = 0 then now() else viewed_at end
  where id = p_message_id
    and recipient_id = (select auth.uid())
    and sender_id <> (select auth.uid())
    and attachment_type = 'image'
    and attachment_path is not null
    and deleted_at is null
    and (view_limit = 0 or view_count < view_limit)
  returning attachment_path into v_path;

  if v_path is null then
    raise exception 'Photo is unavailable or its view limit has been reached';
  end if;

  return v_path;
end;
$$;

revoke all on function public.consume_direct_message_photo_view(uuid) from public, anon;
grant execute on function public.consume_direct_message_photo_view(uuid) to authenticated;

drop policy if exists "Chat media read by conversation members" on storage.objects;
create policy "Chat media read by conversation members"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'chat-attachments'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or exists (
      select 1
      from public.direct_messages dm
      where dm.attachment_path = objects.name
        and dm.recipient_id = (select auth.uid())
        and dm.deleted_at is null
        and (dm.view_limit = 0 or dm.view_count < dm.view_limit)
    )
  )
);
