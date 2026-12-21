-- VIP grants temporary access to catalog cosmetics without creating a permanent
-- user_owned_cosmetics row. The ownership/entitlement policy on INSERT/UPDATE
-- is the authorization boundary, so this permanent-ownership-only FK must go.
-- Keep the cosmetic catalog FK, slot check, user FK and RLS policies.
alter table public.user_cosmetic_preferences
  drop constraint if exists user_cosmetic_preferences_user_id_cosmetic_id_fkey;
