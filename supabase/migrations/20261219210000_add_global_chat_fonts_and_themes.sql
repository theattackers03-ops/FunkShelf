alter table public.conversation_preferences add column if not exists chat_theme text not null default 'default';
alter table public.user_profiles add column if not exists chat_font text not null default 'system';
create table if not exists public.user_chat_font_ownership(user_id uuid not null references auth.users(id) on delete cascade,font_id text not null,purchased_at timestamptz not null default now(),primary key(user_id,font_id));
alter table public.user_chat_font_ownership enable row level security;
drop policy if exists "Users can read own chat fonts" on public.user_chat_font_ownership;
create policy "Users can read own chat fonts" on public.user_chat_font_ownership for select to authenticated using ((select auth.uid())=user_id);
grant select on public.user_chat_font_ownership to authenticated;
create or replace function public.purchase_chat_font(p_font_id text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_balance integer; v_expires timestamptz;
begin
 if v_user is null then raise exception 'Authentication required'; end if;
 if p_font_id not in ('bubble','deco','editor','poster','serif','typewriter','handwritten') then raise exception 'Invalid font'; end if;
 if private.user_has_verified_mfa() and coalesce(auth.jwt()->>'aal','aal1')<>'aal2' then raise exception 'MFA_REQUIRED' using errcode='42501'; end if;
 if exists(select 1 from public.user_chat_font_ownership where user_id=v_user and font_id=p_font_id) then return jsonb_build_object('owned',true,'font_id',p_font_id,'already_owned',true); end if;
 select expires_at into v_expires from public.user_vip_subscriptions where user_id=v_user;
 if v_expires is not null and v_expires>now() then return jsonb_build_object('owned',false,'vip_unlocked',true,'font_id',p_font_id); end if;
 select balance into v_balance from public.token_wallets where user_id=v_user for update;
 if not found then raise exception 'Token wallet not found'; end if;
 if v_balance<5 then raise exception 'Not enough FS tokens'; end if;
 update public.token_wallets set balance=balance-5,updated_at=now() where user_id=v_user returning balance into v_balance;
 insert into public.user_chat_font_ownership(user_id,font_id) values(v_user,p_font_id) on conflict do nothing;
 insert into public.token_transactions(user_id,amount,reason,idempotency_key,description) values(v_user,-5,'chat_font_purchase','chat-font:'||p_font_id||':'||gen_random_uuid()::text,'شراء خط محادثة: '||p_font_id);
 return jsonb_build_object('owned',true,'font_id',p_font_id,'balance',v_balance);
end; $$;
revoke all on function public.purchase_chat_font(text) from public, anon;
grant execute on function public.purchase_chat_font(text) to authenticated;