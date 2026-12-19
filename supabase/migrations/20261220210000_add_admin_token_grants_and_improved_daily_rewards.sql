-- Admin-only username-based token grants and improved seven-day login rewards.
create or replace function public.admin_grant_tokens(
  p_username text,
  p_amount integer,
  p_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_admin uuid := auth.uid();
  v_target uuid;
  v_username text;
  v_balance integer;
  v_note text := left(trim(coalesce(p_note,'')),180);
begin
  if v_admin is null
     or (
       v_admin <> '9788f8b5-2f8f-4985-8a46-6fa6f8a786be'::uuid
       and coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin'
     ) then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  if p_username is null or length(trim(p_username)) < 2 or length(trim(p_username)) > 30 then
    raise exception 'invalid_username';
  end if;
  if p_amount is null or p_amount < 1 or p_amount > 1000000 then
    raise exception 'invalid_token_amount';
  end if;
  select p.user_id, p.username into v_target, v_username
  from public.user_profiles p
  where lower(p.username) = lower(trim(p_username))
  limit 1;
  if v_target is null then raise exception 'username_not_found'; end if;

  insert into public.token_wallets(user_id,balance,updated_at)
  values(v_target,p_amount,now())
  on conflict(user_id) do update
    set balance = public.token_wallets.balance + excluded.balance, updated_at = now()
  returning balance into v_balance;

  insert into public.token_transactions(user_id,amount,reason,idempotency_key,description)
  values(v_target,p_amount,'admin_grant','admin-grant:'||gen_random_uuid()::text,
    'Admin token grant by '||v_admin::text||case when v_note<>'' then ': '||v_note else '' end);

  if not exists(select 1 from public.user_notification_preferences where user_id=v_target and points=false) then
    insert into public.user_notifications(user_id,kind,title,message,title_ar,message_ar,title_en,message_en)
    values(v_target,'points','A gift from FunkShelf',
      'An administrator added '||p_amount||' FS to your wallet.',
      'هدية من FunkShelf','أضاف فريق FunkShelf '||p_amount||' توكن إلى رصيدك. استمتع!',
      'A gift from FunkShelf','The FunkShelf team added '||p_amount||' FS to your wallet. Enjoy!');
  end if;
  return jsonb_build_object('granted',true,'username',v_username,'user_id',v_target,'amount',p_amount,'balance',v_balance);
end;
$function$;
revoke all on function public.admin_grant_tokens(text,integer,text) from public, anon;
grant execute on function public.admin_grant_tokens(text,integer,text) to authenticated;

create or replace function private.claim_daily_login_reward()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_today date := (now() at time zone 'utc')::date;
  v_month date := date_trunc('month', (now() at time zone 'utc'))::date;
  v_last date;
  v_streak integer;
  v_reward integer;
  v_inserted integer;
  v_balance integer;
  v_recovery_month date;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if private.user_has_verified_mfa() and coalesce(auth.jwt() ->> 'aal', 'aal1') <> 'aal2' then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;
  insert into private.user_login_streaks(user_id, streak_count, last_claim_date)
  values(v_user, 0, null) on conflict(user_id) do nothing;
  select last_claim_date, streak_count, last_recovery_month into v_last, v_streak, v_recovery_month
  from private.user_login_streaks where user_id = v_user for update;

  if v_last = v_today then
    select balance into v_balance from public.token_wallets where user_id = v_user;
    return jsonb_build_object('granted',false,'balance',coalesce(v_balance,0),'streakDay',coalesce(v_streak,1),'reward',0,'lastClaimDate',v_last,'recoveryAvailable',false);
  end if;
  if v_last = v_today - 2 and (v_recovery_month is null or v_recovery_month <> v_month) then
    select balance into v_balance from public.token_wallets where user_id = v_user;
    return jsonb_build_object('granted',false,'balance',coalesce(v_balance,0),'streakDay',coalesce(v_streak,1),'reward',0,'lastClaimDate',v_last,'recoveryAvailable',true);
  end if;
  if v_last = v_today - 1 then v_streak := least(coalesce(v_streak,0)+1,7);
  else v_streak := 1; end if;

  v_reward := case v_streak when 1 then 3 when 2 then 4 when 3 then 5 when 4 then 6 when 5 then 8 when 6 then 10 else 25 end;

  insert into public.token_transactions(user_id,amount,reason,idempotency_key,description)
  values(v_user,v_reward,'daily_login','daily-login:'||v_user::text||':'||v_today::text,'Daily consecutive login reward - day '||v_streak)
  on conflict(idempotency_key) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 1 then
    insert into public.token_wallets(user_id,balance) values(v_user,v_reward)
    on conflict(user_id) do update set balance=public.token_wallets.balance+excluded.balance,updated_at=now();
  else
    select balance into v_balance from public.token_wallets where user_id=v_user;
    return jsonb_build_object('granted',false,'balance',coalesce(v_balance,0),'streakDay',v_streak,'reward',0,'lastClaimDate',v_last,'recoveryAvailable',false);
  end if;
  update private.user_login_streaks set streak_count=v_streak,last_claim_date=v_today,updated_at=now() where user_id=v_user;
  select balance into v_balance from public.token_wallets where user_id=v_user;
  if not exists(select 1 from public.user_notification_preferences where user_id=v_user and points=false) then
    insert into public.user_notifications(user_id,kind,title,message,title_ar,message_ar,title_en,message_en)
    values(v_user,'points','Daily reward received','You received '||v_reward||' FS. Current balance: '||v_balance||' FS.',
      'مكافأة تسجيل الدخول','حصلت على '||v_reward||' توكن. رصيدك الحالي: '||v_balance||' توكن.',
      'Daily login reward','You received '||v_reward||' FS. Current balance: '||v_balance||' FS.');
  end if;
  return jsonb_build_object('granted',true,'balance',coalesce(v_balance,0),'streakDay',v_streak,'reward',v_reward,'lastClaimDate',v_today,'recoveryAvailable',false);
end;
$function$;
