-- Keep block checks usable inside RLS without exposing a public block-lookup RPC.
create or replace function private.is_blocked_for_message(p_sender uuid, p_recipient uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) = p_sender
     and exists (
       select 1
       from public.user_blocks b
       where (b.user_id = p_sender and b.blocked_user_id = p_recipient)
          or (b.user_id = p_recipient and b.blocked_user_id = p_sender)
     );
$function$;
revoke all on function private.is_blocked_for_message(uuid,uuid) from public, anon;
grant execute on function private.is_blocked_for_message(uuid,uuid) to authenticated;

drop policy if exists "Friends can send direct messages" on public.direct_messages;
create policy "Friends can send direct messages"
on public.direct_messages for insert to authenticated
with check (
  auth.uid() = sender_id
  and sender_id <> recipient_id
  and not private.is_blocked_for_message(sender_id, recipient_id)
  and exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and (
        (f.requester_id = direct_messages.sender_id and f.addressee_id = direct_messages.recipient_id)
        or
        (f.requester_id = direct_messages.recipient_id and f.addressee_id = direct_messages.sender_id)
      )
  )
);

-- Private, short-lived direct-call invitations. The LiveKit room name remains
-- derived server-side from the two authenticated user IDs.
create table if not exists public.call_invitations (
  id uuid primary key default gen_random_uuid(),
  caller_id uuid not null references auth.users(id) on delete cascade,
  callee_id uuid not null references auth.users(id) on delete cascade,
  call_type text not null check (call_type in ('audio','video')),
  status text not null default 'ringing' check (status in ('ringing','accepted','rejected','cancelled','ended','missed')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '60 seconds'),
  check (caller_id <> callee_id)
);
create index if not exists call_invitations_callee_status_idx
  on public.call_invitations(callee_id,status,created_at desc);
create index if not exists call_invitations_caller_status_idx
  on public.call_invitations(caller_id,status,created_at desc);
alter table public.call_invitations enable row level security;

drop policy if exists "Users can view their own call invitations" on public.call_invitations;
create policy "Users can view their own call invitations"
on public.call_invitations for select to authenticated
using (auth.uid() = caller_id or auth.uid() = callee_id);

drop policy if exists "Friends can create call invitations" on public.call_invitations;
create policy "Friends can create call invitations"
on public.call_invitations for insert to authenticated
with check (
  auth.uid() = caller_id
  and not private.is_blocked_for_message(caller_id,callee_id)
  and exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and (
        (f.requester_id = caller_id and f.addressee_id = callee_id)
        or (f.requester_id = callee_id and f.addressee_id = caller_id)
      )
  )
);

drop policy if exists "Participants can update call invitations" on public.call_invitations;
create policy "Participants can update call invitations"
on public.call_invitations for update to authenticated
using (auth.uid() = caller_id or auth.uid() = callee_id)
with check (
  (auth.uid() = caller_id and status in ('cancelled','ended'))
  or
  (auth.uid() = callee_id and status in ('accepted','rejected','ended','missed'))
);

revoke all on public.call_invitations from anon;
grant select, insert, update on public.call_invitations to authenticated;

do $publication$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'call_invitations'
  ) then
    alter publication supabase_realtime add table public.call_invitations;
  end if;
end
$publication$;
