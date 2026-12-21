-- Explicit server-side approval is required before a package can be listed
-- for downloads or served by the Box gateway.
alter table public.mods
  add column if not exists redistribution_approved boolean not null default false;

-- This is the only currently active package with an explicit creator permission
-- recorded in the catalogue. All other packages remain blocked until reviewed.
update public.mods
set redistribution_approved = true
where id = 'c6da49de-0535-4b49-927e-43a95b00d6f8'
  and redistribution_license ilike '%creator permission to redistribute with credit%';

create or replace function public.record_mod_download(p_mod_id uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_download_count bigint;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  update public.mods
     set download_count = download_count + 1,
         updated_at = now()
   where id = p_mod_id
     and status = 'approved'
     and is_archived = false
     and redistribution_approved = true
     and (storage_path is not null or box_file_id is not null)
  returning download_count into v_download_count;

  if v_download_count is null then
    raise exception 'This mod package is not currently approved for redistribution';
  end if;

  insert into public.download_history(user_id, mod_id, clicked_at)
  values (v_user_id, p_mod_id, now())
  on conflict (user_id, mod_id)
  do update set clicked_at = excluded.clicked_at;

  return v_download_count;
end
$function$;
