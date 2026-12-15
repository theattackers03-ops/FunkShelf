create or replace function private.prevent_direct_message_view_counter_tampering()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user not in ('postgres', 'supabase_admin')
     and (
       new.view_limit is distinct from old.view_limit
       or new.view_count is distinct from old.view_count
     ) then
    raise exception 'Photo view settings cannot be changed after sending';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_direct_message_view_counters on public.direct_messages;
create trigger protect_direct_message_view_counters
before update on public.direct_messages
for each row
execute function private.prevent_direct_message_view_counter_tampering();
