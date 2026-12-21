-- Reconcile historical wallet/ledger drift without changing any user's balance.
-- Each adjustment is recorded once as an explicit legacy reconciliation entry.
-- Wallet balances remain the source of truth and are never updated by this migration.

ALTER TABLE public.token_transactions
  DROP CONSTRAINT IF EXISTS token_transactions_reason_check;

ALTER TABLE public.token_transactions
  ADD CONSTRAINT token_transactions_reason_check
  CHECK (
    reason = ANY (ARRAY[
      'daily_login'::text,
      'icon_purchase'::text,
      'cosmetic_purchase'::text,
      'tiktok_follow'::text,
      'owner_grant'::text,
      'admin_grant'::text,
      'weekly_mission'::text,
      'reaction_customization'::text,
      'vip_week_purchase'::text,
      'manual_voucher_topup'::text,
      'chat_font_purchase'::text,
      'profile_banner_upload_purchase'::text,
      'legacy_reconciliation'::text
    ])
  );

DO $reconcile$
DECLARE
  v_wallet record;
  v_ledger bigint;
  v_delta bigint;
BEGIN
  FOR v_wallet IN
    SELECT user_id, balance
    FROM public.token_wallets
    ORDER BY user_id
    FOR UPDATE
  LOOP
    SELECT COALESCE(SUM(amount), 0)
      INTO v_ledger
      FROM public.token_transactions
     WHERE user_id = v_wallet.user_id;

    v_delta := v_wallet.balance - v_ledger;

    IF v_delta <> 0 THEN
      INSERT INTO public.token_transactions(
        user_id, amount, reason, idempotency_key, description
      )
      VALUES(
        v_wallet.user_id,
        v_delta::integer,
        'legacy_reconciliation',
        'legacy-wallet-reconciliation:' || v_wallet.user_id::text,
        'One-time legacy wallet/ledger reconciliation. Existing wallet balance preserved; no tokens were added or removed.'
      )
      ON CONFLICT (idempotency_key) DO NOTHING;
    END IF;
  END LOOP;
END
$reconcile$;
