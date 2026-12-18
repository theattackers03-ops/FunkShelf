grant select, insert, update on table public.user_message_reaction_preferences to authenticated;

create policy "Users insert own reaction preferences"
on public.user_message_reaction_preferences
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users update own reaction preferences"
on public.user_message_reaction_preferences
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
