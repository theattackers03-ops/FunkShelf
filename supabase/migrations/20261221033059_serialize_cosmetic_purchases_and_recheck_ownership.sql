-- Serialize cosmetic purchases per wallet and recheck ownership after locking.
-- This makes concurrent taps idempotent from the user's perspective and avoids
-- surfacing a duplicate-key error after the first request has already succeeded.

CREATE OR REPLACE FUNCTION private.purchase_cosmetic(p_cosmetic_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_item public.cosmetic_catalog%rowtype;
  v_balance integer;
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;

  if private.user_has_verified_mfa()
     and coalesce(auth.jwt() ->> 'aal', 'aal1') <> 'aal2' then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;

  select *
    into v_item
    from public.cosmetic_catalog
   where id = p_cosmetic_id
     and active = true
     and (exclusive_owner_user_id is null or exclusive_owner_user_id = v_user);

  if not found then
    raise exception 'Cosmetic not available';
  end if;

  insert into public.token_wallets(user_id, balance)
  values (v_user, 0)
  on conflict (user_id) do nothing;

  select balance
    into v_balance
    from public.token_wallets
   where user_id = v_user
   for update;

  if not found then
    raise exception 'Token wallet not found';
  end if;

  if exists (
    select 1
      from public.user_owned_cosmetics
     where user_id = v_user
       and cosmetic_id = p_cosmetic_id
  ) then
    return jsonb_build_object(
      'already_owned', true,
      'balance', v_balance,
      'cosmetic_id', p_cosmetic_id
    );
  end if;

  if v_balance < v_item.price then
    raise exception 'Not enough FS tokens';
  end if;

  update public.token_wallets
     set balance = balance - v_item.price,
         updated_at = now()
   where user_id = v_user
  returning balance into v_balance;

  insert into public.user_owned_cosmetics(user_id, cosmetic_id)
  values (v_user, p_cosmetic_id);

  insert into public.token_transactions(
    user_id, amount, reason, idempotency_key, description
  )
  values (
    v_user,
    -v_item.price,
    'cosmetic_purchase',
    'cosmetic:' || v_user::text || ':' || p_cosmetic_id || ':' || gen_random_uuid()::text,
    'شراء زينة: ' || v_item.name
  );

  return jsonb_build_object(
    'balance', v_balance,
    'cosmetic_id', p_cosmetic_id,
    'already_owned', false
  );
end;
$function$;

REVOKE ALL ON FUNCTION private.purchase_cosmetic(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.purchase_cosmetic(text) TO authenticated;
