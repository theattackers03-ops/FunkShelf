-- Users may clear their own equipped cosmetic slot when a temporary entitlement expires.
drop policy if exists "Users delete own cosmetic preferences" on public.user_cosmetic_preferences;
create policy "Users delete own cosmetic preferences"
on public.user_cosmetic_preferences
for delete
to authenticated
using ((select auth.uid()) = user_id);
