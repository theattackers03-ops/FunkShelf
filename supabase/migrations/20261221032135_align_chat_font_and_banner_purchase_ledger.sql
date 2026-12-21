-- Keep font purchase behavior aligned with the 10-token store price and all
-- font IDs currently offered by the chat UI. Also record the one-time banner
-- upload unlock as a wallet transaction so the ledger matches the balance.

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
        'manual_voucher_topup'::text,
        'chat_font_purchase'::text,
        'profile_banner_upload_purchase'::text
      ]
    )
  );

CREATE OR REPLACE FUNCTION public.purchase_chat_font(p_font_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_balance integer;
  v_expires timestamptz;
  v_price constant integer := 10;
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;

  if p_font_id not in (
    'bubble','deco','editor','poster','serif','typewriter',
    'handwritten','bubble-pop','pixel'
  ) then
    raise exception 'Invalid font';
  end if;

  if private.user_has_verified_mfa()
     and coalesce(auth.jwt()->>'aal','aal1') <> 'aal2' then
    raise exception 'MFA_REQUIRED' using errcode='42501';
  end if;

  if exists (
    select 1 from public.user_chat_font_ownership
    where user_id=v_user and font_id=p_font_id
  ) then
    select balance into v_balance
    from public.token_wallets where user_id=v_user;
    return jsonb_build_object(
      'owned',true,'font_id',p_font_id,
      'already_owned',true,'balance',coalesce(v_balance,0)
    );
  end if;

  select expires_at into v_expires
  from public.user_vip_subscriptions
  where user_id=v_user;

  if v_expires is not null and v_expires>now() then
    return jsonb_build_object(
      'owned',false,'vip_unlocked',true,'font_id',p_font_id
    );
  end if;

  select balance into v_balance
  from public.token_wallets
  where user_id=v_user
  for update;

  if not found then
    raise exception 'Token wallet not found';
  end if;

  if v_balance<v_price then
    raise exception 'Not enough FS tokens';
  end if;

  update public.token_wallets
  set balance=balance-v_price,updated_at=now()
  where user_id=v_user
  returning balance into v_balance;

  insert into public.user_chat_font_ownership(user_id,font_id)
  values(v_user,p_font_id)
  on conflict(user_id,font_id) do nothing;

  insert into public.token_transactions(
    user_id,amount,reason,idempotency_key,description
  )
  values(
    v_user,-v_price,'chat_font_purchase',
    'chat-font:'||v_user::text||':'||p_font_id||':'||gen_random_uuid()::text,
    'Chat font purchase: '||p_font_id
  );

  return jsonb_build_object(
    'owned',true,'font_id',p_font_id,'balance',v_balance,
    'price',v_price
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.purchase_profile_banner_upload()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_balance integer;
  v_unlocked boolean;
  v_price constant integer := 1000;
begin
  if v_user is null then
    raise exception 'sign_in_required';
  end if;

  if private.user_has_verified_mfa()
     and coalesce(auth.jwt()->>'aal', 'aal1') <> 'aal2' then
    raise exception 'mfa_required';
  end if;

  select banner_upload_unlocked
    into v_unlocked
    from public.user_profiles
   where user_id = v_user
   for update;

  if not found then
    raise exception 'profile_not_found';
  end if;

  if v_unlocked then
    select balance into v_balance
      from public.token_wallets
     where user_id = v_user;
    return jsonb_build_object(
      'unlocked', true,
      'balance', coalesce(v_balance, 0),
      'already_unlocked', true
    );
  end if;

  update public.token_wallets
     set balance = balance - v_price,
         updated_at = now()
   where user_id = v_user
     and balance >= v_price
  returning balance into v_balance;

  if v_balance is null then
    raise exception 'insufficient_tokens';
  end if;

  insert into public.token_transactions(
    user_id,amount,reason,idempotency_key,description
  )
  values(
    v_user,-v_price,'profile_banner_upload_purchase',
    'profile-banner-upload:'||v_user::text,
    'Permanent profile banner upload unlock'
  )
  on conflict(idempotency_key) do nothing;

  update public.user_profiles
     set banner_upload_unlocked = true,
         updated_at = now()
   where user_id = v_user;

  return jsonb_build_object(
    'unlocked', true,
    'balance', v_balance,
    'already_unlocked', false,
    'price', v_price
  );
end
$function$;
