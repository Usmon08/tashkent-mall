-- Stage 7: draft. Apply after stages 3–6; configure billing_products before accepting orders.
alter table public.stores add column if not exists expires_at timestamptz;
create table if not exists public.billing_products (
  code text primary key, kind text not null check(kind in ('rent','purchase','coins','promotion')),
  floor smallint check(floor between 1 and 5), amount_uzs bigint not null check(amount_uzs > 0),
  coin_amount integer, duration_days integer, enabled boolean not null default false,
  check(coin_amount is null or coin_amount > 0), check(duration_days is null or duration_days > 0)
);
alter table public.billing_products enable row level security;
grant select on public.billing_products to anon,authenticated;
drop policy if exists "read enabled billing products" on public.billing_products;
create policy "read enabled billing products" on public.billing_products for select using(enabled);
create table if not exists public.store_orders (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id),
 product_code text not null references public.billing_products(code), store_id text references public.stores(id),
 kind text not null check(kind in ('rent','purchase','coins','promotion')), amount_uzs bigint not null check(amount_uzs>0),
 coin_amount integer, duration_days integer, provider text not null check(provider in ('manual','click','payme','telegram_stars')),
 status text not null default 'pending' check(status in ('pending','paid','cancelled')),
 provider_reference text, created_at timestamptz not null default now(), paid_at timestamptz
);
create unique index if not exists order_provider_reference_idx on public.store_orders(provider,provider_reference) where provider_reference is not null;
create index if not exists store_orders_user_idx on public.store_orders(user_id,created_at desc);
alter table public.store_orders enable row level security;
revoke all on public.store_orders from anon,authenticated;
grant select on public.store_orders to authenticated;
drop policy if exists "read own business orders" on public.store_orders;
create policy "read own business orders" on public.store_orders for select to authenticated using(user_id=(select auth.uid()));
create or replace function public.create_store_order(p_product_code text,p_store_id text,p_provider text)
returns uuid language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid(); p public.billing_products%rowtype; s public.stores%rowtype; result uuid;
begin
 if u is null then raise exception 'Sign in required'; end if;
 if p_provider not in ('manual','click','payme','telegram_stars') then raise exception 'Unsupported provider'; end if;
 select * into p from public.billing_products where code=p_product_code and enabled;
 if not found then raise exception 'Tariff unavailable'; end if;
 if (p.kind in ('rent','promotion') and p.duration_days is null) or (p.kind='coins' and p.coin_amount is null) then raise exception 'Tariff configuration incomplete'; end if;
 if p.kind in ('rent','purchase','promotion') then
   select * into s from public.stores where id=p_store_id;
   if not found then raise exception 'Store not found'; end if;
   if p.kind in ('rent','purchase') and (s.is_claimed or s.owner_id is not null) then raise exception 'Store already occupied'; end if;
   if p.kind='promotion' and s.owner_id is distinct from u then raise exception 'Store owner required'; end if;
   if p.floor is not null and s.floor<>p.floor then raise exception 'Wrong floor tariff'; end if;
 else p_store_id:=null; end if;
 insert into public.store_orders(user_id,product_code,store_id,kind,amount_uzs,coin_amount,duration_days,provider)
 values(u,p.code,p_store_id,p.kind,p.amount_uzs,p.coin_amount,p.duration_days,p_provider) returning id into result;
 return result;
