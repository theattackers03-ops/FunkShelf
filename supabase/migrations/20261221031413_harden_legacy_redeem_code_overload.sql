create or replace function public.create_token_redeem_code(
  p_code text,
  p_reward_type text default 'points',
  p_points integer default 0,
  p_reward_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_rewards jsonb;
begin
  -- Check authorization in this public overload too, before delegating.
  if (select auth.uid()) is null
     or coalesce((select auth.jwt()->'app_metadata'->>'role'), '') <> 'admin' then
    raise exception 'admin_only' using errcode = '42501';
  end if;

  if p_reward_type = 'points' then
    v_rewards := jsonb_build_array(jsonb_build_object('type','points','points',p_points));
  elsif p_reward_type in ('icon','cosmetic','theme') then
    v_rewards := jsonb_build_array(jsonb_build_object('type',p_reward_type,'reward_id',p_reward_id));
  else
    raise exception 'invalid_reward_type';
  end if;
  return public.create_token_redeem_code(p_code,v_rewards);
end
$function$;
