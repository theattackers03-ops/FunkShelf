-- Wallet balances, token ledger, VIP entitlements and purchased ownership are
-- server-authoritative. The client only reads these records; all mutations
-- must pass through authenticated SECURITY DEFINER RPCs or trusted Edge Functions.

REVOKE ALL PRIVILEGES
ON TABLE public.token_wallets,
         public.token_transactions,
         public.user_owned_cosmetics,
         public.user_owned_icons,
         public.user_vip_subscriptions,
         public.user_chat_font_ownership,
         public.token_redeem_codes,
         public.user_push_tokens
FROM anon, authenticated;

-- Client-side read paths used by FunkShelf. Row-level policies continue to
-- restrict these reads to the current user.
GRANT SELECT
ON TABLE public.token_wallets,
         public.token_transactions,
         public.user_owned_cosmetics,
         public.user_owned_icons,
         public.user_vip_subscriptions,
         public.user_chat_font_ownership
TO authenticated;

-- No direct client access to redemption-code records or device-token rows.
-- Redeeming codes and managing FCM device tokens are handled by secure RPCs
-- and the register-push-token Edge Function using the service role.