end $$;
revoke all on function public.create_store_order(text,text,text) from public,anon;
grant execute on function public.create_store_order(text,text,text) to authenticated;
-- Only a trusted server may approve after verifying payment. Order and store are row locked.
create or replace function public.approve_order(p_order_id uuid,p_provider_reference text)
returns text language plpgsql security definer set search_path=public as $$
declare o public.store_orders%rowtype; s public.stores%rowtype;
begin
 if p_provider_reference is null or length(trim(p_provider_reference))<3 then raise exception 'Payment reference required'; end if;
 select * into o from public.store_orders where id=p_order_id for update;
 if not found then raise exception 'Order not found'; end if;
 if o.status='paid' and o.provider_reference=p_provider_reference then return 'already_paid'; end if;
 if o.status<>'pending' then raise exception 'Order is not pending'; end if;
 if o.kind in ('rent','purchase') then
   select * into s from public.stores where id=o.store_id for update;
   if not found or s.owner_id is not null or s.is_claimed then raise exception 'Store unavailable; refund required'; end if;
   update public.stores set owner_id=o.user_id,is_claimed=true,claimed_at=now(),expires_at=case when o.kind='rent' then now()+make_interval(days=>o.duration_days) else null end where id=o.store_id;
 elsif o.kind='coins' then
   if o.coin_amount is null then raise exception 'Invalid coin package'; end if;
   update public.profiles set coins=coins+o.coin_amount,updated_at=now() where id=o.user_id;
 elsif o.kind='promotion' then
   if o.store_id is null or o.duration_days is null then raise exception 'Invalid promotion'; end if;
   select * into s from public.stores where id=o.store_id for update;
   if not found or s.owner_id is distinct from o.user_id then raise exception 'Store owner required'; end if;
   perform 1 from public.promo_slots where slot_key='atrium' and (ends_at is null or ends_at<=now()) for update;
   if not found then raise exception 'Promotion slot unavailable; refund required'; end if;
   update public.promo_slots set store_id=o.store_id,owner_id=o.user_id,starts_at=now(),ends_at=now()+make_interval(days=>o.duration_days),updated_at=now() where slot_key='atrium';
 end if;
 update public.store_orders set status='paid',paid_at=now(),provider_reference=p_provider_reference where id=o.id;
 return 'paid';
end $$;
revoke all on function public.approve_order(uuid,text) from public,anon,authenticated;
grant execute on function public.approve_order(uuid,text) to service_role;
notify pgrst,'reload schema';
-- Admin access requires a non-anonymous authenticated user with trusted app_metadata.mall_admin=true.
create or replace function public.is_mall_admin() returns boolean language sql stable set search_path=public as $$
 select coalesce((auth.jwt()->>'is_anonymous')::boolean,true)=false
    and (auth.jwt()->'app_metadata'->>'mall_admin')='true'
$$;
revoke all on function public.is_mall_admin() from public,anon;
grant execute on function public.is_mall_admin() to authenticated;
drop policy if exists "admin reads business orders" on public.store_orders;
create policy "admin reads business orders" on public.store_orders for select to authenticated using((select public.is_mall_admin()));

create or replace function public.admin_review_order(p_order_id uuid,p_action text,p_reference text)
returns text language plpgsql security definer set search_path=public as $$
declare result text;
begin
 if not public.is_mall_admin() then raise exception 'Admin access required'; end if;
 if p_action='approve' then
   if length(trim(coalesce(p_reference,'')))<3 then raise exception 'Payment reference required'; end if;
   if not exists(select 1 from public.store_orders where id=p_order_id and provider='manual') then raise exception 'Manual orders only'; end if;
   return public.approve_order(p_order_id,'manual:'||trim(coalesce(p_reference,'')));
 elsif p_action='cancel' then
   update public.store_orders set status='cancelled' where id=p_order_id and status='pending' and provider='manual';
   if not found then raise exception 'Pending manual order not found'; end if;
   return 'cancelled';
 end if;
 raise exception 'Invalid action';
end $$;
revoke all on function public.admin_review_order(uuid,text,text) from public,anon;
grant execute on function public.admin_review_order(uuid,text,text) to authenticated;

create or replace function public.expire_store_rentals() returns integer language plpgsql security definer set search_path=public as $$
declare affected integer;
begin
 update public.stores set owner_id=null,is_claimed=false,claimed_at=null,expires_at=null where expires_at is not null and expires_at<=now();
 get diagnostics affected=row_count;
 return affected;
end $$;
revoke all on function public.expire_store_rentals() from public,anon,authenticated;
grant execute on function public.expire_store_rentals() to service_role;

create table if not exists public.admin_channels(id uuid primary key default gen_random_uuid(),title text not null,channel_url text not null,created_at timestamptz not null default now());
alter table public.admin_channels enable row level security;
grant select,insert,update,delete on public.admin_channels to authenticated;
drop policy if exists "admin manages channels" on public.admin_channels;
create policy "admin manages channels" on public.admin_channels for all to authenticated using((select public.is_mall_admin())) with check((select public.is_mall_admin()));
notify pgrst,'reload schema';

