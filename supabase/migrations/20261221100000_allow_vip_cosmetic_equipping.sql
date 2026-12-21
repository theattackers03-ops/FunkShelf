-- Let an active VIP account temporarily equip active, non-exclusive catalog items.
-- Permanent purchases remain the only way to keep an item after VIP expires.
drop policy if exists "Users insert own cosmetic preferences" on public.user_cosmetic_preferences;
create policy "Users insert own cosmetic preferences"
on public.user_cosmetic_preferences
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.cosmetic_catalog c
    where c.id = user_cosmetic_preferences.cosmetic_id
      and c.slot = user_cosmetic_preferences.slot
      and c.active = true
      and (c.exclusive_owner_user_id is null or c.exclusive_owner_user_id = (select auth.uid()))
      and (
        exists (
          select 1
          from public.user_owned_cosmetics o
          where o.user_id = (select auth.uid())
            and o.cosmetic_id = c.id
        )
        or exists (
          select 1
          from public.user_vip_subscriptions v
          where v.user_id = (select auth.uid())
            and v.expires_at > now()
        )
      )
  )
);

drop policy if exists "Users update own cosmetic preferences" on public.user_cosmetic_preferences;
create policy "Users update own cosmetic preferences"
on public.user_cosmetic_preferences
for update
to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.cosmetic_catalog c
    where c.id = user_cosmetic_preferences.cosmetic_id
      and c.slot = user_cosmetic_preferences.slot
      and c.active = true
      and (c.exclusive_owner_user_id is null or c.exclusive_owner_user_id = (select auth.uid()))
      and (
        exists (
          select 1
          from public.user_owned_cosmetics o
          where o.user_id = (select auth.uid())
            and o.cosmetic_id = c.id
        )
        or exists (
          select 1
          from public.user_vip_subscriptions v
          where v.user_id = (select auth.uid())
            and v.expires_at > now()
        )
      )
  )
);
