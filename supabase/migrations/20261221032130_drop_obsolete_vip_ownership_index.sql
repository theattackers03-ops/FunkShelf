-- The composite ownership foreign key was removed to support temporary VIP cosmetics.
-- This index only existed to support that obsolete foreign key and can be dropped.
drop index if exists public.user_cosmetic_preferences_user_id_cosmetic_id_fk_idx;
