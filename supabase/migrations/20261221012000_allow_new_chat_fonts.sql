create or replace function public.purchase_chat_font(p_font_id text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_balance integer; v_price integer:=10;
begin
 if v_user is null then raise exception 'Authentication required'; end if;
 if p_font_id not in ('bubble','deco','editor','poster','serif','typewriter','handwritten','bubble-pop','pixel') then raise exception 'Invalid font'; end if;
 if private.user_has_verified_mfa() and coalesce(auth.jwt()->>'aal','aal1')<>'aal2' then raise exception 'MFA_REQUIRED' using errcode='42501'; end if;
 if exists(select 1 from public.user_chat_font_ownership where user_id=v_user and font_id=p_font_id) then return jsonb_build_object('owned',true,'font_id',p_font_id,'already_owned',true); end if;
 select balance into v_balance from public.token_wallets where user_id=v_user for update;
 if not found then raise exception 'Token wallet not found'; end if;
 if v_balance<v_price then raise exception 'Not enough FS tokens'; end if;
 update public.token_wallets set balance=balance-v_price,updated_at=now() where user_id=v_user returning balance into v_balance;
 insert into public.user_chat_font_ownership(user_id,font_id) values(v_user,p_font_id) on conflict do nothing;
 insert into public.token_transactions(user_id,amount,reason,idempotency_key,description) values(v_user,-v_price,'chat_font_purchase','chat-font:'||p_font_id||':'||gen_random_uuid()::text,'شراء خط محادثة: '||p_font_id);
 return jsonb_build_object('owned',true,'font_id',p_font_id,'balance',v_balance,'price',v_price);
end; $$;
revoke all on function public.purchase_chat_font(text) from public, anon;
grant execute on function public.purchase_chat_font(text) to authenticated;
