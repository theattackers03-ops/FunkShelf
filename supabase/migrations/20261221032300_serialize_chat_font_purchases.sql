-- Serialize chat-font purchases per user before checking ownership.
-- Prevent concurrent taps/retries from charging twice for the same permanent font.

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

  -- Create the wallet if it does not yet exist, then serialize all purchases
  -- for this user before checking ownership or VIP entitlement.
  insert into public.token_wallets(user_id,balance)
  values(v_user,0)
  on conflict(user_id) do nothing;

  select balance into v_balance
  from public.token_wallets
  where user_id=v_user
  for update;

  if not found then
    raise exception 'Token wallet not found';
  end if;

  -- This check must happen after the wallet lock. A simultaneous second
  -- request will now see the ownership row written by the first request.
  if exists (
    select 1 from public.user_chat_font_ownership
    where user_id=v_user and font_id=p_font_id
  ) then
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
      'owned',false,'vip_unlocked',true,'font_id',p_font_id,
      'balance',coalesce(v_balance,0)
    );
  end if;

  if v_balance<v_price then
    raise exception 'Not enough FS tokens';
  end if;

  update public.token_wallets
  set balance=balance-v_price,updated_at=now()
  where user_id=v_user
  returning balance into v_balance;

  insert into public.user_chat_font_ownership(user_id,font_id)
  values(v_user,p_font_id);

  insert into public.token_transactions(
    user_id,amount,reason,idempotency_key,description
  )
  values(
    v_user,-v_price,'chat_font_purchase',
    'chat-font:'||v_user::text||':'||p_font_id,
    'Chat font purchase: '||p_font_id
  )
  on conflict(idempotency_key) do nothing;

  return jsonb_build_object(
    'owned',true,'font_id',p_font_id,'balance',v_balance,
    'price',v_price
  );
end;
$function$;
