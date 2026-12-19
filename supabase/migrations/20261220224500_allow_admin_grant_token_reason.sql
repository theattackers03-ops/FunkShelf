-- Allow administrator-issued wallet credits to be recorded in token_transactions.
alter table public.token_transactions
  drop constraint if exists token_transactions_reason_check;

alter table public.token_transactions
  add constraint token_transactions_reason_check
  check (reason = any (array[
    'daily_login'::text,
    'icon_purchase'::text,
    'cosmetic_purchase'::text,
    'tiktok_follow'::text,
    'owner_grant'::text,
    'admin_grant'::text,
    'weekly_mission'::text,
    'reaction_customization'::text,
    'vip_week_purchase'::text
  ]));
