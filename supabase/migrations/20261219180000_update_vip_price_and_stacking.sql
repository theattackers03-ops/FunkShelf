create or replace function public.purchase_vip_week()
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user uuid := auth.uid();
  v_balance integer;
  v_expiry timestamptz;
  v_now timestamptz := clock_timestamp();
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;

  if private.user_has_verified_mfa()
     and coalesce(auth.jwt() ->> 'aal', 'aal1') <> 'aal2' then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 711));

  select balance into v_balance
  from public.token_wallets
  where user_id = v_user
  for update;

  if not found then
    raise exception 'Wallet not found';
  end if;

  if v_balance < 1500 then
    raise exception 'Insufficient tokens';
  end if;

  update public.token_wallets
  set balance = balance - 1500, updated_at = v_now
  where user_id = v_user
  returning balance into v_balance;

  select case when expires_at > v_now then expires_at else v_now end
  into v_expiry
  from public.user_vip_subscriptions
  where user_id = v_user
  for update;

  if v_expiry is null then
    v_expiry := v_now;
  end if;

  v_expiry := v_expiry + interval '7 days';

  insert into public.user_vip_subscriptions(user_id, starts_at, expires_at, updated_at)
  values (v_user, v_now, v_expiry, v_now)
  on conflict (user_id) do update
    set expires_at = excluded.expires_at,
        updated_at = excluded.updated_at;

  insert into public.token_transactions(user_id, amount, reason, idempotency_key, description)
  values (
    v_user,
    -1500,
    'vip_week_purchase',
    'vip-week-' || gen_random_uuid()::text,
    'VIP access for 7 days'
  );

  return jsonb_build_object('balance', v_balance, 'expires_at', v_expiry, 'active', true);
end;
$function$;

revoke all on function public.purchase_vip_week() from public;
grant execute on function public.purchase_vip_week() to authenticated;