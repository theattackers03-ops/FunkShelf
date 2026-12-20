revoke all on table public.community_notes from anon;
revoke all on table public.community_notes from authenticated;
grant select on table public.community_notes to anon, authenticated;
grant insert, delete on table public.community_notes to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'community_notes'
  ) then
    alter publication supabase_realtime add table public.community_notes;
  end if;
end
$$;