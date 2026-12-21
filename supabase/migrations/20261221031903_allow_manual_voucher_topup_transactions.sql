-- Allow the transaction reason used by the manual voucher top-up approval flow.
-- This keeps the existing ledger reasons unchanged and aligns the constraint with
-- public.review_token_topup(p_request_id, p_approve, p_note).

ALTER TABLE public.token_transactions
  DROP CONSTRAINT IF EXISTS token_transactions_reason_check;

ALTER TABLE public.token_transactions
  ADD CONSTRAINT token_transactions_reason_check
  CHECK (
    reason = ANY (
      ARRAY[
        'daily_login'::text,
        'icon_purchase'::text,
        'cosmetic_purchase'::text,
        'tiktok_follow'::text,
        'owner_grant'::text,
        'admin_grant'::text,
        'weekly_mission'::text,
        'reaction_customization'::text,
        'vip_week_purchase'::text,
        'manual_voucher_topup'::text
      ]
    )
  );
