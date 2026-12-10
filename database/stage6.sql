-- Stage 6: one-time referrals, 7-day check-in streak, and weekly promotion slots.
alter table public.profiles add column if not exists referral_code text;
update public.profiles set referral_code=lower(substr(encode(gen_random_bytes(8),'hex'),1,10)) where referral_code is null;
alter table public.profiles alter column referral_code set default lower(substr(encode(gen_random_bytes(8),'hex'),1,10));
create unique index if not exists profiles_referral_code_uidx on public.profiles(referral_code);

create table if not exists public.referral_rewards (
  referred_user uuid primary key references public.profiles(id) on delete cascade,
  referrer_user uuid not null references public.profiles(id) on delete cascade,
  referral_code text not null,
  rewarded_at timestamptz not null default now(),
  constraint referral_no_self check (referred_user <> referrer_user)
);
create index if not exists referral_rewards_referrer_idx on public.referral_rewards(referrer_user);
alter table public.referral_rewards enable row level security;
revoke all on public.referral_rewards from anon,authenticated;

create or replace function public.apply_referral(p_code text)
returns integer language plpgsql security definer set search_path=public as $$
declare v_user uuid:=auth.uid(); v_referrer uuid; v_inserted integer;
begin
 if v_user is null then raise exception 'Sign in required'; end if;
 select id into v_referrer from public.profiles where referral_code=lower(trim(p_code));
 if not found or v_referrer=v_user then return 0; end if;
 insert into public.referral_rewards(referred_user,referrer_user,referral_code) values(v_user,v_referrer,lower(trim(p_code))) on conflict(referred_user) do nothing;
 get diagnostics v_inserted=row_count;
 if v_inserted=0 then return 0; end if;
 update public.profiles set coins=coins+25,updated_at=now() where id=v_user;
 update public.profiles set coins=coins+25,updated_at=now() where id=v_referrer;
 return 25;
end $$;
revoke all on function public.apply_referral(text) from public,anon;
grant execute on function public.apply_referral(text) to authenticated;

create table if not exists public.user_checkins (
 user_id uuid not null references public.profiles(id) on delete cascade,
 checkin_day date not null,
 streak_day smallint not null check(streak_day between 1 and 7),
 reward integer not null check(reward>0),
 created_at timestamptz not null default now(),
 primary key(user_id,checkin_day)
);
alter table public.user_checkins enable row level security;
revoke all on public.user_checkins from anon;
grant select on public.user_checkins to authenticated;
drop policy if exists "read own checkins" on public.user_checkins;
create policy "read own checkins" on public.user_checkins for select to authenticated using(user_id=(select auth.uid()));

create or replace function public.claim_daily_checkin()
returns table(streak_day integer,reward_coins integer,already_claimed boolean)
language plpgsql security definer set search_path=public as $$
declare v_user uuid:=auth.uid(); v_today date:=(now() at time zone 'utc')::date; v_last date; v_streak integer; v_reward integer;
begin
 if v_user is null then raise exception 'Sign in required'; end if;
 select max(checkin_day) into v_last from public.user_checkins where user_id=v_user;
 if v_last=v_today then return query select c.streak_day::integer,0::integer,true from public.user_checkins c where c.user_id=v_user and c.checkin_day=v_today; return; end if;
 if v_last=v_today-1 then select streak_day into v_streak from public.user_checkins where user_id=v_user and checkin_day=v_last; v_streak:=least(v_streak+1,7);
 else v_streak:=1; end if;
 v_reward:=case v_streak when 7 then 50 else 5 end;
 insert into public.user_checkins(user_id,checkin_day,streak_day,reward) values(v_user,v_today,v_streak,v_reward) on conflict do nothing;
 if not found then return query select c.streak_day::integer,0::integer,true from public.user_checkins c where c.user_id=v_user and c.checkin_day=v_today; return; end if;
 update public.profiles set coins=coins+v_reward,updated_at=now() where id=v_user;
 return query select v_streak,v_reward,false;
end $$;
revoke all on function public.claim_daily_checkin() from public,anon;
grant execute on function public.claim_daily_checkin() to authenticated;

create table if not exists public.promo_slots (
 slot_key text primary key check(slot_key in ('atrium','escalator')),
 store_id text references public.stores(id) on delete set null,
 owner_id uuid references public.profiles(id) on delete set null,
 starts_at timestamptz,
 ends_at timestamptz,
 updated_at timestamptz not null default now()
);
insert into public.promo_slots(slot_key) values('atrium'),('escalator') on conflict do nothing;
alter table public.promo_slots enable row level security;
grant select on public.promo_slots to anon,authenticated;
drop policy if exists "read current promotion slots" on public.promo_slots;
create policy "read current promotion slots" on public.promo_slots for select using(ends_at is null or ends_at>now());
revoke insert,update,delete on public.promo_slots from anon,authenticated;

create or replace function public.claim_promo_slot(p_slot_key text,p_store_id text)
returns timestamptz language plpgsql security definer set search_path=public as $$
declare v_user uuid:=auth.uid(); v_end timestamptz; v_coins integer;
begin
 if v_user is null then raise exception 'Sign in required'; end if;
 if p_slot_key not in ('atrium','escalator') then raise exception 'Invalid slot'; end if;
 if not exists(select 1 from public.stores where id=p_store_id and owner_id=v_user) then raise exception 'Own a store to advertise'; end if;
 select coins into v_coins from public.profiles where id=v_user for update;
 if v_coins<200 then raise exception 'Promotion costs 200 coins'; end if;
 select ends_at into v_end from public.promo_slots where slot_key=p_slot_key for update;
 if v_end is not null and v_end>now() then raise exception 'Promotion slot is already reserved'; end if;
 update public.profiles set coins=coins-200,updated_at=now() where id=v_user;
 v_end:=now()+interval '7 days';
 update public.promo_slots set store_id=p_store_id,owner_id=v_user,starts_at=now(),ends_at=v_end,updated_at=now() where slot_key=p_slot_key;
 return v_end;
end $$;
revoke all on function public.claim_promo_slot(text,text) from public,anon;
grant execute on function public.claim_promo_slot(text,text) to authenticated;

notify pgrst,'reload schema';

